import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, createTestContext, login, toE164, type TestContext } from './helpers';
import { completedBooking, liveCharger, makeAdmin, makeStaff, makeUser, requestBooking, upload, type Who } from './fixtures';

let ctx: TestContext;
let reviewer: Who;
let admin: Who;
beforeAll(async () => {
  ctx = await createTestContext();
  reviewer = await makeStaff(ctx);
  admin = await makeAdmin(ctx);
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
});

const call = (who: Who, method: 'GET' | 'POST' | 'PUT' | 'PATCH', url: string, payload?: object) =>
  ctx.app.inject({ method, url, headers: bearer(who.token), ...(payload ? { payload } : {}) });

const auditFor = async (targetId: string) =>
  (await ctx.owner.query<{ action: string; actor_id: string }>(`select action, actor_id from audit_log where target_id = $1 order by id`, [targetId])).rows;

const inbox = async (who: Who) => (await call(who, 'GET', '/v1/notifications')).json().notifications as { title: string; body: string }[];

describe('who can use the staff console', () => {
  it('answers 404 to everyone who is not staff, and keeps money and accounts for admins', async () => {
    const user = await makeUser(ctx);
    for (const url of ['/v1/admin/summary', '/v1/admin/disputes', '/v1/admin/support-requests', '/v1/admin/users?q=test']) {
      expect((await call(user, 'GET', url)).statusCode).toBe(404);
    }
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/admin/summary' })).statusCode).toBe(401);

    const summary = (await call(reviewer, 'GET', '/v1/admin/summary')).json();
    expect(summary.staff.role).toBe('reviewer');
    expect(summary.counts.payoutsToSend).toBe(0);
    expect((await call(reviewer, 'GET', '/v1/admin/payouts')).statusCode).toBe(404);
    expect((await call(reviewer, 'POST', `/v1/admin/users/${user.userId}/status`, { status: 'suspended', reason: 'Testing' })).statusCode).toBe(404);
    expect((await call(reviewer, 'POST', `/v1/admin/users/${user.userId}/delete`, { confirmPhone: '03000000000' })).statusCode).toBe(404);

    expect((await call(admin, 'GET', '/v1/admin/summary')).json().staff.role).toBe('admin');
    expect((await call(admin, 'GET', '/v1/admin/payouts')).statusCode).toBe(200);
  });
});

describe('disputes', () => {
  it('moves a dispute on, tells the person who opened it, and records who decided', async () => {
    const { driver, host, booking } = await requestBooking(ctx, reviewer);
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    const photo = (await upload(ctx, driver.token, 'dispute_photo')).json().id;
    const opened = (await call(driver, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'ice_blocking_bay', description: 'A petrol car was in the bay.', photoIds: [photo] })).json();

    const queue = (await call(reviewer, 'GET', '/v1/admin/disputes')).json().disputes;
    const row = queue.find((d: { id: string }) => d.id === opened.id);
    expect(row).toMatchObject({ status: 'submitted', photos: [`/v1/files/${photo}`], openedBy: { id: driver.userId, side: 'driver' } });
    expect(row.booking).toMatchObject({ id: booking.id, driver: { id: driver.userId }, host: { id: host.userId } });

    const looking = await call(reviewer, 'POST', `/v1/admin/disputes/${opened.id}`, { status: 'under_review' });
    expect(looking.json().status).toBe('under_review');
    expect((await call(reviewer, 'POST', `/v1/admin/disputes/${opened.id}`, { status: 'resolved' })).statusCode).toBe(400);
    const resolved = await call(reviewer, 'POST', `/v1/admin/disputes/${opened.id}`, { status: 'resolved', note: 'We spoke to the host; it will not happen again.' });
    expect(resolved.json()).toMatchObject({ status: 'resolved', resolutionNote: 'We spoke to the host; it will not happen again.' });
    expect((await call(reviewer, 'POST', `/v1/admin/disputes/${opened.id}`, { status: 'rejected', note: 'Changing my mind.' })).json().error.code).toBe('invalid_state');

    expect((await inbox(driver))[0]).toMatchObject({ title: 'Your report is resolved', body: 'We spoke to the host; it will not happen again.' });
    expect((await call(driver, 'GET', '/v1/disputes')).json().disputes[0].status).toBe('resolved');
    expect(await auditFor(opened.id)).toEqual([
      expect.objectContaining({ action: 'dispute.under_review', actor_id: reviewer.userId }),
      expect.objectContaining({ action: 'dispute.resolved', actor_id: reviewer.userId }),
    ]);
    const closed = (await call(reviewer, 'GET', '/v1/admin/disputes?status=resolved')).json().disputes;
    expect(closed.some((d: { id: string }) => d.id === opened.id)).toBe(true);
    expect((await call(reviewer, 'GET', '/v1/admin/disputes')).json().disputes.some((d: { id: string }) => d.id === opened.id)).toBe(false);
  });
});

