import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BookingDto } from '@charge-pk/shared';
import { bayFee, breakdown, overstayFee, refundFor, split } from '../src/modules/bookings/pricing';
import { bearer, createTestContext, type TestContext } from './helpers';
import { JPEG, addVehicle, liveCharger, makeStaff, makeUser, pktAt, upload, type Who } from './fixtures';

let ctx: TestContext;
let staff: Who;
beforeAll(async () => {
  ctx = await createTestContext();
  staff = await makeStaff(ctx);
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
});

const call = (who: Who, method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, payload?: object) =>
  ctx.app.inject({ method, url, headers: bearer(who.token), ...(payload ? { payload } : {}) });

/** A driver with a car, a live charger, and a booking request tomorrow at 10:00 Pakistan time. */
async function setup(opts: { instantBook?: boolean; hour?: number; minutes?: number } = {}) {
  const { host, charger } = await liveCharger(ctx, staff, { instantBook: opts.instantBook ?? false });
  const driver = await makeUser(ctx, 'Driver Person');
  const vehicle = await addVehicle(ctx, driver);
  const res = await call(driver, 'POST', '/v1/bookings', {
    chargerId: charger.id,
    vehicleId: vehicle.id,
    startAt: pktAt(1, opts.hour ?? 10),
    durationMinutes: opts.minutes ?? 120,
    paymentMethod: 'jazzcash',
  });
  if (res.statusCode !== 201) throw new Error(`booking failed: ${res.body}`);
  return { host, driver, charger, vehicle, booking: res.json() as BookingDto };
}

/** Moves a booking so it starts `minutesAgo` minutes ago (the clock cannot be moved in a live database). */
async function shiftToNow(bookingId: string, minutesAgo: number, durationMinutes = 120) {
  await ctx.owner.query(
    `update bookings set start_at = now() - make_interval(mins => $2::int), end_at = now() - make_interval(mins => $2::int) + make_interval(mins => $3::int),
            block_end_at = now() - make_interval(mins => $2::int) + make_interval(mins => $3::int) where id = $1`,
    [bookingId, minutesAgo, durationMinutes]
  );
}

describe('pricing rules', () => {
  it('splits money in whole paisa, commission rounded down', () => {
    expect(split(10_001, 1200)).toEqual({ commissionPaisa: 1200, hostPaisa: 8801 });
    expect(bayFee(90, 10_000)).toBe(15_000);
    expect(overstayFee(15, 20_000)).toBe(0); // within grace
    expect(overstayFee(16, 20_000)).toBe(10_000); // one started half hour
    expect(overstayFee(45, 20_000)).toBe(10_000); // 30 minutes past the grace period
    expect(overstayFee(61, 20_000)).toBe(20_000);
    const b = breakdown({ energyPerKwhPaisa: 6000, parkingPerHourPaisa: 10_000, overstayPerHourPaisa: 20_000, commissionBps: 1200 }, 120, 12.5);
    expect(b).toMatchObject({ bayPaisa: 20_000, energyPaisa: 75_000, totalPaisa: 95_000, commissionPaisa: 11_400, hostPaisa: 83_600 });
  });

  it('refunds in full early, half when the driver cancels late, always in full when the host cancels', () => {
    const start = new Date(Date.now() + 3 * 3_600_000);
    expect(refundFor('driver', 1000, start, new Date(), 2).percent).toBe(100);
    expect(refundFor('driver', 1000, start, new Date(Date.now() + 2 * 3_600_000), 2)).toEqual({ refundPaisa: 500, percent: 50 });
    expect(refundFor('host', 1000, start, new Date(Date.now() + 2.9 * 3_600_000), 2).percent).toBe(100);
  });
});

