import { and, desc, eq, isNull } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { SetRolesBody, UpdateProfileBody } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { authSessions, users } from '../../db/schema';
import { Errors, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { assertOwnFiles, fileUrl } from '../files/files.routes';
import type { TokenService } from '../auth/token.service';
import { toUserProfileDto } from './users.dto';

interface Deps {
  db: Database;
  tokens: TokenService;
  authenticate: preHandlerHookHandler;
}

const SessionParams = z.strictObject({ sessionId: z.uuid() });

export async function userRoutes(app: FastifyInstance, { db, tokens, authenticate }: Deps): Promise<void> {
  // Every route in this file needs a signed-in user.
  app.addHook('preHandler', authenticate);

  async function loadActiveUser(userId: string) {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.status !== 'active') throw Errors.unauthorized();
    return user;
  }

  app.get('/v1/me', async (req) => {
    const { userId } = requireAuth(req);
    return toUserProfileDto(await loadActiveUser(userId));
  });

  app.patch('/v1/me', async (req) => {
    const { userId } = requireAuth(req);
    const { avatarFileId, ...body } = parse(UpdateProfileBody, req.body);
    await loadActiveUser(userId);
    if (avatarFileId) await assertOwnFiles(db, userId, [avatarFileId], 'avatar');
    const set = avatarFileId === undefined ? body : { ...body, avatarUrl: avatarFileId ? fileUrl(avatarFileId) : null };
    const [updated] = await db.update(users).set(set).where(eq(users.id, userId)).returning();
    if (!updated) throw Errors.unauthorized();
    await writeAudit(
      db,
      {
        actor: { type: 'user', id: userId },
        action: 'user.profile_updated',
        target: { type: 'user', id: userId },
        metadata: { fields: Object.keys(set) },
      },
      req
    );
    return toUserProfileDto(updated);
  });

  app.put('/v1/me/roles', async (req) => {
    const { userId } = requireAuth(req);
    const body = parse(SetRolesBody, req.body);
    // Choosing "host" lets a user start a listing. Listings stay hidden until verified by staff.
    const [updated] = await db
      .update(users)
      .set({ roles: body.roles, activeRole: body.activeRole })
      .where(and(eq(users.id, userId), eq(users.status, 'active')))
      .returning();
    if (!updated) throw Errors.unauthorized();
    await writeAudit(
      db,
      {
        actor: { type: 'user', id: userId },
        action: 'user.roles_updated',
        target: { type: 'user', id: userId },
        metadata: { roles: body.roles, activeRole: body.activeRole },
      },
      req
    );
    return toUserProfileDto(updated);
  });

  /** The user's signed-in devices, so they can spot and remove one they do not recognise. */
  app.get('/v1/me/sessions', async (req) => {
    const { userId, sessionId } = requireAuth(req);
    const rows = await db
      .select({
        id: authSessions.id,
        deviceName: authSessions.deviceName,
        platform: authSessions.platform,
        createdAt: authSessions.createdAt,
        lastSeenAt: authSessions.lastSeenAt,
      })
      .from(authSessions)
      .where(and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)))
      .orderBy(desc(authSessions.lastSeenAt));
    return {
      sessions: rows.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        lastSeenAt: s.lastSeenAt.toISOString(),
        current: s.id === sessionId,
      })),
    };
  });

  app.delete('/v1/me/sessions/:sessionId', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { sessionId } = parse(SessionParams, req.params);
    // The ownership check is part of the database query. Someone else's session id is
    // answered exactly like one that does not exist.
    const revoked = await tokens.revokeOwnSession(userId, sessionId, 'signed_out_remotely');
    if (!revoked) throw Errors.notFound('No such session.');
    await writeAudit(
      db,
      { actor: { type: 'user', id: userId }, action: 'auth.session_revoked', target: { type: 'session', id: sessionId } },
      req
    );
    return reply.status(204).send();
  });
}
