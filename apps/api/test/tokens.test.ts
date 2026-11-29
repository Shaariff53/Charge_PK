import { createPrivateKey, generateKeyPairSync } from 'node:crypto';
import { SignJWT } from 'jose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TEST_ENV, TEST_PRIVATE_KEY_PEM } from './env';
import { bearer, createTestContext, login, type TestContext } from './helpers';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
});

const refresh = (refreshToken: string) =>
  ctx.app.inject({ method: 'POST', url: '/v1/auth/refresh', payload: { refreshToken } });
const me = (token: string) => ctx.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(token) });

describe('refresh token rotation', () => {
  it('issues a new refresh token each time and retires the old one', async () => {
    const session = await login(ctx);
    const first = await refresh(session.refreshToken);
    expect(first.statusCode).toBe(200);
    const next = first.json();
    expect(next.refreshToken).not.toBe(session.refreshToken);
    expect((await me(next.accessToken)).statusCode).toBe(200);
    expect((await refresh(next.refreshToken)).statusCode).toBe(200);
  });

  it('treats reuse of an old refresh token as theft and signs that device out completely', async () => {
    const session = await login(ctx);
    const rotated = (await refresh(session.refreshToken)).json();

    // An attacker replays the stolen original token.
    const replay = await refresh(session.refreshToken);
    expect(replay.statusCode).toBe(401);
    expect(replay.json().error.code).toBe('refresh_token_reused');
    expect(replay.body).not.toContain(session.user.id);

    // The legitimate holder is signed out too, so the thief's copy is worthless.
    expect((await refresh(rotated.refreshToken)).statusCode).toBe(401);
    const blocked = await me(rotated.accessToken);
    expect(blocked.statusCode).toBe(401);
    expect(blocked.json().error.code).toBe('session_revoked');

    const audit = await ctx.owner.query(
      `select action from audit_log where action = 'auth.refresh_token_reused' and metadata->>'userId' = $1`,
      [session.user.id]
    );
    expect(audit.rowCount).toBe(1);
  });

  it('rejects made-up refresh tokens', async () => {
    const res = await refresh('x'.repeat(43));
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('invalid_refresh_token');
  });
});

describe('logout and devices', () => {
  it('makes the access token stop working immediately, not at expiry', async () => {
    const session = await login(ctx);
    const out = await ctx.app.inject({ method: 'POST', url: '/v1/auth/logout', headers: bearer(session.accessToken) });
    expect(out.statusCode).toBe(204);
    expect((await me(session.accessToken)).json().error.code).toBe('session_revoked');
    expect((await refresh(session.refreshToken)).statusCode).toBe(401);
  });

  it('replaces the old session when the same device signs in again', async () => {
    const first = await login(ctx);
    await login(ctx, first.phone, first.device);
    expect((await me(first.accessToken)).statusCode).toBe(401);
  });

  it('keeps at most MAX_SESSIONS_PER_USER devices signed in', async () => {
    const limited = await createTestContext({ MAX_SESSIONS_PER_USER: '2' });
    try {
      const a = await login(limited);
      const b = await login(limited, a.phone);
      const c = await login(limited, a.phone);
      const get = (t: string) => limited.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(t) });
      expect((await get(a.accessToken)).statusCode).toBe(401);
      expect((await get(b.accessToken)).statusCode).toBe(200);
      expect((await get(c.accessToken)).statusCode).toBe(200);
    } finally {
      await limited.close();
    }
  });
});

describe('access token verification', () => {
  const claims = async (key: Parameters<SignJWT['sign']>[0], opts: { kid?: string; alg?: string; exp?: number } = {}) => {
    const session = await login(ctx);
    const payload = JSON.parse(Buffer.from(session.accessToken.split('.')[1]!, 'base64url').toString());
    return new SignJWT({ sid: payload.sid })
      .setProtectedHeader({ alg: opts.alg ?? 'EdDSA', kid: opts.kid ?? TEST_ENV.JWT_KEY_ID!, typ: 'at+jwt' })
      .setSubject(payload.sub)
      .setIssuer(payload.iss)
      .setAudience(payload.aud)
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? Math.floor(Date.now() / 1000) + 600)
      .sign(key);
  };

  it('rejects a token signed by a different key, even with our key id', async () => {
    const { privateKey } = generateKeyPairSync('ed25519');
    const res = await me(await claims(privateKey));
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('unauthorized');
  });

  it('rejects an expired token with a distinct code so the app knows to refresh', async () => {
    const token = await claims(createPrivateKey(TEST_PRIVATE_KEY_PEM), { exp: Math.floor(Date.now() / 1000) - 10 });
    const res = await me(token);
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('token_expired');
  });

  it('rejects unsigned tokens (alg none) and tampered payloads', async () => {
    const session = await login(ctx);
    const [header, payload] = session.accessToken.split('.');
    const none = `${Buffer.from(JSON.stringify({ alg: 'none', typ: 'at+jwt' })).toString('base64url')}.${payload}.`;
    expect((await me(none)).statusCode).toBe(401);

    const forged = JSON.parse(Buffer.from(payload!, 'base64url').toString());
    forged.sub = '00000000-0000-0000-0000-000000000000';
    const tampered = `${header}.${Buffer.from(JSON.stringify(forged)).toString('base64url')}.${session.accessToken.split('.')[2]}`;
    expect((await me(tampered)).statusCode).toBe(401);
  });

  it('rejects requests with no token or a malformed header', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/me' })).statusCode).toBe(401);
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/me', headers: { authorization: 'Basic abc' } })).statusCode).toBe(401);
    expect((await me('not-a-jwt')).statusCode).toBe(401);
  });
});