describe('uploads', () => {
  it('accepts real images and refuses anything else, whatever it claims to be', async () => {
    const user = await makeUser(ctx);
    const ok = await upload(ctx, user.token, 'charger_photo');
    expect(ok.statusCode).toBe(201);
    expect(ok.json().url).toBe(`/v1/files/${ok.json().id}`);
    expect((await upload(ctx, user.token, 'charger_photo', Buffer.from('<script>alert(1)</script>'))).statusCode).toBe(415);
    expect((await upload(ctx, user.token, 'charger_photo', JPEG, 'image/png')).statusCode).toBe(415);
    expect((await upload(ctx, user.token, 'secret_purpose')).statusCode).toBe(400);
    const big = Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)]);
    expect((await upload(ctx, user.token, 'charger_photo', big)).statusCode).toBe(413);
  });

  it('serves listing photos by link, but identity documents only to their owner and staff', async () => {
    const [owner, other] = [await makeUser(ctx), await makeUser(ctx)];
    const photo = (await upload(ctx, owner.token, 'charger_photo')).json().id;
    const doc = (await upload(ctx, owner.token, 'kyc_document')).json().id;
    const pub = await ctx.app.inject({ method: 'GET', url: `/v1/files/${photo}` });
    expect(pub.statusCode).toBe(200);
    expect(pub.headers['content-type']).toBe('image/jpeg');
    expect(pub.rawPayload.equals(JPEG)).toBe(true);
    expect((await ctx.app.inject({ method: 'GET', url: `/v1/files/${doc}` })).statusCode).toBe(401);
    expect((await call(other, 'GET', `/v1/files/${doc}`)).statusCode).toBe(404);
    expect((await call(owner, 'GET', `/v1/files/${doc}`)).statusCode).toBe(200);
    expect((await call(staff, 'GET', `/v1/files/${doc}`)).statusCode).toBe(200);
  });

  it("will not attach someone else's file to a listing", async () => {
    const [host, other] = [await makeUser(ctx, 'Host Person', true), await makeUser(ctx)];
    const stolen = (await upload(ctx, other.token, 'charger_photo')).json().id;
    const { listingBody } = await import('./fixtures');
    const res = await call(host, 'POST', '/v1/host/chargers', { ...listingBody(), documents: host.docs, photoIds: [stolen] });
    expect(res.statusCode).toBe(400);
  });
});

describe('vehicles', () => {
  it('saves cars, keeps one default, and keeps them private', async () => {
    const [driver, other] = [await makeUser(ctx), await makeUser(ctx)];
    const first = await addVehicle(ctx, driver, { plateNumber: 'lea 24 9102' });
    expect(first).toMatchObject({ isDefault: true, plateNumber: 'LEA-24-9102' });
    const second = await addVehicle(ctx, driver, { make: 'MG', model: 'ZS EV', connector: 'ccs2' });
    expect(second.isDefault).toBe(false);
    expect((await call(driver, 'POST', '/v1/vehicles', { make: 'X', model: 'Y', batteryKwh: 50, connector: 'type2', plateNumber: 'LEA-24-9102', rangeKm: 300 })).json().error.code).toBe('duplicate_plate');

    const made = await call(driver, 'POST', `/v1/vehicles/${second.id}/default`);
    expect(made.json().vehicles.map((v: { id: string; isDefault: boolean }) => [v.id, v.isDefault])).toEqual([[second.id, true], [first.id, false]]);
    expect((await call(other, 'PATCH', `/v1/vehicles/${first.id}`, { model: 'Mine' })).statusCode).toBe(404);
    expect((await call(other, 'GET', '/v1/vehicles')).json().vehicles).toEqual([]);

    expect((await call(driver, 'DELETE', `/v1/vehicles/${second.id}`)).statusCode).toBe(204);
    const left = (await call(driver, 'GET', '/v1/vehicles')).json().vehicles;
    expect(left).toHaveLength(1);
    expect(left[0]).toMatchObject({ id: first.id, isDefault: true });
  });
});