describe('meter readings', () => {
  it('lets an admin confirm or correct the readings of a finished session, holding the money until the dispute closes', async () => {
    const { driver, host, booking } = await completedBooking(ctx, reviewer, { confirm: false });
    const dispute = (await call(driver, 'POST', '/v1/disputes', { bookingId: booking.id, reason: 'billing_paisa_discrepancy', description: 'The meter said 105 at the end.' })).json();
    const row = (await call(reviewer, 'GET', '/v1/admin/disputes')).json().disputes.find((d: { id: string }) => d.id === dispute.id);
    expect(row.booking).toMatchObject({
      meterStartKwh: 100,
      meterEndKwh: 110,
      energyKwh: 10,
      startedBy: 'driver',
      endedBy: 'driver',
      powerKw: 7.4,
      batteryKwh: 60,
      readingsUnusual: false,
      readingsConfirmedAt: null,
      hostPaisa: 70_400,
    });
    expect(row.booking.plausibleKwh).toBeGreaterThan(18); // two hours at 7.4 kW

    const url = `/v1/admin/bookings/${booking.id}/readings`;
    expect((await call(reviewer, 'POST', url, { startKwh: 100, endKwh: 105, note: 'Checked the meter photo.' })).statusCode).toBe(404);
    expect((await call(admin, 'POST', url, { startKwh: 100, endKwh: 95, note: 'Typo' })).statusCode).toBe(400);
    const fixed = await call(admin, 'POST', url, { startKwh: 100, endKwh: 105, note: 'Checked the meter photo.' });
    // 2 h bay Rs 200 + 5 kWh x Rs 60 = Rs 500; the host keeps 88%: Rs 440.
    expect(fixed.json()).toMatchObject({ energyKwh: 5, totalPaisa: 50_000, hostPaisa: 44_000 });
    const after = (await call(driver, 'GET', `/v1/bookings/${booking.id}`)).json();
    expect(after.final).toMatchObject({ energyKwh: 5, totalPaisa: 50_000, hostPaisa: 44_000 });
    expect(after.meter).toMatchObject({ startKwh: 100, endKwh: 105 });
    expect(after.readingsCheck).toMatchObject({ confirmedBy: 'charge_pk', onHold: true });
    expect((await inbox(driver))[0]).toMatchObject({ title: 'Readings corrected' });
    expect((await inbox(host))[0]!.body).toContain('You earn Rs 440');
    expect(await auditFor(booking.id)).toContainEqual(expect.objectContaining({ action: 'booking.readings_corrected', actor_id: admin.userId }));

    // The report is still open, so the money waits until the team closes it.
    const earnings = async () => (await call(host, 'GET', '/v1/host/earnings')).json();
    expect(await earnings()).toMatchObject({ availablePaisa: 0, awaitingConfirmationPaisa: 44_000 });
    await call(reviewer, 'POST', `/v1/admin/disputes/${dispute.id}`, { status: 'resolved', note: 'We corrected the readings to 105 kWh.' });
    expect(await earnings()).toMatchObject({ availablePaisa: 44_000, awaitingConfirmationPaisa: 0 });

    // Same readings again: a confirmation, not a correction.
    await call(admin, 'POST', url, { startKwh: 100, endKwh: 105, note: 'Checked again.' });
    expect((await inbox(driver))[0]).toMatchObject({ title: 'Readings confirmed' });
  });
});

describe('listing reports and support', () => {
  it('closes a listing report with a note to the reporter', async () => {
    const { charger } = await liveCharger(ctx, reviewer);
    const driver = await makeUser(ctx);
    await call(driver, 'POST', `/v1/chargers/${charger.id}/report`, { reason: 'other', details: 'The pin is on the wrong street.' });
    const report = (await call(reviewer, 'GET', '/v1/admin/listing-reports')).json().reports.find((r: { charger: { id: string } }) => r.charger.id === charger.id);
    expect(report).toMatchObject({ status: 'submitted', reportedBy: { id: driver.userId } });
    const closed = await call(reviewer, 'POST', `/v1/admin/listing-reports/${report.id}`, { status: 'rejected', note: 'We checked: the pin is right.' });
    expect(closed.json().status).toBe('rejected');
    expect((await inbox(driver))[0]).toMatchObject({ title: 'Your listing report was closed', body: 'We checked: the pin is right.' });
  });

  it('sends a support reply to the person who asked', async () => {
    const driver = await makeUser(ctx);
    const asked = (await call(driver, 'POST', '/v1/support/requests', { topic: 'other', details: 'How do I change my number?' })).json();
    const reply = await call(reviewer, 'POST', `/v1/admin/support-requests/${asked.id}`, { status: 'resolved', note: 'Message us from the new number and we will move it.' });
    expect(reply.json()).toMatchObject({ status: 'resolved', reference: asked.reference, user: { id: driver.userId } });
    expect((await inbox(driver))[0]).toMatchObject({ title: 'Reply from Charge.pk support', body: 'Message us from the new number and we will move it.' });
    expect((await call(reviewer, 'POST', '/v1/admin/support-requests/00000000-0000-4000-8000-000000000000', { status: 'under_review' })).statusCode).toBe(404);
  });
});

