import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, createTestContext, login, type TestContext } from './helpers';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
});

describe('profile', () => {
  it('completes a profile with the allowed fields', async () => {
    const s = await login(ctx);
    const res = await ctx.app.inject({
      method: 'PATCH',
      url: '/v1/me',
      headers: bearer(s.accessToken),
      payload: { name: 'Ayesha Malik', city: 'Lahore', email: 'ayesha@example.com', language: 'ur' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ name: 'Ayesha Malik', city: 'Lahore', language: 'ur', profileComplete: true });

    const audit = await ctx.owner.query(
      `select metadata from audit_log where actor_id = $1 and action = 'user.profile_updated'`,
      [s.user.id]
    );
    // The audit records which fields changed, never their values.
    expect(audit.rows[0].metadata.fields.sort()).toEqual(['city', 'email', 'language', 'name']);
    expect(JSON.stringify(audit.rows)).not.toContain('Ayesha');
  });

  it.each([
    { roles: ['host'] },
    { status: 'active' },
    { phone: '+923009999999' },
    { id: '00000000-0000-0000-0000-000000000000' },
    { name: 'Ali', isVerified: true },
  ])('refuses to let a user set protected field(s) %o', async (payload) => {
    const s = await login(ctx);
    const res = await ctx.app.inject({ method: 'PATCH', url: '/v1/me', headers: bearer(s.accessToken), payload });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('validation_failed');
    const after = (await ctx.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(s.accessToken) })).json();
    expect(after.phone).toBe(s.user.phone);
    expect(after.roles).toEqual(['driver']);
  });

  it('sets roles only through the dedicated endpoint, with valid combinations', async () => {
    const s = await login(ctx);
    const put = (payload: object) =>
      ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: bearer(s.accessToken), payload });
    expect((await put({ roles: ['driver'], activeRole: 'host' })).statusCode).toBe(400);
    expect((await put({ roles: ['driver', 'admin'], activeRole: 'driver' })).statusCode).toBe(400);
    const ok = await put({ roles: ['driver', 'host'], activeRole: 'host' });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ roles: ['driver', 'host'], activeRole: 'host' });
  });
});

describe('sessions (devices)', () => {
  it("lists the user's own devices and marks the current one", async () => {
    const a = await login(ctx);
    await login(ctx, a.phone);
    const res = await ctx.app.inject({ method: 'GET', url: '/v1/me/sessions', headers: bearer(a.accessToken) });
    const sessions = res.json().sessions;
    expect(sessions).toHaveLength(2);
    expect(sessions.filter((x: { current: boolean }) => x.current)).toHaveLength(1);
  });

  it("cannot sign out another user's device: answered as not found, and their session keeps working", async () => {
    const alice = await login(ctx);
    const bob = await login(ctx);
    const bobSessions = (
      await ctx.app.inject({ method: 'GET', url: '/v1/me/sessions', headers: bearer(bob.accessToken) })
    ).json().sessions;
    const bobSessionId = bobSessions[0].id;

    const attack = await ctx.app.inject({
      method: 'DELETE',
      url: `/v1/me/sessions/${bobSessionId}`,
      headers: bearer(alice.accessToken),
    });
    expect(attack.statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(bob.accessToken) })).statusCode).toBe(200);
  });

  it('signs out one of your own other devices', async () => {
    const phoneA = await login(ctx);
    const phoneB = await login(ctx, phoneA.phone);
    const list = (await ctx.app.inject({ method: 'GET', url: '/v1/me/sessions', headers: bearer(phoneA.accessToken) })).json();
    const other = list.sessions.find((x: { current: boolean }) => !x.current);
    const res = await ctx.app.inject({ method: 'DELETE', url: `/v1/me/sessions/${other.id}`, headers: bearer(phoneA.accessToken) });
    expect(res.statusCode).toBe(204);
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(phoneB.accessToken) })).statusCode).toBe(401);
  });

  it('rejects a malformed session id', async () => {
    const s = await login(ctx);
    const res = await ctx.app.inject({ method: 'DELETE', url: "/v1/me/sessions/1' or '1'='1", headers: bearer(s.accessToken) });
    expect(res.statusCode).toBe(400);
  });
});