describe('booking a charger', () => {
  it('quotes the price from the listing and the car', async () => {
    const { charger } = await liveCharger(ctx, staff);
    const driver = await makeUser(ctx);
    const car = await addVehicle(ctx, driver, { batteryKwh: 10 });
    const res = await call(driver, 'POST', '/v1/bookings/quote', { chargerId: charger.id, vehicleId: car.id, startAt: pktAt(1, 9), durationMinutes: 120 });
    expect(res.statusCode).toBe(200);
    // 2 h bay at Rs 100 + estimated energy: 7.4 kW x 2 h x 85% = 12.58, capped at the 10 kWh battery, at Rs 60.
    expect(res.json().estimate).toMatchObject({ bayPaisa: 20_000, energyKwh: 10, energyPaisa: 60_000, totalPaisa: 80_000, commissionPaisa: 9600, hostPaisa: 70_400 });
  });

  it('keeps the address private until the host accepts, then shares it', async () => {
    const { host, driver, booking } = await setup();
    expect(booking.status).toBe('pending');
    expect(booking.access).toBeNull();
    expect(JSON.stringify(booking)).not.toContain('5150');
    const hostView = (await call(host, 'GET', `/v1/bookings/${booking.id}`)).json();
    expect(hostView.viewerRole).toBe('host');
    expect(hostView.access.instructions).toContain('5150');

    const accepted = await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    expect(accepted.json().status).toBe('approved');
    const driverView = (await call(driver, 'GET', `/v1/bookings/${booking.id}`)).json();
    expect(driverView.access).toMatchObject({ address: '101, Block G1, Johar Town, Lahore' });
    expect(driverView.access.instructions).toContain('5150');
  });

  it('confirms at once when the host allows instant booking', async () => {
    const { booking } = await setup({ instantBook: true });
    expect(booking.status).toBe('approved');
    expect(booking.access).not.toBeNull();
  });

  it('never double-books a charger, even when two drivers book at the same moment', async () => {
    const { charger } = await liveCharger(ctx, staff);
    const drivers = await Promise.all([makeUser(ctx), makeUser(ctx), makeUser(ctx)]);
    const cars = await Promise.all(drivers.map((d) => addVehicle(ctx, d)));
    const attempts = await Promise.all(
      drivers.map((d, i) => call(d, 'POST', '/v1/bookings', { chargerId: charger.id, vehicleId: cars[i]!.id, startAt: pktAt(2, 14), durationMinutes: 60, paymentMethod: 'raast' }))
    );
    expect(attempts.filter((r) => r.statusCode === 201)).toHaveLength(1);
    expect(attempts.filter((r) => r.statusCode === 409).every((r) => r.json().error.code === 'slot_taken')).toBe(true);

    // The host's 30-minute buffer is kept too: 15:00 is taken, 15:30 is free.
    const late = await makeUser(ctx);
    const car = await addVehicle(ctx, late);
    const b = (hour: number, minute: number) => call(late, 'POST', '/v1/bookings', { chargerId: charger.id, vehicleId: car.id, startAt: pktAt(2, hour, minute), durationMinutes: 60, paymentMethod: 'raast' });
    expect((await b(15, 0)).json().error.code).toBe('slot_taken');
    expect((await b(15, 30)).statusCode).toBe(201);

    // Taken times show in availability, without who booked them.
    const avail = (await call(late, 'GET', `/v1/chargers/${charger.id}/availability?from=${pktAt(2, 0).slice(0, 10)}&days=3`)).json();
    expect(avail.busy.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(avail)).not.toContain(late.userId);
  });

  it.each([
    ['in the past', { startAt: new Date(Date.now() - 3_600_000).toISOString() }, 'in_the_past'],
    ['shorter than the minimum', { durationMinutes: 30 }, 'too_short'],
    ['not on a half hour', { startAt: pktAt(1, 10, 15) }, 'bad_start'],
    ['more than 60 days ahead', { startAt: pktAt(70, 10) }, 'too_far_ahead'],
  ])('refuses a booking %s', async (_name, overrides, code) => {
    const { charger } = await liveCharger(ctx, staff);
    const driver = await makeUser(ctx);
    const car = await addVehicle(ctx, driver);
    const res = await call(driver, 'POST', '/v1/bookings', { chargerId: charger.id, vehicleId: car.id, startAt: pktAt(1, 10), durationMinutes: 60, paymentMethod: 'card', ...overrides });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
    expect(res.json().error.code).toBe(code);
  });

  it('respects opening hours, closed dates, the connector and the host themselves', async () => {
    const nineToFive = { enabled: true, start: '09:00', end: '17:00' };
    const schedule = Object.fromEntries(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [d, nineToFive])) as never;
    const { host, charger } = await liveCharger(ctx, staff, { schedule });
    const driver = await makeUser(ctx);
    const car = await addVehicle(ctx, driver);
    const book = (who: Who, vehicleId: string, startAt: string) => call(who, 'POST', '/v1/bookings', { chargerId: charger.id, vehicleId, startAt, durationMinutes: 60, paymentMethod: 'card' });
    expect((await book(driver, car.id, pktAt(1, 20))).json().error.code).toBe('outside_hours');
    expect((await book(driver, car.id, pktAt(1, 16, 30))).json().error.code).toBe('outside_hours'); // would end at 17:30

    const day = pktAt(3, 10).slice(0, 10);
    await call(host, 'PUT', `/v1/host/chargers/${charger.id}/blocked-dates/${pktAt(3, 12).slice(0, 10)}`);
    expect((await book(driver, car.id, pktAt(3, 10))).json().error.code).toBe(day ? 'date_closed' : '');

    const chademoCar = await addVehicle(ctx, driver, { connector: 'chademo' });
    expect((await book(driver, chademoCar.id, pktAt(1, 10))).json().error.code).toBe('connector_mismatch');

    const hostCar = await addVehicle(ctx, host);
    expect((await book(host, hostCar.id, pktAt(1, 10))).json().error.code).toBe('own_charger');
  });

  it('lets only the host decide, and only once', async () => {
    const { driver, host, booking } = await setup();
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/approve`)).statusCode).toBe(404);
    const stranger = await makeUser(ctx);
    expect((await call(stranger, 'GET', `/v1/bookings/${booking.id}`)).statusCode).toBe(404);
    expect((await call(host, 'POST', `/v1/bookings/${booking.id}/reject`, { reason: 'Away that day' })).json()).toMatchObject({ status: 'rejected', rejectReason: 'Away that day' });
    expect((await call(host, 'POST', `/v1/bookings/${booking.id}/approve`)).json().error.code).toBe('invalid_state');
  });

  it('cancels with the right refund and frees the time', async () => {
    const { driver, host, booking, charger, vehicle } = await setup();
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    const res = await call(driver, 'POST', `/v1/bookings/${booking.id}/cancel`, { reason: 'Plans changed' });
    expect(res.json()).toMatchObject({ refundPercent: 100, booking: { status: 'cancelled', cancelledBy: 'driver', refundPaisa: booking.estimate.totalPaisa, paymentStatus: 'not_charged' } });
    // The same slot can be booked again.
    const again = await call(driver, 'POST', '/v1/bookings', { chargerId: charger.id, vehicleId: vehicle.id, startAt: booking.startAt, durationMinutes: 120, paymentMethod: 'card' });
    expect(again.statusCode).toBe(201);
  });

  it('expires a request the host never answered', async () => {
    const { driver, booking } = await setup();
    await shiftToNow(booking.id, 5);
    expect((await call(driver, 'GET', `/v1/bookings/${booking.id}`)).json().status).toBe('expired');
  });
});

describe('charging with meter readings', () => {
  it('bills the bay, the metered energy and any overstay', async () => {
    const { driver, host, booking } = await setup();
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/start`, { meterKwh: 1000 })).json().error.code).toBe('too_early');

    await shiftToNow(booking.id, 5, 120);
    const started = await call(driver, 'POST', `/v1/bookings/${booking.id}/start`, { meterKwh: 1520.4 });
    expect(started.json()).toMatchObject({ status: 'active', meter: { startKwh: 1520.4 } });
    expect((await call(driver, 'GET', '/v1/sessions/active')).json().booking.id).toBe(booking.id);

    expect((await call(host, 'POST', `/v1/bookings/${booking.id}/finish`, { meterKwh: 1500 })).json().error.code).toBe('meter_below_start');
    expect((await call(host, 'POST', `/v1/bookings/${booking.id}/finish`, { meterKwh: 1700 })).json().error.code).toBe('meter_too_high'); // 179.6 kWh > 60 kWh battery

    // The host enters the end reading an hour after the booking ended: 45 minutes past the grace period = 2 half hours.
    await shiftToNow(booking.id, 180, 120);
    const done = (await call(host, 'POST', `/v1/bookings/${booking.id}/finish`, { meterKwh: 1534.9 })).json();
    expect(done.status).toBe('completed');
    // Bay 2 h x Rs 100 = 20,000; energy 14.5 kWh x Rs 60 = 87,000; overstay 60 min = 2 x Rs 100 = 20,000.
    expect(done.final).toEqual({ bayPaisa: 20_000, energyPaisa: 87_000, overstayPaisa: 20_000, totalPaisa: 127_000, commissionPaisa: 15_240, hostPaisa: 111_760, energyKwh: 14.5 });
    expect((await call(driver, 'GET', '/v1/sessions/active')).json().booking).toBeNull();
  });

  it('turns a booking nobody started into a no-show', async () => {
    const { driver, host, booking } = await setup();
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    await shiftToNow(booking.id, 200, 120);
    expect((await call(driver, 'GET', `/v1/bookings/${booking.id}`)).json().status).toBe('no_show');
  });
});

