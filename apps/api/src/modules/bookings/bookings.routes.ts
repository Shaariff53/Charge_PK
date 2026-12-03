import { and, asc, count, desc, eq, gt, gte, inArray, isNull, lt, ne, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import {
  AvailabilityQuery,
  BookingListQuery,
  COMMISSION_BPS,
  CancelBookingBody,
  CreateBookingBody,
  LATE_CANCEL_HOURS,
  MAX_BOOKING_DAYS_AHEAD,
  MessageBody,
  MeterBody,
  QuoteBody,
  RejectBookingBody,
  ReviewBody,
  ReviewReplyBody,
  START_EARLY_MINUTES,
  connectorFits,
  type AvailabilityDto,
  type BookingDto,
  type MessageDto,
  type QuoteDto,
} from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { bookingMessages, bookings, chargerBlockedDates, chargers, reviews, users, vehicles, type Booking, type Charger } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { displayName } from '../chargers/chargers.dto';
import { addDays, todayInPakistan } from '../chargers/location';
import { notify, type NewNotification } from '../notifications/notifications';
import { loadActiveUser } from '../users/access';
import { toBookingDto, durationMinutes, ratesOf, type BookingRow } from './bookings.dto';
import { breakdown, estimateKwh, hhmmToMinutes, overstayFee, pakistanDayStart, pakistanParts, refundFor } from './pricing';

const IdParams = z.strictObject({ id: z.uuid() });
const LIVE: Booking['status'][] = ['pending', 'approved', 'active'];
/** A meter reading more than this far above what the car can take is a typo. */
const METER_SLACK_KWH = 5;

const driverUser = alias(users, 'driver_user');
const hostUser = alias(users, 'host_user');

const fmtTime = (d: Date) => {
  const p = pakistanParts(d);
  const h = Math.floor(p.minutes / 60);
  const m = p.minutes % 60;
  return `${p.date} ${String(((h + 11) % 12) + 1)}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

const isExclusionViolation = (err: unknown) => {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === '23P01' || e?.cause?.code === '23P01';
};

export async function bookingRoutes(app: FastifyInstance, { db, authenticate }: { db: Database; authenticate: preHandlerHookHandler }): Promise<void> {
  app.addHook('preHandler', authenticate);

  /** Bookings nobody acted on in time: requests the host never answered, and no-shows. */
  async function settleStale() {
    const now = new Date();
    await db.update(bookings).set({ status: 'expired' }).where(and(eq(bookings.status, 'pending'), lt(bookings.startAt, now)));
    await db.update(bookings).set({ status: 'no_show' }).where(and(eq(bookings.status, 'approved'), lt(bookings.endAt, now)));
  }

  function selectRows(where: SQL | undefined) {
    return db
      .select({
        booking: bookings,
        charger: {
          id: chargers.id,
          name: chargers.name,
          city: chargers.city,
          area: chargers.area,
          street: chargers.street,
          houseNo: chargers.houseNo,
          connectors: chargers.connectors,
          powerKw: chargers.powerKw,
          publicLocation: chargers.publicLocation,
          location: chargers.location,
          accessInstructions: chargers.accessInstructions,
        },
        driver: { id: driverUser.id, name: driverUser.name, avatarUrl: driverUser.avatarUrl },
        host: { id: hostUser.id, name: hostUser.name, avatarUrl: hostUser.avatarUrl },
        vehicle: { id: vehicles.id, make: vehicles.make, model: vehicles.model, plateNumber: vehicles.plateNumber, batteryKwh: vehicles.batteryKwh, connector: vehicles.connector },
        review: { rating: reviews.rating, comment: reviews.comment, hostReply: reviews.hostReply },
      })
      .from(bookings)
      .innerJoin(chargers, eq(chargers.id, bookings.chargerId))
      .innerJoin(driverUser, eq(driverUser.id, bookings.driverId))
      .innerJoin(hostUser, eq(hostUser.id, bookings.hostId))
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .leftJoin(reviews, eq(reviews.bookingId, bookings.id))
      .where(where);
  }

  const toRow = (r: Awaited<ReturnType<typeof selectRows>>[number]): BookingRow => ({ ...r, review: r.review?.rating == null ? null : (r.review as BookingRow['review']) });

  async function unreadCounts(viewerId: string, bookingIds: string[]): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (bookingIds.length === 0) return map;
    const rows = await db
      .select({ bookingId: bookingMessages.bookingId, value: count() })
      .from(bookingMessages)
      .where(and(inArray(bookingMessages.bookingId, bookingIds), ne(bookingMessages.senderId, viewerId), isNull(bookingMessages.readAt)))
      .groupBy(bookingMessages.bookingId);
    for (const r of rows) map.set(r.bookingId, r.value);
    return map;
  }

  /** A booking the caller is the driver or host of. Anyone else's answers 404. */
  async function loadForParty(userId: string, id: string): Promise<BookingRow> {
    const [row] = await selectRows(and(eq(bookings.id, id), or(eq(bookings.driverId, userId), eq(bookings.hostId, userId))));
    if (!row) throw Errors.notFound('No such booking.');
    return toRow(row);
  }

  async function dto(userId: string, id: string): Promise<BookingDto> {
    const row = await loadForParty(userId, id);
    const unread = await unreadCounts(userId, [id]);
    return toBookingDto(row, userId, unread.get(id) ?? 0);
  }

  const audit = (req: FastifyRequest, userId: string, action: string, bookingId: string, metadata?: Record<string, unknown>) =>
    writeAudit(db, { actor: { type: 'user', id: userId }, action, target: { type: 'booking', id: bookingId }, metadata }, req);

  /** Applies a status change only if the booking is still in one of `from`; otherwise explains. */
  async function transition(id: string, where: SQL | undefined, from: Booking['status'][], set: Partial<typeof bookings.$inferInsert>): Promise<Booking> {
    const [updated] = await db
      .update(bookings)
      .set(set)
      .where(and(eq(bookings.id, id), inArray(bookings.status, from), where))
      .returning();
    if (!updated) {
      const [current] = await db.select({ status: bookings.status }).from(bookings).where(and(eq(bookings.id, id), where));
      if (!current) throw Errors.notFound('No such booking.');
      throw new AppError(409, 'invalid_state', `This booking is ${current.status.replace('_', ' ')}, so that is not possible now.`);
    }
    return updated;
  }

  /* ---------- Availability and quotes ---------- */

  async function liveCharger(id: string): Promise<Charger> {
    const [row] = await db
      .select({ charger: chargers })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(eq(chargers.id, id), sql`${chargers.status} = 'approved'`, isNull(chargers.archivedAt), eq(users.status, 'active')));
    if (!row) throw Errors.notFound('This charger is not available.');
    return row.charger;
  }

  /** Checks a requested slot against the charger's rules. Returns the booking's times. */
  async function checkSlot(charger: Charger, driverId: string, body: { vehicleId: string; startAt: string; durationMinutes: number }) {
    const fail = (code: string, message: string) => new AppError(409, code, message);
    if (charger.hostId === driverId) throw fail('own_charger', 'You cannot book your own charger.');
    if (charger.paused) throw fail('charger_paused', 'The host has paused bookings for this charger.');

    const [vehicle] = await db.select().from(vehicles).where(and(eq(vehicles.id, body.vehicleId), eq(vehicles.userId, driverId), isNull(vehicles.deletedAt)));
    if (!vehicle) throw Errors.notFound('No such vehicle.');
    if (!connectorFits(vehicle.connector, charger.connectors)) throw fail('connector_mismatch', 'Your car cannot plug into this charger.');

    const startAt = new Date(body.startAt);
    const endAt = new Date(startAt.getTime() + body.durationMinutes * 60_000);
    const now = Date.now();
    if (startAt.getTime() < now - 5 * 60_000) throw fail('in_the_past', 'Choose a start time in the future.');
    if (startAt.getTime() > now + MAX_BOOKING_DAYS_AHEAD * 86_400_000) throw fail('too_far_ahead', `You can book up to ${MAX_BOOKING_DAYS_AHEAD} days ahead.`);
    if (startAt.getUTCMinutes() % 30 !== 0 || startAt.getUTCSeconds() !== 0) throw fail('bad_start', 'Bookings start on the hour or half hour.');
    if (body.durationMinutes < charger.minBookingMinutes) throw fail('too_short', `This host's minimum booking is ${charger.minBookingMinutes / 60} hours.`);

    // Opening hours, in Pakistan time, on one day.
    const start = pakistanParts(startAt);
    const end = pakistanParts(new Date(endAt.getTime() - 1));
    const hours = charger.schedule[start.weekday];
    const closesAt = hhmmToMinutes(hours.end) + (hours.end.endsWith('59') ? 1 : 0);
    if (!hours.enabled || end.date !== start.date || start.minutes < hhmmToMinutes(hours.start) || end.minutes + 1 > closesAt) {
      throw fail('outside_hours', `This charger is open ${hours.enabled ? `${hours.start} to ${hours.end}` : 'closed'} on ${start.weekday[0]!.toUpperCase()}${start.weekday.slice(1)}s.`);
    }
    const [blocked] = await db.select().from(chargerBlockedDates).where(and(eq(chargerBlockedDates.chargerId, charger.id), eq(chargerBlockedDates.day, start.date)));
    if (blocked) throw fail('date_closed', 'The host has closed this charger on that day.');
    return { vehicle, startAt, endAt };
  }

  async function slotTaken(chargerId: string, startAt: Date, blockEndAt: Date): Promise<boolean> {
    const [clash] = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.chargerId, chargerId), inArray(bookings.status, LIVE), lt(bookings.startAt, blockEndAt), gt(bookings.blockEndAt, startAt)))
      .limit(1);
    return Boolean(clash);
  }

  /** Open hours, closed dates and taken times (no booking details), for the date picker. */
  app.get('/v1/chargers/:id/availability', async (req): Promise<AvailabilityDto> => {
    requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const q = parse(AvailabilityQuery, req.query);
    const charger = await liveCharger(id);
    await settleStale();
    const from = pakistanDayStart(q.from);
    const to = pakistanDayStart(addDays(q.from, q.days));
    const busy = await db
      .select({ startAt: bookings.startAt, endAt: bookings.blockEndAt })
      .from(bookings)
      .where(and(eq(bookings.chargerId, id), inArray(bookings.status, LIVE), lt(bookings.startAt, to), gt(bookings.blockEndAt, from)))
      .orderBy(asc(bookings.startAt));
    const blocked = await db
      .select({ day: chargerBlockedDates.day })
      .from(chargerBlockedDates)
      .where(and(eq(chargerBlockedDates.chargerId, id), gte(chargerBlockedDates.day, todayInPakistan())));
    return {
      timeZone: 'Asia/Karachi',
      schedule: charger.schedule,
      blockedDates: blocked.map((b) => b.day),
      busy: busy.map((b) => ({ startAt: b.startAt.toISOString(), endAt: b.endAt.toISOString() })),
      minBookingMinutes: charger.minBookingMinutes,
      bufferMinutes: charger.bufferMinutes,
    };
  });

  /** The price of a booking before making it. Also checks the slot is still free. */
  app.post('/v1/bookings/quote', async (req): Promise<QuoteDto> => {
    const { userId } = requireAuth(req);
    const body = parse(QuoteBody, req.body);
    const charger = await liveCharger(body.chargerId);
    const { vehicle, startAt, endAt } = await checkSlot(charger, userId, body);
    await settleStale();
    if (await slotTaken(charger.id, startAt, new Date(endAt.getTime() + charger.bufferMinutes * 60_000))) {
      throw new AppError(409, 'slot_taken', 'Someone has already booked that time. Choose another.');
    }
    const rates = { energyPerKwhPaisa: charger.energyPerKwhPaisa, parkingPerHourPaisa: charger.parkingPerHourPaisa, overstayPerHourPaisa: charger.overstayPerHourPaisa };
    return {
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      durationMinutes: body.durationMinutes,
      rates,
      estimate: breakdown({ ...rates, commissionBps: COMMISSION_BPS }, body.durationMinutes, estimateKwh(body.durationMinutes, charger.powerKw, vehicle.batteryKwh)),
      instantBook: charger.instantBook,
    };
  });

  /* ---------- Booking ---------- */

  app.post('/v1/bookings', async (req, reply) => {
    const { userId } = requireAuth(req);
    const body = parse(CreateBookingBody, req.body);
    const driver = await loadActiveUser(db, userId);
    const charger = await liveCharger(body.chargerId);
    const { vehicle, startAt, endAt } = await checkSlot(charger, userId, body);
    await settleStale();

    const kwh = estimateKwh(body.durationMinutes, charger.powerKw, vehicle.batteryKwh);
    const rates = { energyPerKwhPaisa: charger.energyPerKwhPaisa, parkingPerHourPaisa: charger.parkingPerHourPaisa, overstayPerHourPaisa: charger.overstayPerHourPaisa, commissionBps: COMMISSION_BPS };
    const status = charger.instantBook ? 'approved' : 'pending';
    let created: Booking;
    try {
      const [row] = await db
        .insert(bookings)
        .values({
          chargerId: charger.id,
          driverId: userId,
          hostId: charger.hostId,
          vehicleId: vehicle.id,
          status,
          startAt,
          endAt,
          blockEndAt: new Date(endAt.getTime() + charger.bufferMinutes * 60_000),
          ...rates,
          estimatedKwh: kwh,
          estimateTotalPaisa: breakdown(rates, body.durationMinutes, kwh).totalPaisa,
          paymentMethod: body.paymentMethod,
          decidedAt: status === 'approved' ? new Date() : null,
        })
        .returning();
      created = row!;
    } catch (err) {
      // The database refuses overlapping bookings, even ones made at the same instant.
      if (isExclusionViolation(err)) throw new AppError(409, 'slot_taken', 'Someone has just booked that time, or you already have a booking then. Choose another time.');
      throw err;
    }

    const when = fmtTime(startAt);
    await notify(db, [
      status === 'approved'
        ? { userId: charger.hostId, type: 'booking', title: 'New booking', body: `${displayName(driver.name)} booked ${charger.name} for ${when}.`, bookingId: created.id }
        : { userId: charger.hostId, type: 'booking', title: 'New booking request', body: `${displayName(driver.name)} wants to charge at ${charger.name} on ${when}. Accept or decline it before then.`, bookingId: created.id },
    ]);
    await audit(req, userId, 'booking.created', created.id, { status, chargerId: charger.id });
    return reply.status(201).send(await dto(userId, created.id));
  });

  app.get('/v1/bookings', async (req): Promise<{ bookings: BookingDto[] }> => {
    const { userId } = requireAuth(req);
    const { role } = parse(BookingListQuery, req.query);
    await settleStale();
    const rows = (await selectRows(role === 'host' ? eq(bookings.hostId, userId) : eq(bookings.driverId, userId)).orderBy(desc(bookings.startAt)).limit(200)).map(toRow);
    const unread = await unreadCounts(userId, rows.map((r) => r.booking.id));
    return { bookings: rows.map((r) => toBookingDto(r, userId, unread.get(r.booking.id) ?? 0)) };
  });

  app.get('/v1/bookings/:id', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await settleStale();
    return dto(userId, id);
  });

  /** The driver's charging session in progress, if any. */
  app.get('/v1/sessions/active', async (req): Promise<{ booking: BookingDto | null }> => {
    const { userId } = requireAuth(req);
    const [row] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.driverId, userId), eq(bookings.status, 'active'))).limit(1);
    return { booking: row ? await dto(userId, row.id) : null };
  });

  /* ---------- Host decisions ---------- */

  app.post('/v1/bookings/:id/approve', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await settleStale();
    const b = await transition(id, eq(bookings.hostId, userId), ['pending'], { status: 'approved', decidedAt: new Date() });
    await notify(db, { userId: b.driverId, type: 'booking', title: 'Booking accepted', body: `Your booking on ${fmtTime(b.startAt)} is confirmed. The address and access details are now in the booking.`, bookingId: id });
    await audit(req, userId, 'booking.approved', id);
    return dto(userId, id);
  });

  app.post('/v1/bookings/:id/reject', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { reason } = parse(RejectBookingBody, req.body ?? {});
    const b = await transition(id, eq(bookings.hostId, userId), ['pending'], { status: 'rejected', decidedAt: new Date(), rejectReason: reason ?? null });
    await notify(db, { userId: b.driverId, type: 'booking', title: 'Booking declined', body: `The host could not take your booking on ${fmtTime(b.startAt)}.${reason ? ` "${reason}"` : ''}`, bookingId: id });
    await audit(req, userId, 'booking.rejected', id);
    return dto(userId, id);
  });

  /** Either side can cancel before the session starts. Driver cancellations close to the start refund half. */
  app.post('/v1/bookings/:id/cancel', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { reason } = parse(CancelBookingBody, req.body);
    const current = (await loadForParty(userId, id)).booking;
    const by = current.hostId === userId ? 'host' : 'driver';
    const from: Booking['status'][] = by === 'host' ? ['approved'] : ['pending', 'approved'];
    const refund = current.status === 'pending' ? { refundPaisa: current.estimateTotalPaisa, percent: 100 } : refundFor(by, current.estimateTotalPaisa, current.startAt, new Date(), LATE_CANCEL_HOURS);
    const b = await transition(id, by === 'host' ? eq(bookings.hostId, userId) : eq(bookings.driverId, userId), from, {
      status: 'cancelled',
      cancelledBy: by,
      cancelReason: reason,
      refundPaisa: refund.refundPaisa,
    });
    const other = by === 'host' ? b.driverId : b.hostId;
    await notify(db, { userId: other, type: 'booking', title: 'Booking cancelled', body: `The ${by} cancelled the booking on ${fmtTime(b.startAt)}: "${reason}"`, bookingId: id });
    await audit(req, userId, 'booking.cancelled', id, { by, refundPercent: refund.percent });
    return { booking: await dto(userId, id), refundPercent: refund.percent };
  });

  /* ---------- Charging session: meter readings ---------- */

  /** Start charging: the charger's energy meter reading now. The driver or the host can enter it. */
  app.post('/v1/bookings/:id/start', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { meterKwh } = parse(MeterBody, req.body);
    await settleStale();
    const current = (await loadForParty(userId, id)).booking;
    const now = Date.now();
    if (current.status === 'approved' && now < current.startAt.getTime() - START_EARLY_MINUTES * 60_000) {
      throw new AppError(409, 'too_early', `You can start up to ${START_EARLY_MINUTES} minutes before the booking.`);
    }
    const b = await transition(id, or(eq(bookings.driverId, userId), eq(bookings.hostId, userId)), ['approved'], {
      status: 'active',
      startMeterKwh: meterKwh,
      startedAt: new Date(now),
      startedBy: userId,
    });
    const other = userId === b.hostId ? b.driverId : b.hostId;
    await notify(db, { userId: other, type: 'session', title: 'Charging started', body: `Meter at start: ${meterKwh} kWh.`, bookingId: id });
    await audit(req, userId, 'session.started', id);
    return dto(userId, id);
  });

  /** Finish: the meter reading now. The bill is worked out from the two readings and the time. */
  app.post('/v1/bookings/:id/finish', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { meterKwh } = parse(MeterBody, req.body);
    const row = await loadForParty(userId, id);
    const current = row.booking;
    if (current.status !== 'active' || current.startMeterKwh === null) throw new AppError(409, 'invalid_state', 'This booking has no charging session in progress.');
    const energy = Math.round((meterKwh - current.startMeterKwh) * 1000) / 1000;
    if (energy < 0) throw new AppError(400, 'meter_below_start', `The reading must be at least the start reading (${current.startMeterKwh} kWh).`);
    if (energy > row.vehicle.batteryKwh + METER_SLACK_KWH) {
      throw new AppError(400, 'meter_too_high', `That is ${energy} kWh, more than this ${row.vehicle.batteryKwh} kWh battery can take. Check the reading.`);
    }
    const now = new Date();
    const minutesLate = Math.max(0, (now.getTime() - current.endAt.getTime()) / 60_000);
    const bill = breakdown(ratesOf(current), durationMinutes(current), energy, minutesLate);
    const b = await transition(id, or(eq(bookings.driverId, userId), eq(bookings.hostId, userId)), ['active'], {
      status: 'completed',
      endMeterKwh: meterKwh,
      endedAt: now,
      endedBy: userId,
      energyKwh: bill.energyKwh,
      bayPaisa: bill.bayPaisa,
      energyPaisa: bill.energyPaisa,
      overstayPaisa: overstayFee(minutesLate, current.overstayPerHourPaisa),
      totalPaisa: bill.totalPaisa,
      commissionPaisa: bill.commissionPaisa,
      hostPaisa: bill.hostPaisa,
    });
    const rs = (p: number) => `Rs ${(p / 100).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
    await notify(db, [
      { userId: b.driverId, type: 'session', title: 'Charging finished', body: `${bill.energyKwh} kWh delivered. Total ${rs(bill.totalPaisa)}. Rate your session.`, bookingId: id },
      { userId: b.hostId, type: 'payment', title: 'Session completed', body: `${bill.energyKwh} kWh at ${row.charger.name}. You earn ${rs(bill.hostPaisa)}.`, bookingId: id },
    ]);
    await audit(req, userId, 'session.finished', id, { energyKwh: bill.energyKwh, totalPaisa: bill.totalPaisa });
    return dto(userId, id);
  });

  /* ---------- Reviews ---------- */

  app.post('/v1/bookings/:id/review', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(ReviewBody, req.body);
    const row = await loadForParty(userId, id);
    if (row.booking.driverId !== userId) throw Errors.forbidden('Only the driver can review a booking.');
    if (row.booking.status !== 'completed') throw new AppError(409, 'invalid_state', 'You can review a booking once charging has finished.');
    if (row.review) throw new AppError(409, 'already_reviewed', 'You have already reviewed this booking.');
    await db.transaction(async (tx) => {
      await tx.insert(reviews).values({ bookingId: id, chargerId: row.booking.chargerId, driverId: userId, rating: body.rating, comment: body.comment });
      await tx
        .update(chargers)
        .set({ ratingSum: sql`${chargers.ratingSum} + ${body.rating}`, ratingCount: sql`${chargers.ratingCount} + 1` })
        .where(eq(chargers.id, row.booking.chargerId));
      await notify(tx, { userId: row.booking.hostId, type: 'booking', title: `New ${body.rating}-star review`, body: body.comment ? `"${body.comment.slice(0, 200)}"` : `${displayName(row.driver.name)} rated ${row.charger.name}.`, bookingId: id, chargerId: row.booking.chargerId });
    });
    return dto(userId, id);
  });

  /** The host answers a review of one of their chargers (once). */
  app.post('/v1/reviews/:id/reply', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { reply } = parse(ReviewReplyBody, req.body);
    const [own] = await db
      .select({ bookingId: reviews.bookingId, hostReply: reviews.hostReply })
      .from(reviews)
      .innerJoin(chargers, eq(chargers.id, reviews.chargerId))
      .where(and(eq(reviews.id, id), eq(chargers.hostId, userId)));
    if (!own) throw Errors.notFound('No such review.');
    const [updated] = await db
      .update(reviews)
      .set({ hostReply: reply, repliedAt: new Date() })
      .where(and(eq(reviews.id, id), isNull(reviews.hostReply)))
      .returning({ id: reviews.id });
    if (!updated) throw new AppError(409, 'already_replied', 'You have already replied to this review.');
    return dto(userId, own.bookingId);
  });

  /* ---------- Messages ---------- */

  const toMessage = (m: typeof bookingMessages.$inferSelect, b: Booking, names: Map<string, string>): MessageDto => ({
    id: m.id,
    bookingId: m.bookingId,
    senderId: m.senderId,
    senderRole: m.senderId === b.hostId ? 'host' : 'driver',
    senderName: names.get(m.senderId) ?? '',
    text: m.body,
    createdAt: m.createdAt.toISOString(),
    readAt: m.readAt?.toISOString() ?? null,
  });

  app.get('/v1/bookings/:id/messages', async (req): Promise<{ messages: MessageDto[] }> => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const row = await loadForParty(userId, id);
    const rows = await db.select().from(bookingMessages).where(eq(bookingMessages.bookingId, id)).orderBy(asc(bookingMessages.createdAt)).limit(500);
    const names = new Map([
      [row.driver.id, displayName(row.driver.name)],
      [row.host.id, displayName(row.host.name)],
    ]);
    return { messages: rows.map((m) => toMessage(m, row.booking, names)) };
  });

  app.post('/v1/bookings/:id/messages', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const { text } = parse(MessageBody, req.body);
    const row = await loadForParty(userId, id);
    // Chat is for arranging the session: it closes once the booking is over.
    if (!LIVE.includes(row.booking.status)) throw new AppError(409, 'chat_closed', 'This booking has ended, so its chat is closed.');
    const [m] = await db.insert(bookingMessages).values({ bookingId: id, senderId: userId, body: text }).returning();
    const recipient = userId === row.booking.hostId ? row.booking.driverId : row.booking.hostId;
    const sender = userId === row.booking.hostId ? row.host : row.driver;
    const note: NewNotification = { userId: recipient, type: 'booking', title: `Message from ${displayName(sender.name)}`, body: text.slice(0, 200), bookingId: id };
    await notify(db, note);
    const names = new Map([[userId, displayName(sender.name)]]);
    return reply.status(201).send(toMessage(m!, row.booking, names));
  });

  app.post('/v1/bookings/:id/messages/read', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await loadForParty(userId, id);
    await db
      .update(bookingMessages)
      .set({ readAt: new Date() })
      .where(and(eq(bookingMessages.bookingId, id), ne(bookingMessages.senderId, userId), isNull(bookingMessages.readAt)));
    return reply.status(204).send();
  });
}
