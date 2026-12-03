import { and, asc, count, desc, eq, ilike, inArray, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import {
  CaseDecisionBody,
  CaseQueueQuery,
  CorrectReadingsBody,
  DeleteUserBody,
  PayoutDecisionBody,
  PayoutQueueQuery,
  UserSearchQuery,
  UserStatusBody,
  normalizePakistaniMobile,
  type AdminDisputeDto,
  type AdminListingReportDto,
  type AdminPayoutDto,
  type AdminSummaryDto,
  type AdminSupportRequestDto,
  type AdminUserDto,
  type PayoutDestinationDto,
} from '@charge-pk/shared';
import type { Config } from '../../config';
import type { Database } from '../../db/client';
import {
  bookings,
  chargers,
  disputes,
  files,
  listingReports,
  notifications,
  payoutAccounts,
  payouts,
  supportRequests,
  users,
  vehicles,
  type User,
} from '../../db/schema';
import { decryptField } from '../../lib/crypto';
import { AppError, Errors, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import type { TokenService } from '../auth/token.service';
import { durationMinutes, ratesOf } from '../bookings/bookings.dto';
import { breakdown } from '../bookings/pricing';
import { METER_SLACK_KWH, plausibleKwh, sideOf } from '../bookings/readings';
import { fileUrl } from '../files/files.routes';
import { notify, type NewNotification } from '../notifications/notifications';
import { requireStaff } from '../users/access';

interface Deps {
  db: Database;
  config: Config;
  tokens: TokenService;
  authenticate: preHandlerHookHandler;
}

type Staff = Awaited<ReturnType<typeof requireStaff>>;
const IdParams = z.strictObject({ id: z.uuid() });
const OPEN = ['submitted', 'under_review'] as const;
const person = (u: Pick<User, 'id' | 'name' | 'phone' | 'status'>) => ({ id: u.id, name: u.name || '(no name)', phone: u.phone, status: u.status });
const mask = (last4: string) => `•••• ${last4}`;

/**
 * The staff console's API: disputes, listing reports, support requests, payouts and accounts.
 * Everyone else gets 404 for all of it. Admin-only actions also answer 404 to reviewers.
 */
export async function adminOpsRoutes(app: FastifyInstance, { db, config, tokens, authenticate }: Deps): Promise<void> {
  app.addHook('preHandler', authenticate);
  const staffByRequest = new WeakMap<FastifyRequest, Staff>();
  app.addHook('preHandler', async (req) => {
    staffByRequest.set(req, await requireStaff(db, requireAuth(req).userId));
  });
  const staffOf = (req: FastifyRequest): Staff => {
    const s = staffByRequest.get(req);
    if (!s) throw Errors.notFound();
    return s;
  };
  const adminOf = (req: FastifyRequest): Staff => {
    const s = staffOf(req);
    if (s.staffRole !== 'admin') throw Errors.notFound();
    return s;
  };
  const audit = (req: FastifyRequest, staff: Staff, action: string, target: { type: string; id: string }, metadata?: Record<string, unknown>) =>
    writeAudit(db, { actor: { type: 'admin', id: staff.id }, action, target, metadata }, req);

  const statusFilter = <T extends readonly string[]>(column: SQL.Aliased | Parameters<typeof eq>[0], status: string, open: T) =>
    status === 'open' ? inArray(column as never, open as never) : eq(column as never, status as never);

  /* ---------- Overview ---------- */

  app.get('/v1/admin/summary', async (req): Promise<AdminSummaryDto> => {
    const staff = staffOf(req);
    const one = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
    return {
      staff: { id: staff.id, name: staff.name, role: staff.staffRole },
      counts: {
        listingsToReview: await one(db.select({ value: count() }).from(chargers).where(and(eq(chargers.status, 'submitted'), isNull(chargers.archivedAt)))),
        openDisputes: await one(db.select({ value: count() }).from(disputes).where(inArray(disputes.status, OPEN))),
        openReports: await one(db.select({ value: count() }).from(listingReports).where(inArray(listingReports.status, OPEN))),
        openSupport: await one(db.select({ value: count() }).from(supportRequests).where(inArray(supportRequests.status, OPEN))),
        payoutsToSend: staff.staffRole === 'admin' ? await one(db.select({ value: count() }).from(payouts).where(inArray(payouts.status, ['requested', 'processing']))) : 0,
      },
    };
  });

  /* ---------- Disputes ---------- */

  const opener = alias(users, 'opener');
  const driver = alias(users, 'driver');
  const host = alias(users, 'host');

  async function disputeRows(where: SQL | undefined, limit = 100, offset = 0): Promise<AdminDisputeDto[]> {
    const rows = await db
      .select({ d: disputes, b: bookings, chargerName: chargers.name, powerKw: chargers.powerKw, batteryKwh: vehicles.batteryKwh, opener: { id: opener.id, name: opener.name, phone: opener.phone, status: opener.status }, driver: { id: driver.id, name: driver.name, phone: driver.phone, status: driver.status }, host: { id: host.id, name: host.name, phone: host.phone, status: host.status } })
      .from(disputes)
      .innerJoin(bookings, eq(bookings.id, disputes.bookingId))
      .innerJoin(chargers, eq(chargers.id, bookings.chargerId))
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(opener, eq(opener.id, disputes.openedBy))
      .innerJoin(driver, eq(driver.id, bookings.driverId))
      .innerJoin(host, eq(host.id, bookings.hostId))
      .where(where)
      .orderBy(asc(disputes.createdAt))
      .limit(limit)
      .offset(offset);
    return rows.map((r) => ({
      id: r.d.id,
      status: r.d.status,
      reason: r.d.reason,
      description: r.d.description,
      photos: r.d.photoIds.map(fileUrl),
      resolutionNote: r.d.resolutionNote,
      createdAt: r.d.createdAt.toISOString(),
      openedBy: { ...person(r.opener), side: r.opener.id === r.b.hostId ? 'host' : 'driver' },
      booking: {
        id: r.b.id,
        status: r.b.status,
        startAt: r.b.startAt.toISOString(),
        endAt: r.b.endAt.toISOString(),
        chargerId: r.b.chargerId,
        chargerName: r.chargerName,
        driver: person(r.driver),
        host: person(r.host),
        meterStartKwh: r.b.startMeterKwh,
        meterEndKwh: r.b.endMeterKwh,
        startedAt: r.b.startedAt?.toISOString() ?? null,
        endedAt: r.b.endedAt?.toISOString() ?? null,
        startedBy: sideOf(r.b, r.b.startedBy),
        endedBy: sideOf(r.b, r.b.endedBy),
        energyKwh: r.b.energyKwh,
        plausibleKwh: r.b.startedAt && r.b.endedAt ? plausibleKwh(r.powerKw, (r.b.endedAt.getTime() - r.b.startedAt.getTime()) / 60_000) : null,
        powerKw: r.powerKw,
        batteryKwh: r.batteryKwh,
        readingsUnusual: r.b.readingsUnusual,
        readingsConfirmedAt: r.b.readingsConfirmedAt?.toISOString() ?? null,
        totalPaisa: r.b.totalPaisa,
        hostPaisa: r.b.hostPaisa,
        estimateTotalPaisa: r.b.estimateTotalPaisa,
      },
    }));
  }

  app.get('/v1/admin/disputes', async (req) => {
    staffOf(req);
    const q = parse(CaseQueueQuery, req.query);
    return { disputes: await disputeRows(statusFilter(disputes.status, q.status, OPEN), q.limit, q.offset) };
  });

  /** Moves a case on; the note goes to the person who opened it. */
  async function decideCase<T extends typeof disputes | typeof listingReports | typeof supportRequests>(
    table: T,
    id: string,
    body: z.infer<typeof CaseDecisionBody>,
    extraSet: Record<string, unknown> = {}
  ) {
    const from = body.status === 'under_review' ? ['submitted'] : ['submitted', 'under_review'];
    const t = table as unknown as typeof disputes;
    const [row] = await db
      .update(t)
      .set({ status: body.status, ...extraSet } as never)
      .where(and(eq(t.id, id), inArray(t.status, from as never)))
      .returning({ id: t.id });
    if (!row) {
      const [exists] = await db.select({ status: t.status }).from(t).where(eq(t.id, id));
      if (!exists) throw Errors.notFound();
      throw new AppError(409, 'invalid_state', `This case is already ${exists.status.replace('_', ' ')}.`);
    }
  }

  const caseWords = { under_review: 'is being looked into', resolved: 'is resolved', rejected: 'was closed' } as const;

  app.post('/v1/admin/disputes/:id', async (req) => {
    const staff = staffOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(CaseDecisionBody, req.body);
    await decideCase(disputes, id, body, body.note ? { resolutionNote: body.note } : {});
    const [d] = await db.select({ openedBy: disputes.openedBy, bookingId: disputes.bookingId }).from(disputes).where(eq(disputes.id, id));
    await notify(db, {
      userId: d!.openedBy,
      type: 'system',
      title: `Your report ${caseWords[body.status]}`,
      body: body.note ?? 'Our team is looking into the problem you reported.',
      bookingId: d!.bookingId,
    });
    await audit(req, staff, `dispute.${body.status}`, { type: 'dispute', id });
    return (await disputeRows(eq(disputes.id, id)))[0];
  });

  /**
   * Admins: confirm or correct a finished session's meter readings (usually while handling a
   * dispute). The bill and the host's share are worked out again from the booking's own rates, the
   * readings count as confirmed, and both sides are told. Old and new values go to the audit log.
   */
  app.post('/v1/admin/bookings/:id/readings', async (req) => {
    const staff = adminOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(CorrectReadingsBody, req.body);
    const [row] = await db
      .select({ b: bookings, batteryKwh: vehicles.batteryKwh, chargerName: chargers.name })
      .from(bookings)
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(chargers, eq(chargers.id, bookings.chargerId))
      .where(eq(bookings.id, id));
    if (!row) throw Errors.notFound('No such booking.');
    const b = row.b;
    if (b.status !== 'completed' || !b.endedAt) throw new AppError(409, 'invalid_state', 'Only a finished charging session has readings to correct.');
    if (b.hostId === staff.id || b.driverId === staff.id) throw new AppError(409, 'own_booking', 'Another admin must handle a booking you are part of.');
    const energy = Math.round((body.endKwh - body.startKwh) * 1000) / 1000;
    if (energy > row.batteryKwh + METER_SLACK_KWH) throw new AppError(400, 'meter_too_high', `That is ${energy} kWh, more than this ${row.batteryKwh} kWh battery can take.`);
    const minutesLate = Math.max(0, (b.endedAt.getTime() - b.endAt.getTime()) / 60_000);
    const bill = breakdown(ratesOf(b), durationMinutes(b), energy, minutesLate);
    const changed = body.startKwh !== b.startMeterKwh || body.endKwh !== b.endMeterKwh;
    await db
      .update(bookings)
      .set({
        startMeterKwh: body.startKwh,
        endMeterKwh: body.endKwh,
        energyKwh: bill.energyKwh,
        bayPaisa: bill.bayPaisa,
        energyPaisa: bill.energyPaisa,
        overstayPaisa: bill.overstayPaisa,
        totalPaisa: bill.totalPaisa,
        commissionPaisa: bill.commissionPaisa,
        hostPaisa: bill.hostPaisa,
        readingsConfirmedAt: new Date(),
        readingsConfirmedBy: staff.id,
      })
      .where(and(eq(bookings.id, id), eq(bookings.status, 'completed')));
    const rsOf = (p: number) => `Rs ${(p / 100).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
    const what = changed ? `Charge.pk corrected the meter readings to ${body.startKwh} → ${body.endKwh} kWh (${bill.energyKwh} kWh).` : `Charge.pk confirmed the meter readings (${bill.energyKwh} kWh).`;
    await notify(db, [
      { userId: b.driverId, type: 'session', title: changed ? 'Readings corrected' : 'Readings confirmed', body: `${what} Total ${rsOf(bill.totalPaisa)}. ${body.note}`, bookingId: id },
      { userId: b.hostId, type: 'payment', title: changed ? 'Readings corrected' : 'Readings confirmed', body: `${what} You earn ${rsOf(bill.hostPaisa)} from ${row.chargerName}. ${body.note}`, bookingId: id },
    ]);
    await audit(req, staff, changed ? 'booking.readings_corrected' : 'booking.readings_confirmed', { type: 'booking', id }, {
      before: { startKwh: b.startMeterKwh, endKwh: b.endMeterKwh, totalPaisa: b.totalPaisa, hostPaisa: b.hostPaisa },
      after: { startKwh: body.startKwh, endKwh: body.endKwh, totalPaisa: bill.totalPaisa, hostPaisa: bill.hostPaisa },
      note: body.note,
    });
    return { bookingId: id, energyKwh: bill.energyKwh, totalPaisa: bill.totalPaisa, hostPaisa: bill.hostPaisa };
  });

  /* ---------- Listing reports ---------- */

  const reporter = alias(users, 'reporter');
  async function reportRows(where: SQL | undefined, limit = 100, offset = 0): Promise<AdminListingReportDto[]> {
    const rows = await db
      .select({ r: listingReports, charger: { id: chargers.id, name: chargers.name, status: chargers.status }, reporter: { id: reporter.id, name: reporter.name, phone: reporter.phone, status: reporter.status } })
      .from(listingReports)
      .innerJoin(chargers, eq(chargers.id, listingReports.chargerId))
      .innerJoin(reporter, eq(reporter.id, listingReports.reportedBy))
      .where(where)
      .orderBy(asc(listingReports.createdAt))
      .limit(limit)
      .offset(offset);
    return rows.map((r) => ({
      id: r.r.id,
      status: r.r.status,
      reason: r.r.reason,
      details: r.r.details,
      createdAt: r.r.createdAt.toISOString(),
      charger: r.charger,
      reportedBy: person(r.reporter),
    }));
  }

  app.get('/v1/admin/listing-reports', async (req) => {
    staffOf(req);
    const q = parse(CaseQueueQuery, req.query);
    return { reports: await reportRows(statusFilter(listingReports.status, q.status, OPEN), q.limit, q.offset) };
  });

  app.post('/v1/admin/listing-reports/:id', async (req) => {
    const staff = staffOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(CaseDecisionBody, req.body);
    await decideCase(listingReports, id, body);
    const [r] = await db.select({ by: listingReports.reportedBy, chargerId: listingReports.chargerId }).from(listingReports).where(eq(listingReports.id, id));
    if (body.status !== 'under_review') {
      await notify(db, { userId: r!.by, type: 'system', title: `Your listing report ${caseWords[body.status]}`, body: body.note!, chargerId: r!.chargerId });
    }
    await audit(req, staff, `listing_report.${body.status}`, { type: 'listing_report', id });
    return (await reportRows(eq(listingReports.id, id)))[0];
  });

  /* ---------- Support requests ---------- */

  const requester = alias(users, 'requester');
  async function supportRows(where: SQL | undefined, limit = 100, offset = 0): Promise<AdminSupportRequestDto[]> {
    const rows = await db
      .select({ s: supportRequests, user: { id: requester.id, name: requester.name, phone: requester.phone, status: requester.status } })
      .from(supportRequests)
      .innerJoin(requester, eq(requester.id, supportRequests.userId))
      .where(where)
      .orderBy(asc(supportRequests.createdAt))
      .limit(limit)
      .offset(offset);
    return rows.map((r) => ({
      id: r.s.id,
      reference: r.s.id.slice(0, 8).toUpperCase(),
      status: r.s.status,
      topic: r.s.topic,
      details: r.s.details,
      bookingId: r.s.bookingId,
      createdAt: r.s.createdAt.toISOString(),
      user: person(r.user),
    }));
  }

  app.get('/v1/admin/support-requests', async (req) => {
    staffOf(req);
    const q = parse(CaseQueueQuery, req.query);
    return { requests: await supportRows(statusFilter(supportRequests.status, q.status, OPEN), q.limit, q.offset) };
  });

  /** Reply to a support request: the note reaches the user as a notification. */
  app.post('/v1/admin/support-requests/:id', async (req) => {
    const staff = staffOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(CaseDecisionBody, req.body);
    await decideCase(supportRequests, id, body);
    const [s] = await db.select({ userId: supportRequests.userId, bookingId: supportRequests.bookingId }).from(supportRequests).where(eq(supportRequests.id, id));
    if (body.note) {
      await notify(db, { userId: s!.userId, type: 'system', title: 'Reply from Charge.pk support', body: body.note, bookingId: s!.bookingId ?? undefined });
    }
    await audit(req, staff, `support.${body.status}`, { type: 'support_request', id });
    return (await supportRows(eq(supportRequests.id, id)))[0];
  });

  /* ---------- Payouts (admins) ---------- */

  const payee = alias(users, 'payee');
  async function payoutRows(where: SQL | undefined, limit = 100, offset = 0): Promise<AdminPayoutDto[]> {
    const rows = await db
      .select({ p: payouts, host: { id: payee.id, name: payee.name, phone: payee.phone, status: payee.status } })
      .from(payouts)
      .innerJoin(payee, eq(payee.id, payouts.hostId))
      .where(where)
      .orderBy(asc(payouts.createdAt))
      .limit(limit)
      .offset(offset);
    return rows.map((r) => ({
      id: r.p.id,
      status: r.p.status,
      amountPaisa: r.p.amountPaisa,
      method: r.p.method,
      accountNumberMasked: mask(r.p.accountNumberLast4),
      reference: r.p.reference,
      createdAt: r.p.createdAt.toISOString(),
      settledAt: r.p.settledAt?.toISOString() ?? null,
      host: person(r.host),
    }));
  }

  app.get('/v1/admin/payouts', async (req) => {
    adminOf(req);
    const q = parse(PayoutQueueQuery, req.query);
    const where = q.status === 'open' ? inArray(payouts.status, ['requested', 'processing']) : eq(payouts.status, q.status);
    return { payouts: await payoutRows(where, q.limit, q.offset) };
  });

  /** The full account number, to send the money. Shown only to admins, and every view is audited. */
  app.get('/v1/admin/payouts/:id/destination', async (req): Promise<PayoutDestinationDto> => {
    const staff = adminOf(req);
    const { id } = parse(IdParams, req.params);
    const [p] = await db.select({ hostId: payouts.hostId, status: payouts.status }).from(payouts).where(eq(payouts.id, id));
    if (!p) throw Errors.notFound();
    const [account] = await db.select().from(payoutAccounts).where(eq(payoutAccounts.userId, p.hostId));
    if (!account) throw new AppError(409, 'no_payout_account', 'The host has removed their payout account.');
    await audit(req, staff, 'payout.destination_viewed', { type: 'payout', id });
    return {
      method: account.method,
      accountTitle: account.accountTitle,
      accountNumber: decryptField(config.DATA_ENCRYPTION_KEY, account.accountNumberEnc, `payout:${p.hostId}`),
      bankName: account.bankName,
    };
  });

  app.post('/v1/admin/payouts/:id', async (req) => {
    const staff = adminOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(PayoutDecisionBody, req.body);
    const from = body.status === 'processing' ? ['requested'] : ['requested', 'processing'];
    const [p] = await db
      .update(payouts)
      .set({ status: body.status, reference: body.reference ?? null, settledAt: body.status === 'paid' ? new Date() : null })
      .where(and(eq(payouts.id, id), inArray(payouts.status, from as never)))
      .returning();
    if (!p) {
      const [exists] = await db.select({ status: payouts.status }).from(payouts).where(eq(payouts.id, id));
      if (!exists) throw Errors.notFound();
      throw new AppError(409, 'invalid_state', `This payout is already ${exists.status}.`);
    }
    const rs = `Rs ${(p.amountPaisa / 100).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
    const message: Record<string, [string, string]> = {
      processing: ['Payout on its way', `We are sending ${rs} to your account ${mask(p.accountNumberLast4)}.`],
      paid: ['Payout sent', `${rs} was sent to ${mask(p.accountNumberLast4)}. Reference ${body.reference}.`],
      rejected: ['Payout not sent', `We could not send ${rs}: ${body.note}. The amount is back in your available balance.`],
    };
    const [title, text] = message[body.status]!;
    await notify(db, { userId: p.hostId, type: 'payment', title, body: text });
    await audit(req, staff, `payout.${body.status}`, { type: 'payout', id }, { amountPaisa: p.amountPaisa });
    return (await payoutRows(eq(payouts.id, id)))[0];
  });

  /* ---------- Accounts ---------- */

  const toUserDto = (u: User): AdminUserDto => ({
    ...person(u),
    city: u.city,
    roles: u.roles,
    staffRole: u.staffRole,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  });

  /** Find accounts by phone number (any format) or name. */
  app.get('/v1/admin/users', async (req) => {
    staffOf(req);
    const { q } = parse(UserSearchQuery, req.query);
    const phone = normalizePakistaniMobile(q);
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const where = phone.ok ? eq(users.phone, phone.e164) : or(ilike(users.name, pattern), ilike(users.phone, pattern));
    const rows = await db.select().from(users).where(where).orderBy(desc(users.createdAt)).limit(25);
    return { users: rows.map(toUserDto) };
  });

  app.get('/v1/admin/users/:id', async (req): Promise<AdminUserDto> => {
    staffOf(req);
    const { id } = parse(IdParams, req.params);
    const [u] = await db.select().from(users).where(eq(users.id, id));
    if (!u) throw Errors.notFound();
    const one = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
    return {
      ...toUserDto(u),
      counts: {
        listings: await one(db.select({ value: count() }).from(chargers).where(and(eq(chargers.hostId, id), isNull(chargers.archivedAt)))),
        bookingsAsDriver: await one(db.select({ value: count() }).from(bookings).where(eq(bookings.driverId, id))),
        bookingsAsHost: await one(db.select({ value: count() }).from(bookings).where(eq(bookings.hostId, id))),
        openCases: await one(db.select({ value: count() }).from(disputes).where(and(eq(disputes.openedBy, id), inArray(disputes.status, OPEN)))),
      },
    };
  });

  /** Suspend (signs them out everywhere and hides their listings) or reactivate an account. */
  app.post('/v1/admin/users/:id/status', async (req) => {
    const staff = adminOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(UserStatusBody, req.body);
    if (id === staff.id) throw new AppError(409, 'own_account', 'You cannot change your own account.');
    const [target] = await db.select().from(users).where(eq(users.id, id));
    if (!target || target.status === 'deleted') throw Errors.notFound();
    if (target.staffRole) throw new AppError(409, 'staff_account', 'Remove their staff permission first (scripts/grant-staff.ts).');
    const [updated] = await db.update(users).set({ status: body.status }).where(eq(users.id, id)).returning();
    if (body.status === 'suspended') await tokens.revokeAllSessions(id, 'account_unavailable');
    await audit(req, staff, body.status === 'suspended' ? 'account.suspended' : 'account.reactivated', { type: 'user', id }, { reason: body.reason });
    return toUserDto(updated!);
  });

  /**
   * Deletes an account on the user's request. Personal details, photos, documents, cars, the payout
   * account and notifications are removed; listings are archived and upcoming bookings cancelled.
   * The record of past bookings is kept (without the name) for the other party and for accounting.
   */
  app.post('/v1/admin/users/:id/delete', async (req) => {
    const staff = adminOf(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(DeleteUserBody, req.body);
    if (id === staff.id) throw new AppError(409, 'own_account', 'You cannot delete your own account.');
    const [target] = await db.select().from(users).where(and(eq(users.id, id), ne(users.status, 'deleted')));
    if (!target) throw Errors.notFound();
    const typed = normalizePakistaniMobile(body.confirmPhone);
    if (!typed.ok || typed.e164 !== target.phone) throw new AppError(400, 'confirmation_mismatch', "Type the account's phone number to confirm.");
    if (target.staffRole) throw new AppError(409, 'staff_account', 'Remove their staff permission first (scripts/grant-staff.ts).');

    const [charging] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.status, 'active'), or(eq(bookings.driverId, id), eq(bookings.hostId, id)))).limit(1);
    if (charging) throw new AppError(409, 'session_in_progress', 'A charging session is in progress. Delete the account after it ends.');
    const [owed] = await db.select({ id: payouts.id }).from(payouts).where(and(eq(payouts.hostId, id), inArray(payouts.status, ['requested', 'processing']))).limit(1);
    if (owed) throw new AppError(409, 'payout_pending', 'This host has a payout to send or reject first.');

    const notes: NewNotification[] = [];
    await db.transaction(async (tx) => {
      const live = await tx
        .update(bookings)
        .set({ status: 'cancelled', cancelReason: 'The other person closed their account', cancelledAt: new Date(), cancelledBy: sql`case when ${bookings.driverId} = ${id} then 'driver'::booking_party else 'host'::booking_party end` })
        .where(and(inArray(bookings.status, ['pending', 'approved']), or(eq(bookings.driverId, id), eq(bookings.hostId, id))))
        .returning({ id: bookings.id, driverId: bookings.driverId, hostId: bookings.hostId });
      for (const b of live) {
        notes.push({ userId: b.driverId === id ? b.hostId : b.driverId, type: 'booking', title: 'Booking cancelled', body: 'The booking was cancelled because the other person closed their account.', bookingId: b.id });
      }
      await tx.update(chargers).set({ archivedAt: new Date(), paused: true }).where(and(eq(chargers.hostId, id), isNull(chargers.archivedAt)));
      await tx.update(vehicles).set({ deletedAt: new Date(), isDefault: false }).where(and(eq(vehicles.userId, id), isNull(vehicles.deletedAt)));
      await tx.delete(payoutAccounts).where(eq(payoutAccounts.userId, id));
      await tx.delete(notifications).where(eq(notifications.userId, id));
      // Dispute photos stay with their dispute; everything else the person uploaded goes.
      await tx.delete(files).where(and(eq(files.ownerId, id), ne(files.purpose, 'dispute_photo')));
      await tx
        .update(users)
        .set({ status: 'deleted', name: 'Deleted user', email: null, city: null, avatarUrl: null, staffRole: null })
        .where(eq(users.id, id));
      if (body.supportRequestId) {
        await tx.update(supportRequests).set({ status: 'resolved' }).where(and(eq(supportRequests.id, body.supportRequestId), eq(supportRequests.userId, id)));
      }
    });
    await tokens.revokeAllSessions(id, 'account_unavailable');
    await notify(db, notes);
    await audit(req, staff, 'account.deleted', { type: 'user', id }, { cancelledBookings: notes.length });
    return { deleted: true, cancelledBookings: notes.length };
  });
}
