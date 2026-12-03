import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import {
  CreateChargerBody,
  IsoDate,
  LISTING_FIELDS,
  SearchChargersQuery,
  UpdateChargerBody,
  chargerSpecIssues,
  type ChargerReviewDto,
  type SearchChargersResponse,
} from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { bookings, chargerBlockedDates, chargers, reviews, users, vehicles, type Charger } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { hitLimit } from '../../lib/redis';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { loadActiveUser, requireHost } from '../users/access';
import { assertOwnFiles } from '../files/files.routes';
import { displayName, toColumns, toDetailDto, toHostChargerDto, toSummaryDto, type HostInfo } from './chargers.dto';
import { addDays, approximateLocation, todayInPakistan } from './location';

interface Deps {
  db: Database;
  redis: Redis;
  authenticate: preHandlerHookHandler;
}

/** A host can have this many listings that are not archived. */
export const MAX_LISTINGS_PER_HOST = 20;
/** And submit at most this many new listings a day. */
export const MAX_NEW_LISTINGS_PER_DAY = 5;
/** How far ahead a host can block dates. */
const BLOCK_AHEAD_DAYS = 365;

const IdParams = z.strictObject({ id: z.uuid() });
const DayParams = z.strictObject({ id: z.uuid(), day: IsoDate });

const hostColumns = { id: users.id, name: users.name, avatarUrl: users.avatarUrl, createdAt: users.createdAt };

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (ch) => `\\${ch}`);
const pointSql = (lat: number, lng: number) => sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;

/** Live listings: approved, not archived, and the host's account is in good standing. */
const isLive = () => and(sql`${chargers.status} = 'approved'`, isNull(chargers.archivedAt), eq(users.status, 'active'));

