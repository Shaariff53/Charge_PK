import { randomInt } from 'node:crypto';
import type { BookingDto, CreateChargerBody, HostChargerDto, VehicleDto, WeeklySchedule } from '@charge-pk/shared';
import { bearer, login, type TestContext } from './helpers';

/** A tiny file that passes the JPEG content check. */
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);

export type Who = { token: string; userId: string; docs?: { cnicFront: string; cnicBack: string; utilityBill: string } };

export async function upload(ctx: TestContext, token: string, purpose: string, body: Buffer = JPEG, contentType = 'image/jpeg') {
  return ctx.app.inject({ method: 'POST', url: `/v1/files?purpose=${purpose}`, headers: { ...bearer(token), 'content-type': contentType }, payload: body });
}

export async function makeUser(ctx: TestContext, name = 'Test Person', host = false): Promise<Who> {
  const s = await login(ctx);
  const h = bearer(s.accessToken);
  await ctx.app.inject({ method: 'PATCH', url: '/v1/me', headers: h, payload: { name } });
  if (!host) return { token: s.accessToken, userId: s.user.id };
  await ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: h, payload: { roles: ['driver', 'host'], activeRole: 'host' } });
  const doc = async () => (await upload(ctx, s.accessToken, 'kyc_document')).json().id as string;
  return { token: s.accessToken, userId: s.user.id, docs: { cnicFront: await doc(), cnicBack: await doc(), utilityBill: await doc() } };
}

export async function makeStaff(ctx: TestContext): Promise<Who> {
  const staff = await makeUser(ctx, 'Staff Reviewer');
  await ctx.owner.query(`update users set staff_role = 'reviewer' where id = $1`, [staff.userId]);
  return staff;
}

const day = (start: string, end: string) => ({ enabled: true, start, end });
export const ALL_DAY: WeeklySchedule = {
  monday: day('00:00', '23:59'),
  tuesday: day('00:00', '23:59'),
  wednesday: day('00:00', '23:59'),
  thursday: day('00:00', '23:59'),
  friday: day('00:00', '23:59'),
  saturday: day('00:00', '23:59'),
  sunday: day('00:00', '23:59'),
};

export function listingBody(overrides: Partial<CreateChargerBody> = {}): Omit<CreateChargerBody, 'documents'> {
  return {
    name: 'Booking Test Bay',
    description: 'Driveway bay with a 7.4 kW wallbox for booking tests.',
    city: 'Lahore',
    area: 'Johar Town',
    street: 'Block G1',
    houseNo: '101',
    location: { lat: 31.3 + randomInt(0, 10_000) / 100_000, lng: 74.1 + randomInt(0, 10_000) / 100_000 },
    accessType: 'restricted',
    isGatedCommunity: false,
    brand: 'Zaptec',
    model: 'Go',
    hardwareType: 'wallbox',
    currentType: 'AC',
    connectors: ['type2'],
    powerKw: 7.4,
    phase: 'single',
    cableTethered: true,
    ocppSmart: false,
    isSolar: false,
    solarCapacityKw: null,
    hasBackupPower: false,
    safety: { earthingConfirmed: true, breakerConfirmed: true, safetyAcknowledged: true, electricianInstalled: true },
    parkingType: 'driveway',
    accessInstructions: 'Gate code 5150, bay on the right.',
    pricing: { energyPerKwhPaisa: 6000, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 20000, minBookingMinutes: 60 },
    schedule: ALL_DAY,
    instantBook: false,
    bufferMinutes: 30,
    ...overrides,
  };
}

/** A host with an approved, live listing. */
export async function liveCharger(ctx: TestContext, staff: Who, overrides: Partial<CreateChargerBody> = {}): Promise<{ host: Who; charger: HostChargerDto }> {
  const host = await makeUser(ctx, 'Host Person', true);
  const created = await ctx.app.inject({ method: 'POST', url: '/v1/host/chargers', headers: bearer(host.token), payload: { ...listingBody(overrides), documents: host.docs } });
  if (created.statusCode !== 201) throw new Error(`create failed: ${created.body}`);
  const approved = await ctx.app.inject({ method: 'POST', url: `/v1/admin/chargers/${created.json().id}/review`, headers: bearer(staff.token), payload: { decision: 'approve' } });
  if (approved.statusCode !== 200) throw new Error(`approve failed: ${approved.body}`);
  return { host, charger: approved.json() };
}