describe('payouts', () => {
  async function hostWithPayout(amountPaisa: number) {
    const { host } = await completedBooking(ctx, reviewer);
    await call(host, 'PUT', '/v1/host/payout-account', { method: 'raast', accountTitle: 'Host Person', accountNumber: 'PK36 SCBL 0000 0011 2345 6702', bankName: 'Standard Chartered' });
    const payout = (await call(host, 'POST', '/v1/host/payouts', { amountPaisa })).json().payouts[0] as { id: string };
    return { host, payout };
  }

  it('shows the full account only to admins, audits it, and records the transfer', async () => {
    const { host, payout } = await hostWithPayout(50_000);
    const row = (await call(admin, 'GET', '/v1/admin/payouts')).json().payouts.find((p: { id: string }) => p.id === payout.id);
    expect(row).toMatchObject({ status: 'requested', amountPaisa: 50_000, accountNumberMasked: '•••• 6702', host: { id: host.userId } });
    expect(JSON.stringify(row)).not.toContain('0011');

    expect((await call(reviewer, 'GET', `/v1/admin/payouts/${payout.id}/destination`)).statusCode).toBe(404);
    const dest = await call(admin, 'GET', `/v1/admin/payouts/${payout.id}/destination`);
    expect(dest.json()).toEqual({ method: 'raast', accountTitle: 'Host Person', accountNumber: 'PK36SCBL0000001123456702', bankName: 'Standard Chartered' });
    expect(dest.headers['cache-control']).toContain('no-store');

    await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'processing' });
    expect((await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'paid' })).statusCode).toBe(400);
    const paid = await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'paid', reference: 'RAAST-778899' });
    expect(paid.json()).toMatchObject({ status: 'paid', reference: 'RAAST-778899' });
    expect(paid.json().settledAt).not.toBeNull();
    expect((await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'rejected', note: 'Too late.' })).json().error.code).toBe('invalid_state');

    expect((await call(host, 'GET', '/v1/host/earnings')).json()).toMatchObject({ paidOutPaisa: 50_000, pendingPayoutPaisa: 0, availablePaisa: 20_400 });
    expect((await inbox(host))[0]).toMatchObject({ title: 'Payout sent' });
    expect((await auditFor(payout.id)).map((a) => a.action)).toEqual(['payout.requested', 'payout.destination_viewed', 'payout.processing', 'payout.paid']);
  });

  it('puts a rejected payout back in the available balance', async () => {
    const { host, payout } = await hostWithPayout(70_400);
    expect((await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'rejected' })).statusCode).toBe(400);
    await call(admin, 'POST', `/v1/admin/payouts/${payout.id}`, { status: 'rejected', note: 'the account title does not match' });
    expect((await call(host, 'GET', '/v1/host/earnings')).json()).toMatchObject({ availablePaisa: 70_400, pendingPayoutPaisa: 0 });
    expect((await inbox(host))[0]!.body).toContain('the account title does not match');
  });
});

