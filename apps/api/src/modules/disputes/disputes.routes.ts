import { and, desc, eq, inArray, or } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { DisputeBody, ListingReportBody, SupportRequestBody, type DisputeDto, type SupportRequestDto } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { bookings, chargers, disputes, listingReports, supportRequests } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { hitLimit } from '../../lib/redis';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { assertOwnFiles, fileUrl } from '../files/files.routes';
import { notify } from '../notifications/notifications';
import { isUniqueViolation } from '../vehicles/vehicles.routes';

/** Problems with a booking, reported by its driver or host for the Charge.pk team to resolve. */
export async function disputeRoutes(app: FastifyInstance, { db, redis, authenticate }: { db: Database; redis: Redis; authenticate: preHandlerHookHandler }): Promise<void> {
  app.addHook('preHandler', authenticate);

  const toDto = (d: typeof disputes.$inferSelect, chargerName: string): DisputeDto => ({
    id: d.id,
    bookingId: d.bookingId,
    chargerName,
    reason: d.reason,
    description: d.description,
    photos: d.photoIds.map(fileUrl),
    status: d.status,
    resolutionNote: d.resolutionNote,
    createdAt: d.createdAt.toISOString(),
  });

  app.get('/v1/disputes', async (req): Promise<{ disputes: DisputeDto[] }> => {
    const { userId } = requireAuth(req);
    const rows = await db
      .select({ dispute: disputes, chargerName: chargers.name })
      .from(disputes)
      .innerJoin(bookings, eq(bookings.id, disputes.bookingId))
      .innerJoin(chargers, eq(chargers.id, bookings.chargerId))
      .where(eq(disputes.openedBy, userId))
      .orderBy(desc(disputes.createdAt));
    return { disputes: rows.map((r) => toDto(r.dispute, r.chargerName)) };
  });

  app.post('/v1/disputes', async (req, reply) => {
    const { userId } = requireAuth(req);
    const body = parse(DisputeBody, req.body);
    const [b] = await db
      .select({ id: bookings.id, status: bookings.status, chargerName: chargers.name, driverId: bookings.driverId, hostId: bookings.hostId })
      .from(bookings)
      .innerJoin(chargers, eq(chargers.id, bookings.chargerId))
      .where(and(eq(bookings.id, body.bookingId), or(eq(bookings.driverId, userId), eq(bookings.hostId, userId))));
    if (!b) throw Errors.notFound('No such booking.');
    if (!['approved', 'active', 'completed', 'cancelled', 'no_show'].includes(b.status)) {
      throw new AppError(409, 'invalid_state', 'You can report a problem once a booking has been accepted.');
    }
    const [open] = await db
      .select({ id: disputes.id })
      .from(disputes)
      .where(and(eq(disputes.bookingId, b.id), eq(disputes.openedBy, userId), inArray(disputes.status, ['submitted', 'under_review'])));
    if (open) throw new AppError(409, 'dispute_open', 'You already have an open report for this booking. We will be in touch.');
    await assertOwnFiles(db, userId, body.photoIds, 'dispute_photo');
    const [created] = await db.insert(disputes).values({ bookingId: b.id, openedBy: userId, reason: body.reason, description: body.description, photoIds: body.photoIds }).returning();
    await notify(db, { userId, type: 'system', title: 'Report received', body: `We have your report about ${b.chargerName} and will reply within 24 hours.`, bookingId: b.id });
    await writeAudit(db, { actor: { type: 'user', id: userId }, action: 'dispute.opened', target: { type: 'booking', id: b.id }, metadata: { reason: body.reason } }, req);
    return reply.status(201).send(toDto(created!, b.chargerName));
  });

  /** Report a listing (wrong place, unsafe, not a real charger). Our team reviews every report. */
  app.post('/v1/chargers/:id/report', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { id } = parse(z.strictObject({ id: z.uuid() }), req.params);
    const body = parse(ListingReportBody, req.body);
    const [charger] = await db.select({ id: chargers.id, hostId: chargers.hostId }).from(chargers).where(eq(chargers.id, id));
    if (!charger) throw Errors.notFound('No such listing.');
    if (charger.hostId === userId) throw new AppError(409, 'own_listing', 'You cannot report your own listing.');
    try {
      await db.insert(listingReports).values({ chargerId: id, reportedBy: userId, reason: body.reason, details: body.details });
      await writeAudit(db, { actor: { type: 'user', id: userId }, action: 'listing.reported', target: { type: 'charger', id }, metadata: { reason: body.reason } }, req);
    } catch (err) {
      // Already reported and still open: nothing more to do.
      if (!isUniqueViolation(err)) throw err;
    }
    return reply.status(202).send({ received: true });
  });

  /** A message to the support team. Account deletion requests are handled by staff within 30 days. */
  app.post('/v1/support/requests', async (req, reply): Promise<SupportRequestDto> => {
    const { userId } = requireAuth(req);
    const body = parse(SupportRequestBody, req.body);
    const limit = await hitLimit(redis, `rl:support:${userId}`, 10, 86_400);
    if (!limit.allowed) throw Errors.tooManyRequests(limit.retryAfterSeconds, 'You have sent a lot of requests today. We will reply to the ones we have.');
    if (body.bookingId) {
      const [own] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.id, body.bookingId), or(eq(bookings.driverId, userId), eq(bookings.hostId, userId))));
      if (!own) throw Errors.notFound('No such booking.');
    }
    const [row] = await db.insert(supportRequests).values({ userId, topic: body.topic, details: body.details, bookingId: body.bookingId ?? null }).returning();
    await writeAudit(db, { actor: { type: 'user', id: userId }, action: body.topic === 'account_deletion' ? 'account.deletion_requested' : 'support.requested', target: { type: 'support_request', id: row!.id } }, req);
    await notify(db, {
      userId,
      type: 'system',
      title: body.topic === 'account_deletion' ? 'Deletion request received' : 'Support request received',
      body: body.topic === 'account_deletion' ? 'We will confirm by SMS before deleting your account and data, within 30 days.' : 'Our team will reply within 24 hours.',
    });
    reply.status(201);
    return { id: row!.id, reference: row!.id.slice(0, 8).toUpperCase(), status: row!.status, createdAt: row!.createdAt.toISOString() };
  });
}