export async function addVehicle(ctx: TestContext, who: Who, overrides: Record<string, unknown> = {}): Promise<VehicleDto> {
  const res = await ctx.app.inject({
    method: 'POST',
    url: '/v1/vehicles',
    headers: bearer(who.token),
    payload: { make: 'BYD', model: 'Atto 3', batteryKwh: 60, connector: 'ccs2', plateNumber: `LEA-${randomInt(10, 99)}-${randomInt(1000, 9999)}`, rangeKm: 420, ...overrides },
  });
  if (res.statusCode !== 201) throw new Error(`vehicle failed: ${res.body}`);
  return res.json();
}

/** The next half hour at least `hoursAhead` from now, as ISO. */
export function slot(hoursAhead: number): string {
  const t = Date.now() + hoursAhead * 3_600_000;
  return new Date(Math.ceil(t / 1_800_000) * 1_800_000).toISOString();
}

/** A time in Pakistan (UTC+5): `daysAhead` days from today at hour:minute, as ISO. */
export function pktAt(daysAhead: number, hour: number, minute = 0): string {
  const today = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  const midnight = Date.parse(`${today}T00:00:00Z`) - 5 * 3_600_000;
  return new Date(midnight + daysAhead * 86_400_000 + (hour * 60 + minute) * 60_000).toISOString();
}

export async function makeAdmin(ctx: TestContext, name = 'Staff Admin'): Promise<Who> {
  const admin = await makeUser(ctx, name);
  await ctx.owner.query(`update users set staff_role = 'admin' where id = $1`, [admin.userId]);
  return admin;
}

/** A driver with a car, a live charger, and a booking request `daysAhead` days from now at 10:00 Pakistan time. */
export async function requestBooking(ctx: TestContext, staff: Who, opts: { instantBook?: boolean; hour?: number; minutes?: number; daysAhead?: number } = {}) {
  const { host, charger } = await liveCharger(ctx, staff, { instantBook: opts.instantBook ?? false });
  const driver = await makeUser(ctx, 'Driver Person');
  const vehicle = await addVehicle(ctx, driver);
  const res = await ctx.app.inject({
    method: 'POST',
    url: '/v1/bookings',
    headers: bearer(driver.token),
    payload: { chargerId: charger.id, vehicleId: vehicle.id, startAt: pktAt(opts.daysAhead ?? 1, opts.hour ?? 10), durationMinutes: opts.minutes ?? 120, paymentMethod: 'jazzcash' },
  });
  if (res.statusCode !== 201) throw new Error(`booking failed: ${res.body}`);
  return { host, driver, charger, vehicle, booking: res.json() as BookingDto };
}

/** Moves a booking so it starts `minutesAgo` minutes ago (the clock cannot be moved in a live database). */
export async function shiftToNow(ctx: TestContext, bookingId: string, minutesAgo: number, durationMinutes = 120) {
  await ctx.owner.query(
    `update bookings set start_at = now() - make_interval(mins => $2::int), end_at = now() - make_interval(mins => $2::int) + make_interval(mins => $3::int),
            block_end_at = now() - make_interval(mins => $2::int) + make_interval(mins => $3::int) where id = $1`,
    [bookingId, minutesAgo, durationMinutes]
  );
}

/** Backdates when charging started (readings are checked against the charger's power over that time). */
export async function chargingSince(ctx: TestContext, bookingId: string, minutesAgo: number) {
  await ctx.owner.query(`update bookings set started_at = now() - make_interval(mins => $2::int) where id = $1`, [bookingId, minutesAgo]);
}

/**
 * A booking charged from 100 to 110 kWh over two hours, readings entered by the driver: Rs 800
 * billed, Rs 704 for the host. The host confirms the readings unless `confirm` is false.
 */
export async function completedBooking(ctx: TestContext, staff: Who, { confirm = true }: { confirm?: boolean } = {}) {
  const s = await requestBooking(ctx, staff);
  const as = (who: Who, url: string, payload?: object) => ctx.app.inject({ method: 'POST', url, headers: bearer(who.token), ...(payload ? { payload } : {}) });
  await as(s.host, `/v1/bookings/${s.booking.id}/approve`);
  await shiftToNow(ctx, s.booking.id, 5, 120);
  await as(s.driver, `/v1/bookings/${s.booking.id}/start`, { meterKwh: 100 });
  await chargingSince(ctx, s.booking.id, 120);
  const done = await as(s.driver, `/v1/bookings/${s.booking.id}/finish`, { meterKwh: 110 });
  if (done.statusCode !== 200) throw new Error(`finish failed: ${done.body}`);
  if (confirm) {
    const ok = await as(s.host, `/v1/bookings/${s.booking.id}/confirm-readings`);
    if (ok.statusCode !== 200) throw new Error(`confirm failed: ${ok.body}`);
  }
  return { ...s, finished: done.json() as BookingDto };
}
