import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';
import { TEST_ENV } from './env';
import { createTestContext, login, type TestContext } from './helpers';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => ctx.close());

describe('health', () => {
  it('reports live and ready', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/health/live' })).json()).toEqual({ status: 'ok' });
    const ready = await ctx.app.inject({ method: 'GET', url: '/health/ready' });
    expect(ready.statusCode).toBe(200);
    expect(ready.json()).toEqual({ status: 'ok', checks: { database: 'ok', cache: 'ok' } });
  });
});

describe('responses leak nothing internal', () => {
  it('answers unknown routes with a JSON 404 and a request id', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/v1/no-such-route' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.requestId).toBe(res.headers['x-request-id']);
  });

  it('answers malformed JSON with a plain 400 and no parser details', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      headers: { 'content-type': 'application/json' },
      payload: '{"phone": ',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe('The request was not valid.');
    expect(res.body).not.toMatch(/stack|at .*\.js|SyntaxError/);
  });

  it('refuses oversized bodies', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: 'x'.repeat(100 * 1024) },
    });
    expect(res.statusCode).toBe(413);
  });

  it('ignores a client-supplied request id', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/health/live', headers: { 'x-request-id': 'attacker-chosen' } });
    expect(res.headers['x-request-id']).not.toBe('attacker-chosen');
  });

  it('sends security headers', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/health/live' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows only listed browser origins', async () => {
    const preflight = (origin: string) =>
      ctx.app.inject({
        method: 'OPTIONS',
        url: '/v1/me',
        headers: { origin, 'access-control-request-method': 'GET' },
      });
    expect((await preflight('http://localhost:8081')).headers['access-control-allow-origin']).toBe('http://localhost:8081');
    expect((await preflight('https://evil.example')).headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('audit log', () => {
  it("is append-only for the app's database role", async () => {
    await login(ctx);
    const app = new pg.Client({ connectionString: TEST_ENV.DATABASE_URL });
    await app.connect();
    try {
      await expect(app.query(`update audit_log set action = 'x'`)).rejects.toThrow(/permission denied/);
      await expect(app.query(`delete from audit_log`)).rejects.toThrow(/permission denied/);
      await expect(app.query(`create table sneaky (x int)`)).rejects.toThrow(/permission denied/);
    } finally {
      await app.end();
    }
  });

  it('is append-only even for the schema owner', async () => {
    await expect(ctx.owner.query(`delete from audit_log`)).rejects.toThrow(/append-only/);
    await expect(ctx.owner.query(`truncate audit_log`)).rejects.toThrow(/append-only/);
  });
});

describe('configuration safety', () => {
  it('refuses to start production with the console SMS provider or dev credentials', () => {
    expect(() => loadConfig({ ...TEST_ENV, NODE_ENV: 'production', SMS_PROVIDER: 'console' })).toThrow(/SMS_PROVIDER/);
    expect(() => loadConfig({ ...TEST_ENV, NODE_ENV: 'production' })).toThrow(/DATABASE_URL/);
  });

  it('refuses a short OTP secret and never prints secret values', () => {
    try {
      loadConfig({ ...TEST_ENV, OTP_HMAC_SECRET: 'short-secret-value' });
      expect.unreachable();
    } catch (err) {
      expect(String(err)).toContain('OTP_HMAC_SECRET');
      expect(String(err)).not.toContain('short-secret-value');
    }
  });
});
