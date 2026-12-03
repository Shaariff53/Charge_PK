import { createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { errors as joseErrors, jwtVerify, SignJWT, type JWTHeaderParameters } from 'jose';
import type { DeviceInfo } from '@charge-pk/shared';
import type { Config } from '../../config';
import type { Database } from '../../db/client';
import { authSessions, refreshTokens, users, type User } from '../../db/schema';
import { generateOpaqueToken, sha256Hex } from '../../lib/crypto';
import { AppError, Errors } from '../../lib/errors';
import { writeAudit, type AuditContext } from '../audit/audit';

export interface AccessClaims {
  userId: string;
  sessionId: string;
}

export type RevokeReason = 'logout' | 'signed_out_remotely' | 'refresh_token_reuse' | 'session_limit' | 'replaced_on_device' | 'account_unavailable' | 'expired';

const revokedKey = (sessionId: string) => `revoked:sid:${sessionId}`;
const decodeKey = (b64: string) => Buffer.from(b64, 'base64').toString('utf8');

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

export class TokenService {
  private readonly signingKey: KeyObject;
  private readonly verifyKeys = new Map<string, KeyObject>();

  constructor(
    private readonly db: Database,
    private readonly redis: Redis,
    private readonly config: Config
  ) {
    this.signingKey = createPrivateKey(decodeKey(config.JWT_PRIVATE_KEY));
    if (this.signingKey.asymmetricKeyType !== 'ed25519') throw new Error('JWT_PRIVATE_KEY must be an Ed25519 key');
    this.verifyKeys.set(config.JWT_KEY_ID, createPublicKey(this.signingKey));
    if (config.JWT_PREVIOUS_PUBLIC_KEY && config.JWT_PREVIOUS_KEY_ID) {
      this.verifyKeys.set(config.JWT_PREVIOUS_KEY_ID, createPublicKey(decodeKey(config.JWT_PREVIOUS_PUBLIC_KEY)));
    }
  }

  get accessTokenTtl(): number {
    return this.config.ACCESS_TOKEN_TTL_SECONDS;
  }

  async issueAccessToken(claims: AccessClaims): Promise<string> {
    return new SignJWT({ sid: claims.sessionId })
      .setProtectedHeader({ alg: 'EdDSA', kid: this.config.JWT_KEY_ID, typ: 'at+jwt' })
      .setSubject(claims.userId)
      .setIssuer(this.config.JWT_ISSUER)
      .setAudience(this.config.JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(`${this.config.ACCESS_TOKEN_TTL_SECONDS}s`)
      .setJti(generateOpaqueToken().slice(0, 22))
      .sign(this.signingKey);
  }

  async verifyAccessToken(token: string): Promise<AccessClaims> {
    let payload: Awaited<ReturnType<typeof jwtVerify>>['payload'];
    try {
      ({ payload } = await jwtVerify(
        token,
        (header: JWTHeaderParameters) => {
          const key = header.kid ? this.verifyKeys.get(header.kid) : undefined;
          if (!key) throw new joseErrors.JWKSNoMatchingKey();
          return key;
        },
        {
          issuer: this.config.JWT_ISSUER,
          audience: this.config.JWT_AUDIENCE,
          algorithms: ['EdDSA'],
          typ: 'at+jwt',
          requiredClaims: ['sub', 'sid', 'exp', 'iat'],
        }
      ));
    } catch (err) {
      if (err instanceof joseErrors.JWTExpired) throw new AppError(401, 'token_expired', 'Your session has expired.');
      throw Errors.unauthorized();
    }
    const userId = payload.sub;
    const sessionId = payload.sid;
    if (typeof userId !== 'string' || typeof sessionId !== 'string') throw Errors.unauthorized();

    // A signed-out session stops working immediately, not when its access token expires.
    if ((await this.redis.exists(revokedKey(sessionId))) === 1) {
      throw new AppError(401, 'session_revoked', 'You have been signed out. Please sign in again.');
    }
    return { userId, sessionId };
  }

  /** Starts a session for a device and returns its first refresh token. */
  async createSession(tx: Tx, user: User, device: DeviceInfo, ip: string): Promise<{ sessionId: string; refreshToken: string }> {
    // One live session per device: signing in again on the same device replaces the old session.
    const replaced = await tx
      .update(authSessions)
      .set({ revokedAt: sql`now()`, revokeReason: 'replaced_on_device' })
      .where(and(eq(authSessions.userId, user.id), eq(authSessions.deviceId, device.id), isNull(authSessions.revokedAt)))
      .returning({ id: authSessions.id });

    const [session] = await tx
      .insert(authSessions)
      .values({ userId: user.id, deviceId: device.id, deviceName: device.name, platform: device.platform, lastIp: ip })
      .returning({ id: authSessions.id });
    if (!session) throw new Error('failed to create session');

    // Cap live sessions per user; the least recently used ones are signed out.
    const overflow = await tx
      .select({ id: authSessions.id })
      .from(authSessions)
      .where(and(eq(authSessions.userId, user.id), isNull(authSessions.revokedAt)))
      .orderBy(desc(authSessions.lastSeenAt), desc(authSessions.createdAt))
      .offset(this.config.MAX_SESSIONS_PER_USER);
    if (overflow.length > 0) {
      await tx
        .update(authSessions)
        .set({ revokedAt: sql`now()`, revokeReason: 'session_limit' })
        .where(inArray(authSessions.id, overflow.map((s) => s.id)));
    }

    const refreshToken = await this.insertRefreshToken(tx, session.id);
    await this.markRevoked([...replaced, ...overflow].map((s) => s.id));
    return { sessionId: session.id, refreshToken };
  }

  /**
   * Exchanges a refresh token for a new one. Each token works once. If an already-used token
   * comes back, someone has a copy of it, so the whole session is revoked.
   */
  async rotate(refreshToken: string, ctx: AuditContext & { ip: string }): Promise<{ userId: string; sessionId: string; refreshToken: string }> {
    const tokenHash = sha256Hex(refreshToken);
    const ip = ctx.ip;

    const outcome = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          tokenId: refreshTokens.id,
          usedAt: refreshTokens.usedAt,
          expiresAt: refreshTokens.expiresAt,
          sessionId: authSessions.id,
          revokedAt: authSessions.revokedAt,
          userId: users.id,
          userStatus: users.status,
        })
        .from(refreshTokens)
        .innerJoin(authSessions, eq(authSessions.id, refreshTokens.sessionId))
        .innerJoin(users, eq(users.id, authSessions.userId))
        .where(eq(refreshTokens.tokenHash, tokenHash))
        .for('update', { of: [refreshTokens, authSessions] });

      if (!row || row.revokedAt) return { kind: 'invalid' as const };

      if (row.usedAt) {
        await this.revokeInTx(tx, row.sessionId, 'refresh_token_reuse');
        return { kind: 'reuse' as const, sessionId: row.sessionId, userId: row.userId };
      }
      if (row.expiresAt.getTime() <= Date.now()) {
        await this.revokeInTx(tx, row.sessionId, 'expired');
        return { kind: 'expired' as const, sessionId: row.sessionId };
      }
      if (row.userStatus !== 'active') {
        await this.revokeInTx(tx, row.sessionId, 'account_unavailable');
        return { kind: 'unavailable' as const, sessionId: row.sessionId };
      }

      await tx.update(refreshTokens).set({ usedAt: sql`now()` }).where(eq(refreshTokens.id, row.tokenId));
      await tx.update(authSessions).set({ lastSeenAt: sql`now()`, lastIp: ip }).where(eq(authSessions.id, row.sessionId));
      const next = await this.insertRefreshToken(tx, row.sessionId);
      return { kind: 'ok' as const, userId: row.userId, sessionId: row.sessionId, refreshToken: next };
    });

    switch (outcome.kind) {
      case 'ok':
        return outcome;
      case 'invalid':
        throw new AppError(401, 'invalid_refresh_token', 'Please sign in again.');
      case 'reuse':
        await this.markRevoked([outcome.sessionId]);
        await writeAudit(
          this.db,
          {
            actor: { type: 'system' },
            action: 'auth.refresh_token_reused',
            target: { type: 'session', id: outcome.sessionId },
            metadata: { userId: outcome.userId },
          },
          ctx
        );
        throw new AppError(401, 'refresh_token_reused', 'For your security you have been signed out. Please sign in again.');
      case 'expired':
        await this.markRevoked([outcome.sessionId]);
        throw new AppError(401, 'invalid_refresh_token', 'Please sign in again.');
      case 'unavailable':
        await this.markRevoked([outcome.sessionId]);
        throw new AppError(403, 'account_unavailable', 'This account is not available. Contact support.');
    }
  }

  /** Revokes a session that belongs to userId. Returns false if there is no such live session. */
  async revokeOwnSession(userId: string, sessionId: string, reason: RevokeReason): Promise<boolean> {
    const rows = await this.db
      .update(authSessions)
      .set({ revokedAt: sql`now()`, revokeReason: reason })
      .where(and(eq(authSessions.id, sessionId), eq(authSessions.userId, userId), isNull(authSessions.revokedAt)))
      .returning({ id: authSessions.id });
    await this.markRevoked(rows.map((r) => r.id));
    return rows.length === 1;
  }

  /** Signs a user out everywhere (account suspended or deleted). Returns how many devices. */
  async revokeAllSessions(userId: string, reason: RevokeReason): Promise<number> {
    const rows = await this.db
      .update(authSessions)
      .set({ revokedAt: sql`now()`, revokeReason: reason })
      .where(and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)))
      .returning({ id: authSessions.id });
    await this.markRevoked(rows.map((r) => r.id));
    return rows.length;
  }

  private async revokeInTx(tx: Tx, sessionId: string, reason: RevokeReason): Promise<void> {
    await tx
      .update(authSessions)
      .set({ revokedAt: sql`now()`, revokeReason: reason })
      .where(and(eq(authSessions.id, sessionId), isNull(authSessions.revokedAt)));
  }

  private async insertRefreshToken(tx: Tx, sessionId: string): Promise<string> {
    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + this.config.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
    await tx.insert(refreshTokens).values({ sessionId, tokenHash: sha256Hex(token), expiresAt });
    return token;
  }

  /** Tells every API instance, through Valkey, to reject access tokens of these sessions at once. */
  private async markRevoked(sessionIds: string[]): Promise<void> {
    if (sessionIds.length === 0) return;
    const pipeline = this.redis.multi();
    for (const id of sessionIds) pipeline.set(revokedKey(id), '1', 'EX', this.config.ACCESS_TOKEN_TTL_SECONDS + 60);
    await pipeline.exec();
  }
}