async function completed() {
  const s = await setup();
  await call(s.host, 'POST', `/v1/bookings/${s.booking.id}/approve`);
  await shiftToNow(s.booking.id, 5, 120);
  await call(s.driver, 'POST', `/v1/bookings/${s.booking.id}/start`, { meterKwh: 100 });
  await call(s.driver, 'POST', `/v1/bookings/${s.booking.id}/finish`, { meterKwh: 110 });
  return s;
}

describe('reviews', () => {
  it('lets the driver review once, updates the rating, and lets the host reply once', async () => {
    const { driver, host, booking, charger } = await completed();
    expect((await call(host, 'POST', `/v1/bookings/${booking.id}/review`, { rating: 5 })).statusCode).toBe(403);
    const reviewed = await call(driver, 'POST', `/v1/bookings/${booking.id}/review`, { rating: 4, comment: 'Easy to find, chai was great.' });
    expect(reviewed.json().review).toEqual({ rating: 4, comment: 'Easy to find, chai was great.', hostReply: null });
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/review`, { rating: 1 })).json().error.code).toBe('already_reviewed');

    const page = (await call(driver, 'GET', `/v1/chargers/${charger.id}`)).json();
    expect(page).toMatchObject({ rating: 4, reviewCount: 1 });
    expect(page.reviews[0]).toMatchObject({ rating: 4, authorName: 'Driver P.', vehicle: 'BYD Atto 3' });

    const reviewId = page.reviews[0].id;
    expect((await call(driver, 'POST', `/v1/reviews/${reviewId}/reply`, { reply: 'Not my charger' })).statusCode).toBe(404);
    expect((await call(host, 'POST', `/v1/reviews/${reviewId}/reply`, { reply: 'Thank you, come again!' })).json().review.hostReply).toBe('Thank you, come again!');
    expect((await call(host, 'POST', `/v1/reviews/${reviewId}/reply`, { reply: 'Again' })).json().error.code).toBe('already_replied');
    expect((await call(driver, 'GET', `/v1/chargers/${charger.id}`)).json().reviews[0].hostReply).toBe('Thank you, come again!');
  });

  it('cannot review before charging has finished', async () => {
    const { driver, booking } = await setup();
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/review`, { rating: 5 })).json().error.code).toBe('invalid_state');
  });
});