export async function chargerRoutes(app: FastifyInstance, { db, redis, authenticate }: Deps): Promise<void> {
  // Listings are for signed-in users only (it also makes scraping hosts' areas harder).
  app.addHook('preHandler', authenticate);

  async function blockedDatesFor(chargerIds: string[]): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>(chargerIds.map((id) => [id, []]));
    if (chargerIds.length === 0) return map;
    const rows = await db
      .select({ chargerId: chargerBlockedDates.chargerId, day: chargerBlockedDates.day })
      .from(chargerBlockedDates)
      .where(and(inArray(chargerBlockedDates.chargerId, chargerIds), gte(chargerBlockedDates.day, todayInPakistan())))
      .orderBy(asc(chargerBlockedDates.day));
    for (const r of rows) map.get(r.chargerId)?.push(r.day);
    return map;
  }

  /** The latest reviews of a charger, newest first. */
  async function reviewsFor(chargerId: string, limit = 10): Promise<ChargerReviewDto[]> {
    const rows = await db
      .select({ review: reviews, author: users.name, make: vehicles.make, model: vehicles.model })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.driverId))
      .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .where(eq(reviews.chargerId, chargerId))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      id: r.review.id,
      authorName: displayName(r.author),
      rating: r.review.rating,
      comment: r.review.comment,
      vehicle: `${r.make} ${r.model}`,
      hostReply: r.review.hostReply,
      createdAt: r.review.createdAt.toISOString(),
    }));
  }

  /** Every uploaded file a listing points at must be the host's own, uploaded for that purpose. */
  async function checkFiles(userId: string, body: { photoIds?: string[]; documents?: Record<string, string | undefined> }) {
    if (body.photoIds) await assertOwnFiles(db, userId, body.photoIds, 'charger_photo');
    if (body.documents) await assertOwnFiles(db, userId, Object.values(body.documents).filter((v): v is string => Boolean(v)), 'kyc_document');
  }

  /** The caller's own listing. Someone else's id is answered exactly like one that does not exist. */
  async function loadOwned(userId: string, id: string): Promise<{ charger: Charger; host: HostInfo }> {
    const [row] = await db
      .select({ charger: chargers, host: hostColumns })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(eq(chargers.id, id), eq(chargers.hostId, userId), isNull(chargers.archivedAt)));
    if (!row) throw Errors.notFound('No such listing.');
    return row;
  }

  const audit = (req: Parameters<typeof writeAudit>[2], userId: string, action: string, chargerId: string, metadata?: Record<string, unknown>) =>
    writeAudit(db, { actor: { type: 'user', id: userId }, action, target: { type: 'charger', id: chargerId }, metadata }, req);

  /* ---------- Drivers ---------- */

  app.get('/v1/chargers', async (req): Promise<SearchChargersResponse> => {
    requireAuth(req);
    const q = parse(SearchChargersQuery, req.query);
    const near = q.lat !== undefined && q.lng !== undefined ? pointSql(q.lat, q.lng) : null;

    const where: (SQL | undefined)[] = [isLive()];
    if (near) where.push(sql`ST_DWithin(${chargers.publicLocation}, ${near}, ${q.radiusKm * 1000})`);
    if (q.city) where.push(eq(chargers.city, q.city));
    if (q.connector) where.push(sql`${q.connector}::connector_type = ANY(${chargers.connectors})`);
    if (q.minPowerKw !== undefined) where.push(gte(chargers.powerKw, q.minPowerKw));
    if (q.maxEnergyPerKwhPaisa !== undefined) where.push(lte(chargers.energyPerKwhPaisa, q.maxEnergyPerKwhPaisa));
    if (q.solar) where.push(eq(chargers.isSolar, true));
    if (q.availableOnly) where.push(eq(chargers.paused, false));
    if (q.instantBook) where.push(eq(chargers.instantBook, true));
    if (q.q) {
      const pattern = `%${escapeLike(q.q)}%`;
      where.push(or(ilike(chargers.name, pattern), ilike(chargers.area, pattern), sql`${chargers.city}::text ilike ${pattern}`));
    }

    const rows = await db
      .select({
        charger: chargers,
        host: hostColumns,
        distanceM: near ? sql<number>`ST_Distance(${chargers.publicLocation}, ${near})` : sql<null>`null`,
      })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(...where))
      // Nearest first (uses the spatial index); otherwise newest first.
      .orderBy(near ? sql`${chargers.publicLocation} <-> ${near}` : desc(chargers.approvedAt), asc(chargers.id))
      .limit(q.limit + 1)
      .offset(q.offset);

    const page = rows.slice(0, q.limit);
    return {
      chargers: page.map((r) => toSummaryDto(r.charger, r.host, r.distanceM)),
      nextOffset: rows.length > q.limit ? q.offset + q.limit : null,
    };
  });

  app.get('/v1/chargers/:id', async (req) => {
    requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const [row] = await db
      .select({ charger: chargers, host: hostColumns })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(eq(chargers.id, id), isLive()));
    if (!row) throw Errors.notFound('This charger is not available.');
    const blocked = await blockedDatesFor([id]);
    return toDetailDto(row.charger, row.host, blocked.get(id) ?? [], await reviewsFor(id));
  });

  /* ---------- Hosts: their own listings ---------- */

  app.get('/v1/host/chargers', async (req) => {
    const { userId } = requireAuth(req);
    await loadActiveUser(db, userId);
    const rows = await db
      .select({ charger: chargers, host: hostColumns })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(eq(chargers.hostId, userId), isNull(chargers.archivedAt)))
      .orderBy(desc(chargers.createdAt));
    const blocked = await blockedDatesFor(rows.map((r) => r.charger.id));
    return { chargers: rows.map((r) => toHostChargerDto(r.charger, r.host, blocked.get(r.charger.id) ?? [])) };
  });

  app.get('/v1/host/chargers/:id', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await loadActiveUser(db, userId);
    const { charger, host } = await loadOwned(userId, id);
    const blocked = await blockedDatesFor([id]);
    return toHostChargerDto(charger, host, blocked.get(id) ?? [], await reviewsFor(id, 50));
  });

  /** Submit a new listing. It goes to review; drivers see it once a reviewer approves it. */
  app.post('/v1/host/chargers', async (req, reply) => {
    const { userId } = requireAuth(req);
    // Permission first: someone who may not list learns nothing about the listing format.
    const user = await requireHost(db, userId);
    const body = parse(CreateChargerBody, req.body);
    await checkFiles(userId, body);

    const [{ value: listings } = { value: 0 }] = await db
      .select({ value: count() })
      .from(chargers)
      .where(and(eq(chargers.hostId, userId), isNull(chargers.archivedAt)));
    if (listings >= MAX_LISTINGS_PER_HOST) {
      throw new AppError(409, 'listing_limit', `You can have up to ${MAX_LISTINGS_PER_HOST} listings. Archive one to add another.`);
    }
    const daily = await hitLimit(redis, `rl:charger-create:${userId}`, MAX_NEW_LISTINGS_PER_DAY, 86_400);
    if (!daily.allowed) throw Errors.tooManyRequests(daily.retryAfterSeconds, 'You have submitted a lot of listings today. Please try again tomorrow.');

    const [created] = await db
      .insert(chargers)
      .values({
        ...(toColumns(body) as Omit<typeof chargers.$inferInsert, 'hostId' | 'publicLocation'>),
        hostId: userId,
        publicLocation: approximateLocation(body.location),
        status: 'submitted',
        submittedAt: new Date(),
      })
      .returning();
    if (!created) throw new Error('insert returned no row');
    await audit(req, userId, 'charger.created', created.id, { city: created.city });
    return reply.status(201).send(toHostChargerDto(created, user, []));
  });

  /**
   * Edit a listing. Prices, schedule, description and the like can change at any time.
   * What and where the charger is (LISTING_FIELDS) is locked once approved, so a reviewed
   * listing cannot quietly become a different one.
   */
  app.patch('/v1/host/chargers/:id', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await requireHost(db, userId);
    const { charger, host } = await loadOwned(userId, id);
    const body = parse(UpdateChargerBody, req.body);
    await checkFiles(userId, body);

    if (charger.status === 'rejected' || charger.status === 'suspended') {
      throw new AppError(409, 'listing_locked', 'This listing cannot be edited. Contact support if you think this is a mistake.');
    }
    const lockedFields = Object.keys(body).filter((k) => (LISTING_FIELDS as readonly string[]).includes(k));
    if (charger.status === 'approved' && lockedFields.length > 0) {
      throw new AppError(409, 'listing_locked', 'The location and hardware of a live listing cannot be changed. Contact support to update them.', {
        fields: lockedFields,
      });
    }
    const issues = chargerSpecIssues({ ...charger, ...body });
    if (issues.length > 0) throw new AppError(400, 'validation_failed', 'Some fields are missing or invalid.', { fields: issues });

    const set = toColumns(body);
    if (body.location) set.publicLocation = approximateLocation(body.location);
    // Only if nobody (such as a reviewer) changed the listing's status in the meantime.
    const [updated] = await db
      .update(chargers)
      .set(set)
      .where(and(eq(chargers.id, id), eq(chargers.hostId, userId), eq(chargers.status, charger.status), isNull(chargers.archivedAt)))
      .returning();
    if (!updated) throw new AppError(409, 'listing_changed', 'This listing was just updated. Reload it and try again.');
    await audit(req, userId, 'charger.updated', id, { fields: Object.keys(body) });
    const blocked = await blockedDatesFor([id]);
    return toHostChargerDto(updated, host, blocked.get(id) ?? []);
  });

  /** Send a listing back for review after making the changes a reviewer asked for. */
  app.post('/v1/host/chargers/:id/submit', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await requireHost(db, userId);
    const { host } = await loadOwned(userId, id);
    const [updated] = await db
      .update(chargers)
      .set({ status: 'submitted', submittedAt: new Date() })
      .where(and(eq(chargers.id, id), eq(chargers.hostId, userId), eq(chargers.status, 'changes_requested'), isNull(chargers.archivedAt)))
      .returning();
    if (!updated) throw new AppError(409, 'invalid_state', 'Only a listing with requested changes can be resubmitted.');
    await audit(req, userId, 'charger.resubmitted', id);
    const blocked = await blockedDatesFor([id]);
    return toHostChargerDto(updated, host, blocked.get(id) ?? []);
  });

  /** Remove a listing. It disappears for drivers and the host; the record is kept. */
  app.delete('/v1/host/chargers/:id', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await loadActiveUser(db, userId);
    const [archived] = await db
      .update(chargers)
      .set({ archivedAt: new Date(), paused: true })
      .where(and(eq(chargers.id, id), eq(chargers.hostId, userId), isNull(chargers.archivedAt)))
      .returning({ id: chargers.id });
    if (!archived) throw Errors.notFound('No such listing.');
    await audit(req, userId, 'charger.archived', id);
    return reply.status(204).send();
  });

  /* ---------- Hosts: closed dates ---------- */

  async function blockedDatesResponse(id: string) {
    const blocked = await blockedDatesFor([id]);
    return { blockedDates: blocked.get(id) ?? [] };
  }

  function checkBlockableDay(day: string) {
    const today = todayInPakistan();
    if (day < today || day > addDays(today, BLOCK_AHEAD_DAYS)) {
      throw new AppError(400, 'validation_failed', 'Choose a date from today up to a year ahead.', { fields: [{ path: 'day', message: 'Out of range' }] });
    }
  }

  app.put('/v1/host/chargers/:id/blocked-dates/:day', async (req) => {
    const { userId } = requireAuth(req);
    const { id, day } = parse(DayParams, req.params);
    checkBlockableDay(day);
    await loadActiveUser(db, userId);
    await loadOwned(userId, id);
    await db.insert(chargerBlockedDates).values({ chargerId: id, day }).onConflictDoNothing();
    return blockedDatesResponse(id);
  });

  app.delete('/v1/host/chargers/:id/blocked-dates/:day', async (req) => {
    const { userId } = requireAuth(req);
    const { id, day } = parse(DayParams, req.params);
    await loadActiveUser(db, userId);
    await loadOwned(userId, id);
    await db.delete(chargerBlockedDates).where(and(eq(chargerBlockedDates.chargerId, id), eq(chargerBlockedDates.day, day)));
    return blockedDatesResponse(id);
  });
}
