import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { MarkReadBody, type NotificationDto } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { notifications } from '../../db/schema';
import { parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';

type Executor = Pick<Database, 'insert'>;

export interface NewNotification {
  userId: string;
  type: (typeof notifications.$inferInsert)['type'];
  title: string;
  body: string;
  bookingId?: string;
  chargerId?: string;
}

/** Records an in-app notification. (Push delivery to phones comes with the push provider.) */
export async function notify(db: Executor, n: NewNotification | NewNotification[]): Promise<void> {
  const rows = Array.isArray(n) ? n : [n];
  if (rows.length === 0) return;
  await db.insert(notifications).values(
    rows.map((r) => ({ userId: r.userId, type: r.type, title: r.title.slice(0, 120), body: r.body.slice(0, 500), bookingId: r.bookingId ?? null, chargerId: r.chargerId ?? null }))
  );
}

export async function notificationRoutes(app: FastifyInstance, { db, authenticate }: { db: Database; authenticate: preHandlerHookHandler }): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/v1/notifications', async (req): Promise<{ notifications: NotificationDto[]; unread: number }> => {
    const { userId } = requireAuth(req);
    const rows = await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(100);
    return {
      notifications: rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        bookingId: n.bookingId,
        chargerId: n.chargerId,
        read: n.readAt !== null,
        createdAt: n.createdAt.toISOString(),
      })),
      unread: rows.filter((n) => n.readAt === null).length,
    };
  });

  /** Mark some (by id) or all of your notifications as read. */
  app.post('/v1/notifications/read', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { ids } = parse(MarkReadBody, req.body ?? {});
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt), ids ? inArray(notifications.id, ids) : undefined));
    return reply.status(204).send();
  });
}