describe('messages', () => {
  it('lets the driver and host talk, tracks unread messages, and closes when the booking ends', async () => {
    const { driver, host, booking } = await setup();
    const stranger = await makeUser(ctx);
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/messages`, { text: 'Is the bay covered?' })).statusCode).toBe(201);
    expect((await call(stranger, 'GET', `/v1/bookings/${booking.id}/messages`)).statusCode).toBe(404);
    expect((await call(stranger, 'POST', `/v1/bookings/${booking.id}/messages`, { text: 'hi' })).statusCode).toBe(404);

    expect((await call(host, 'GET', `/v1/bookings/${booking.id}`)).json().unreadMessages).toBe(1);
    const thread = (await call(host, 'GET', `/v1/bookings/${booking.id}/messages`)).json().messages;
    expect(thread[0]).toMatchObject({ text: 'Is the bay covered?', senderRole: 'driver', senderName: 'Driver P.' });
    await call(host, 'POST', `/v1/bookings/${booking.id}/messages/read`);
    expect((await call(host, 'GET', `/v1/bookings/${booking.id}`)).json().unreadMessages).toBe(0);

    await call(host, 'POST', `/v1/bookings/${booking.id}/reject`, {});
    expect((await call(driver, 'POST', `/v1/bookings/${booking.id}/messages`, { text: 'ok' })).json().error.code).toBe('chat_closed');
  });
});

describe('disputes', () => {
  it('lets a party report a problem once, with their own photos', async () => {
    const { driver, host, booking } = await setup();
    expect((await call(driver, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'other', description: 'Too early to report this.' })).json().error.code).toBe('invalid_state');
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    const photo = (await upload(ctx, driver.token, 'dispute_photo')).json().id;
    const res = await call(driver, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'ice_blocking_bay', description: 'A petrol car was parked in the bay.', photoIds: [photo] });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ status: 'submitted', reason: 'ice_blocking_bay', photos: [`/v1/files/${photo}`] });
    expect((await call(driver, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'other', description: 'Another report on it.' })).json().error.code).toBe('dispute_open');
    expect((await call(driver, 'GET', '/v1/disputes')).json().disputes).toHaveLength(1);
    const stranger = await makeUser(ctx);
    expect((await call(stranger, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'other', description: 'Not my booking at all.' })).statusCode).toBe(404);
  });
});

describe('notifications', () => {
  it('tells each side what happened, and marks them read', async () => {
    const { driver, host, booking } = await setup();
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    const hostInbox = (await call(host, 'GET', '/v1/notifications')).json();
    expect(hostInbox.notifications.some((n: { title: string }) => n.title === 'New booking request')).toBe(true);
    const driverInbox = (await call(driver, 'GET', '/v1/notifications')).json();
    expect(driverInbox.notifications[0]).toMatchObject({ title: 'Booking accepted', bookingId: booking.id, read: false });
    expect(driverInbox.unread).toBeGreaterThan(0);
    await call(driver, 'POST', '/v1/notifications/read', {});
    expect((await call(driver, 'GET', '/v1/notifications')).json().unread).toBe(0);
  });
});

describe('host earnings and payouts', () => {
  it('adds up completed bookings, encrypts the account, and pays out only what is available', async () => {
    const { host } = await completed();
    // 2 h bay (Rs 200) + 10 kWh x Rs 60 (Rs 600) = Rs 800; Charge.pk 12% = Rs 96; host Rs 704.
    const e = (await call(host, 'GET', '/v1/host/earnings')).json();
    expect(e).toMatchObject({ grossPaisa: 80_000, commissionPaisa: 9600, netPaisa: 70_400, availablePaisa: 70_400, completedBookings: 1, account: null });

    expect((await call(host, 'POST', '/v1/host/payouts', { amountPaisa: 50_000 })).json().error.code).toBe('no_payout_account');
    expect((await call(host, 'PUT', '/v1/host/payout-account', { method: 'jazzcash', accountTitle: 'Host Person', accountNumber: '12345' })).statusCode).toBe(400);
    const acct = await call(host, 'PUT', '/v1/host/payout-account', { method: 'raast', accountTitle: 'Host Person', accountNumber: 'PK36 SCBL 0000 0011 2345 6702', bankName: 'Standard Chartered' });
    expect(acct.json()).toEqual({ method: 'raast', accountTitle: 'Host Person', accountNumberMasked: '•••• 6702', bankName: 'Standard Chartered' });
    const { rows } = await ctx.owner.query('select account_number_enc from payout_accounts where user_id = $1', [host.userId]);
    expect(rows[0].account_number_enc).toMatch(/^v1\./);
    expect(rows[0].account_number_enc).not.toContain('0011');

    expect((await call(host, 'POST', '/v1/host/payouts', { amountPaisa: 80_000 })).json().error.code).toBe('insufficient_balance');
    // Two taps at once: only one request goes through.
    const [a, b] = await Promise.all([call(host, 'POST', '/v1/host/payouts', { amountPaisa: 60_000 }), call(host, 'POST', '/v1/host/payouts', { amountPaisa: 60_000 })]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
    const after = (await call(host, 'GET', '/v1/host/earnings')).json();
    expect(after).toMatchObject({ availablePaisa: 10_400, pendingPayoutPaisa: 60_000 });
    expect(after.payouts[0]).toMatchObject({ status: 'requested', accountNumberMasked: '•••• 6702' });
  });

  it('is only for hosts', async () => {
    const driver = await makeUser(ctx);
    expect((await call(driver, 'GET', '/v1/host/earnings')).json().error.code).toBe('host_role_required');
  });
});

describe('reports and support', () => {
  it('takes one open report per person per listing, never about your own', async () => {
    const { host, charger } = await liveCharger(ctx, staff);
    const driver = await makeUser(ctx);
    const report = { reason: 'other', details: 'The map pin is on the wrong street.' };
    expect((await call(driver, 'POST', `/v1/chargers/${charger.id}/report`, report)).statusCode).toBe(202);
    expect((await call(driver, 'POST', `/v1/chargers/${charger.id}/report`, report)).statusCode).toBe(202);
    const { rows } = await ctx.owner.query('select count(*)::int as n from listing_reports where charger_id = $1', [charger.id]);
    expect(rows[0].n).toBe(1);
    expect((await call(host, 'POST', `/v1/chargers/${charger.id}/report`, report)).json().error.code).toBe('own_listing');
  });

  it('records support requests, including account deletion, only for your own bookings', async () => {
    const { driver, booking } = await setup();
    const res = await call(driver, 'POST', '/v1/support/requests', { topic: 'account_deletion', details: 'Please delete my account and data.' });
    expect(res.statusCode).toBe(201);
    expect(res.json().reference).toMatch(/^[0-9A-F]{8}$/);
    const inbox = (await call(driver, 'GET', '/v1/notifications')).json().notifications;
    expect(inbox[0].title).toBe('Deletion request received');
    expect((await call(driver, 'POST', '/v1/support/requests', { topic: 'other', details: 'About my booking today.', bookingId: booking.id })).statusCode).toBe(201);
    const stranger = await makeUser(ctx);
    expect((await call(stranger, 'POST', '/v1/support/requests', { topic: 'other', details: 'Someone else booking.', bookingId: booking.id })).statusCode).toBe(404);
  });
});

describe('payout account changes', () => {
  it('keeps the saved number when only the title or bank changes, and refuses a method change without a number', async () => {
    const host = await makeUser(ctx, 'Host Person', true);
    await call(host, 'PUT', '/v1/host/payout-account', { method: 'jazzcash', accountTitle: 'Host Person', accountNumber: '03001234567' });
    const renamed = await call(host, 'PUT', '/v1/host/payout-account', { method: 'jazzcash', accountTitle: 'Host P. Khan' });
    expect(renamed.json()).toMatchObject({ accountTitle: 'Host P. Khan', accountNumberMasked: '•••• 4567' });
    expect((await call(host, 'PUT', '/v1/host/payout-account', { method: 'raast', accountTitle: 'Host P. Khan' })).statusCode).toBe(400);
  });
});