describe('accounts', () => {
  it('finds people by phone number in any format, or by name', async () => {
    const s = await login(ctx);
    await call({ token: s.accessToken, userId: s.user.id }, 'PATCH', '/v1/me', { name: 'Zubaida Searchable' });
    const local = s.phone;
    for (const q of [local, toE164(local), `${local.slice(0, 4)} ${local.slice(4)}`]) {
      expect((await call(reviewer, 'GET', `/v1/admin/users?q=${encodeURIComponent(q)}`)).json().users.map((u: { id: string }) => u.id)).toEqual([s.user.id]);
    }
    expect((await call(reviewer, 'GET', '/v1/admin/users?q=zubaida%20search')).json().users[0].id).toBe(s.user.id);
    expect((await call(reviewer, 'GET', '/v1/admin/users?q=%25%25')).json().users.length).toBe(0);
    const one = (await call(reviewer, 'GET', `/v1/admin/users/${s.user.id}`)).json();
    expect(one).toMatchObject({ id: s.user.id, name: 'Zubaida Searchable', counts: { listings: 0, bookingsAsDriver: 0 } });
  });

  it('suspends an account: signs it out everywhere and hides its listings, then reactivates it', async () => {
    const { host, charger } = await liveCharger(ctx, reviewer);
    const driver = await makeUser(ctx);
    expect((await call(admin, 'POST', `/v1/admin/users/${host.userId}/status`, { status: 'suspended', reason: 'Fake listing photos' })).json().status).toBe('suspended');
    expect((await call(host, 'GET', '/v1/me')).statusCode).toBe(401);
    expect((await call(driver, 'GET', `/v1/chargers/${charger.id}`)).statusCode).toBe(404);

    expect((await call(admin, 'POST', `/v1/admin/users/${host.userId}/status`, { status: 'active', reason: 'Photos replaced' })).json().status).toBe('active');
    expect((await call(driver, 'GET', `/v1/chargers/${charger.id}`)).statusCode).toBe(200);
    expect((await auditFor(host.userId)).map((a) => a.action)).toEqual(expect.arrayContaining(['account.suspended', 'account.reactivated']));

    expect((await call(admin, 'POST', `/v1/admin/users/${admin.userId}/status`, { status: 'suspended', reason: 'Myself' })).json().error.code).toBe('own_account');
    expect((await call(admin, 'POST', `/v1/admin/users/${reviewer.userId}/status`, { status: 'suspended', reason: 'Staff' })).json().error.code).toBe('staff_account');
  });

  it('deletes an account on request: cancels upcoming bookings, removes personal data, and frees the number', async () => {
    const { driver, host, booking, charger } = await requestBooking(ctx, reviewer);
    await call(host, 'POST', `/v1/bookings/${booking.id}/approve`);
    const hostPhone = (await ctx.owner.query<{ phone: string }>('select phone from users where id = $1', [host.userId])).rows[0]!.phone;
    const asked = (await call(host, 'POST', '/v1/support/requests', { topic: 'account_deletion', details: 'Please delete my account.' })).json();

    expect((await call(admin, 'POST', `/v1/admin/users/${host.userId}/delete`, { confirmPhone: '03001112223' })).json().error.code).toBe('confirmation_mismatch');
    const deleted = await call(admin, 'POST', `/v1/admin/users/${host.userId}/delete`, { confirmPhone: `0${hostPhone.slice(3)}`, supportRequestId: asked.id });
    expect(deleted.json()).toEqual({ deleted: true, cancelledBookings: 1 });

    expect((await call(host, 'GET', '/v1/me')).statusCode).toBe(401);
    const { rows } = await ctx.owner.query('select status, name, email, city, avatar_url from users where id = $1', [host.userId]);
    expect(rows[0]).toEqual({ status: 'deleted', name: 'Deleted user', email: null, city: null, avatar_url: null });
    const docs = await ctx.owner.query(`select count(*)::int as n from files where owner_id = $1`, [host.userId]);
    expect(docs.rows[0].n).toBe(0);
    expect((await call(driver, 'GET', `/v1/bookings/${booking.id}`)).json()).toMatchObject({ status: 'cancelled', cancelledBy: 'host' });
    expect((await inbox(driver))[0]!.title).toBe('Booking cancelled');
    expect((await call(driver, 'GET', `/v1/chargers/${charger.id}`)).statusCode).toBe(404);
    expect((await ctx.owner.query('select status from support_requests where id = $1', [asked.id])).rows[0].status).toBe('resolved');
    expect((await call(admin, 'POST', `/v1/admin/users/${host.userId}/delete`, { confirmPhone: `0${hostPhone.slice(3)}` })).statusCode).toBe(404);

    // The number can sign up again, as a new, empty account.
    const again = await login(ctx, `0${hostPhone.slice(3)}`);
    expect(again.user.id).not.toBe(host.userId);
    expect(again.user.name).toBe('');
  });

  it('will not delete an account while money or a session is in flight', async () => {
    const { host } = await completedBooking(ctx, reviewer);
    await call(host, 'PUT', '/v1/host/payout-account', { method: 'jazzcash', accountTitle: 'Host Person', accountNumber: '03001234567' });
    expect((await call(host, 'POST', '/v1/host/payouts', { amountPaisa: 50_000 })).statusCode).toBe(201);
    const phone = (await ctx.owner.query<{ phone: string }>('select phone from users where id = $1', [host.userId])).rows[0]!.phone;
    const refused = await call(admin, 'POST', `/v1/admin/users/${host.userId}/delete`, { confirmPhone: phone });
    expect(refused.json(), refused.body).toMatchObject({ error: { code: 'payout_pending' } });
    expect((await call(admin, 'POST', `/v1/admin/users/${reviewer.userId}/delete`, { confirmPhone: '03000000000' })).json().error.code).toBe('confirmation_mismatch');
  });
});
