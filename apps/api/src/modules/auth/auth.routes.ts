import { getTableColumns, sql } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import {
  normalizePakistaniMobile,
  RefreshBody,
  RequestOtpBody,
  VerifyOtpBody,
  type AuthTokens,
  type RequestOtpResponse,
  type VerifyOtpResponse,
} from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { users } from '../../db/schema';
import { AppError, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { toUserProfileDto } from '../users/users.dto';
import type { OtpService } from './otp.service';
import type { TokenService } from './token.service';

interface Deps {
  db: Database;
  otp: OtpService;
  tokens: TokenService;
  authenticate: preHandlerHookHandler;
}

const PHONE_MESSAGES: Record<string, string> = {
  empty: 'Enter your mobile number.',
  invalid_characters: 'Use digits only, for example 0300 1234567.',
  not_mobile: 'Use a Pakistani mobile number starting with 03.',
  too_short: 'That number is too short.',
  too_long: 'That number is too long.',
};

function parsePhone(input: string): string {
  const result = normalizePakistaniMobile(input);
  if (!result.ok) {
    throw new AppError(400, 'invalid_phone', PHONE_MESSAGES[result.error] ?? 'Invalid phone number.', {
      reason: result.error,
    });
  }
  return result.e164;
}

/** Tighter per-IP limits on login endpoints, on top of the global limit. */
const authRateLimit = { rateLimit: { max: 20, timeWindow: '1 minute' } };

export async function authRoutes(app: FastifyInstance, { db, otp, tokens, authenticate }: Deps): Promise<void> {
  app.post('/v1/auth/otp/request', { config: authRateLimit }, async (req, reply) => {
    const body = parse(RequestOtpBody, req.body);
    const phone = parsePhone(body.phone);
    const result = await otp.request(phone, req.ip);
    const response: RequestOtpResponse = { sent: true, ...result };
    return reply.status(202).send(response);
  });

  app.post('/v1/auth/otp/verify', { config: authRateLimit }, async (req) => {
    const body = parse(VerifyOtpBody, req.body);
    const phone = parsePhone(body.phone);
    await otp.verify(phone, body.code, req.ip);

    // The code is right. Everything below happens in one transaction.
    const { user, isNewUser, session } = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(users)
        .values({ phone, lastLoginAt: sql`now()` })
        .onConflictDoUpdate({ target: users.phone, targetWhere: sql`status <> 'deleted'`, set: { lastLoginAt: sql`now()` } })
        .returning({ ...getTableColumns(users), isNew: sql<boolean>`(xmax = 0)` });
      if (!row) throw new Error('user upsert returned nothing');
      const { isNew, ...user } = row;

      if (user.status !== 'active') {
        await writeAudit(tx, { actor: { type: 'user', id: user.id }, action: 'auth.login_blocked', metadata: { status: user.status } }, req);
        return { user, isNewUser: isNew, session: null };
      }

      const session = await tokens.createSession(tx, user, body.device, req.ip);
      if (isNew) {
        await writeAudit(tx, { actor: { type: 'user', id: user.id }, action: 'user.created', target: { type: 'user', id: user.id } }, req);
      }
      await writeAudit(
        tx,
        {
          actor: { type: 'user', id: user.id },
          action: 'auth.login',
          target: { type: 'session', id: session.sessionId },
          metadata: { platform: body.device.platform },
        },
        req
      );
      return { user, isNewUser: isNew, session };
    });

    if (!session) throw new AppError(403, 'account_unavailable', 'This account is not available. Contact support.');

    const response: VerifyOtpResponse = {
      accessToken: await tokens.issueAccessToken({ userId: user.id, sessionId: session.sessionId }),
      accessTokenExpiresIn: tokens.accessTokenTtl,
      refreshToken: session.refreshToken,
      user: toUserProfileDto(user),
      isNewUser,
    };
    return response;
  });

  app.post('/v1/auth/refresh', { config: authRateLimit }, async (req) => {
    const body = parse(RefreshBody, req.body);
    const rotated = await tokens.rotate(body.refreshToken, req);
    const response: AuthTokens = {
      accessToken: await tokens.issueAccessToken({ userId: rotated.userId, sessionId: rotated.sessionId }),
      accessTokenExpiresIn: tokens.accessTokenTtl,
      refreshToken: rotated.refreshToken,
    };
    return response;
  });

  app.post('/v1/auth/logout', { preHandler: authenticate }, async (req, reply) => {
    const auth = requireAuth(req);
    await tokens.revokeOwnSession(auth.userId, auth.sessionId, 'logout');
    await writeAudit(db, { actor: { type: 'user', id: auth.userId }, action: 'auth.logout', target: { type: 'session', id: auth.sessionId } }, req);
    return reply.status(204).send();
  });
}
