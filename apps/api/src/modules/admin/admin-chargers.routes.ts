import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { ChargerStatus, ReviewChargerBody, SuspendChargerBody, type ChargerStatus as Status } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { chargerBlockedDates, chargers, users, type Charger } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { toHostChargerDto, type HostInfo } from '../chargers/chargers.dto';
import { todayInPakistan } from '../chargers/location';
import { notify } from '../notifications/notifications';
import { requireStaff } from '../users/access';

interface Deps {
  db: Database;
  authenticate: preHandlerHookHandler;
}

const IdParams = z.strictObject({ id: z.uuid() });
const QueueQuery = z.strictObject({
  status: ChargerStatus.default('submitted'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

/** What the host is told after each decision. */
const HOST_MESSAGES: Partial<Record<Status, [string, (name: string) => string]>> = {
  approved: ['Your listing is live', (n) => `${n} is approved. Drivers can now find and book it.`],
  changes_requested: ['Changes needed', (n) => `Our team asked for a few changes to ${n}. Open the listing to see them.`],
  rejected: ['Listing not approved', (n) => `We could not approve ${n}. Open the listing for the reason.`],
  suspended: ['Listing paused by Charge.pk', (n) => `${n} is hidden from drivers while we look into a report. We will contact you.`],
};

const hostColumns = { id: users.id, name: users.name, avatarUrl: users.avatarUrl, createdAt: users.createdAt, phone: users.phone };

/**
 * Listing review for Charge.pk staff (users.staff_role). Reviewers see the full listing,
 * including the exact address and the host's phone number, to verify it.
 */
export async function adminChargerRoutes(app: FastifyInstance, { db, authenticate }: Deps): Promise<void> {
  app.addHook('preHandler', authenticate);
  // Staff only, checked before any route reads its input: everyone else gets a plain 404,
  // whatever they send, so the admin API does not reveal itself.
  const staffByRequest = new WeakMap<FastifyRequest, Awaited<ReturnType<typeof requireStaff>>>();
  app.addHook('preHandler', async (req) => {
    staffByRequest.set(req, await requireStaff(db, requireAuth(req).userId));
  });

  async function staffFrom(req: FastifyRequest) {
    const staff = staffByRequest.get(req);
    if (!staff) throw Errors.notFound();
    return staff;
  }

  async function withBlocked(rows: { charger: Charger; host: HostInfo & { phone: string } }[]) {
    const ids = rows.map((r) => r.charger.id);
    const blocked = new Map<string, string[]>(ids.map((id) => [id, []]));
    if (ids.length > 0) {
      const days = await db
        .select()
        .from(chargerBlockedDates)
        .where(and(inArray(chargerBlockedDates.chargerId, ids), gte(chargerBlockedDates.day, todayInPakistan())))
        .orderBy(asc(chargerBlockedDates.day));
      for (const d of days) blocked.get(d.chargerId)?.push(d.day);
    }
    return rows.map((r) => ({
      ...toHostChargerDto(r.charger, r.host, blocked.get(r.charger.id) ?? []),
      hostContact: { name: r.host.name, phone: r.host.phone },
    }));
  }

  /** Moves a listing from one of `from` to a new status, or explains why it cannot. */
  async function transition(req: FastifyRequest, id: string, from: Status[], set: Partial<typeof chargers.$inferInsert>, action: string, metadata: Record<string, unknown>) {
    const staff = await staffFrom(req);
    const [current] = await db.select({ hostId: chargers.hostId, status: chargers.status, name: chargers.name }).from(chargers).where(and(eq(chargers.id, id), isNull(chargers.archivedAt)));
    if (!current) throw Errors.notFound('No such listing.');
    if (current.hostId === staff.id) throw new AppError(403, 'conflict_of_interest', 'You cannot review your own listing.');
    const [updated] = await db
      .update(chargers)
      .set({ ...set, reviewedBy: staff.id, reviewedAt: new Date() })
      .where(and(eq(chargers.id, id), inArray(chargers.status, from), isNull(chargers.archivedAt)))
      .returning({ id: chargers.id, status: chargers.status });
    if (!updated) throw new AppError(409, 'invalid_state', `This listing is ${current.status.replace('_', ' ')}, so that action does not apply.`);
    await writeAudit(db, { actor: { type: 'admin', id: staff.id }, action, target: { type: 'charger', id }, metadata: { from: current.status, to: updated.status, ...metadata } }, req);
    const message = HOST_MESSAGES[updated.status];
    if (message) await notify(db, { userId: current.hostId, type: 'system', title: message[0], body: message[1](current.name), chargerId: id });
    const [row] = await db.select({ charger: chargers, host: hostColumns }).from(chargers).innerJoin(users, eq(users.id, chargers.hostId)).where(eq(chargers.id, id));
    return (await withBlocked([row!]))[0];
  }

  app.get('/v1/admin/chargers', async (req) => {
    await staffFrom(req);
    const q = parse(QueueQuery, req.query);
    const rows = await db
      .select({ charger: chargers, host: hostColumns })
      .from(chargers)
      .innerJoin(users, eq(users.id, chargers.hostId))
      .where(and(eq(chargers.status, q.status), isNull(chargers.archivedAt)))
      // Oldest first: the review queue is first come, first served.
      .orderBy(asc(chargers.submittedAt), asc(chargers.id))
      .limit(q.limit + 1)
      .offset(q.offset);
    return { chargers: await withBlocked(rows.slice(0, q.limit)), nextOffset: rows.length > q.limit ? q.offset + q.limit : null };
  });

  app.get('/v1/admin/chargers/:id', async (req) => {
    await staffFrom(req);
    const { id } = parse(IdParams, req.params);
    const rows = await db.select({ charger: chargers, host: hostColumns }).from(chargers).innerJoin(users, eq(users.id, chargers.hostId)).where(eq(chargers.id, id));
    if (rows.length === 0) throw Errors.notFound('No such listing.');
    return (await withBlocked(rows))[0];
  });

  app.post('/v1/admin/chargers/:id/review', async (req) => {
    const { id } = parse(IdParams, req.params);
    const body = parse(ReviewChargerBody, req.body);
    if (body.decision === 'approve') {
      return transition(req, id, ['submitted'], { status: 'approved', approvedAt: new Date(), reviewNotes: null, reviewMessage: body.message ?? null }, 'charger.approved', {});
    }
    if (body.decision === 'request_changes') {
      return transition(
        req,
        id,
        ['submitted'],
        { status: 'changes_requested', reviewNotes: body.notes ?? null, reviewMessage: body.message },
        'charger.changes_requested',
        { fields: Object.keys(body.notes ?? {}) }
      );
    }
    return transition(req, id, ['submitted'], { status: 'rejected', reviewNotes: null, reviewMessage: body.message }, 'charger.rejected', {});
  });

  /** Take a live listing down (safety report, fraud). Drivers stop seeing it at once. */
  app.post('/v1/admin/chargers/:id/suspend', async (req) => {
    const { id } = parse(IdParams, req.params);
    const body = parse(SuspendChargerBody, req.body);
    return transition(req, id, ['approved'], { status: 'suspended', reviewMessage: body.reason }, 'charger.suspended', {});
  });

  app.post('/v1/admin/chargers/:id/reinstate', async (req) => {
    const { id } = parse(IdParams, req.params);
    return transition(req, id, ['suspended'], { status: 'approved', reviewMessage: null }, 'charger.reinstated', {});
  });
}
