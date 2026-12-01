import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, createTestContext, login, randomDevice, randomPhone, requestCode, toE164, type TestContext } from './helpers';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
  ctx.sms.sent.length = 0;
});

const verify = (payload: object) => ctx.app.inject({ method: 'POST', url: '/v1/auth/otp/verify', payload });
const request = (payload: object) => ctx.app.inject({ method: 'POST', url: '/v1/auth/otp/request', payload });

describe('OTP login', () => {
  it('signs a new user in and returns tokens and an incomplete profile', async () => {
    const phone = randomPhone();
    const res = await request({ phone });
    expect(res.statusCode).toBe(202);
    expect(res.json()).toEqual({ sent: true, expiresInSeconds: 300, resendAfterSeconds: 60 });
    // The code is never in the response.
    expect(res.body).not.toMatch(/\b\d{6}\b/);

    const code = ctx.sms.lastCodeFor(toE164(phone))!;
    const ok = await verify({ phone, code, device: randomDevice() });
    expect(ok.statusCode).toBe(200);
    const body = ok.json();
    expect(body.isNewUser).toBe(true);
    expect(body.user).toMatchObject({ phone: toE164(phone), roles: ['driver'], activeRole: 'driver', profileComplete: false });
    expect(body.accessTokenExpiresIn).toBe(900);
    expect(body.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const me = await ctx.app.inject({ method: 'GET', url: '/v1/me', headers: bearer(body.accessToken) });
    expect(me.statusCode).toBe(200);
    expect(me.json().id).toBe(body.user.id);
  });

  it('recognises a returning user', async () => {
    const first = await login(ctx);
    const second = await login(ctx, first.phone);
    expect(second.isNewUser).toBe(false);
    expect(second.user.id).toBe(first.user.id);
  });

  it('accepts any common spelling of the same number as one account', async () => {
    const local = randomPhone();
    const first = await login(ctx, local);
    const second = await login(ctx, `+92 ${local.slice(1, 4)} ${local.slice(4)}`);
    expect(second.user.id).toBe(first.user.id);
  });

  it('stores only a hash of the code, never the code itself', async () => {
    const phone = randomPhone();
    const code = await requestCode(ctx, phone);
    const stored = await ctx.redis.hgetall(`otp:code:${toE164(phone)}`);
    expect(stored.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(code);
  });

  it('lets a correct code be used only once', async () => {
    const phone = randomPhone();
    const code = await requestCode(ctx, phone);
    expect((await verify({ phone, code, device: randomDevice() })).statusCode).toBe(200);
    const again = await verify({ phone, code, device: randomDevice() });
    expect(again.statusCode).toBe(400);
    expect(again.json().error.code).toBe('invalid_code');
  });

  it('destroys the code after 5 wrong guesses, so the right code no longer works', async () => {
    const phone = randomPhone();
    const code = await requestCode(ctx, phone);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      const res = await verify({ phone, code: wrong, device: randomDevice() });
      expect(res.json().error.code).toBe('invalid_code');
    }
    const res = await verify({ phone, code, device: randomDevice() });
    expect(res.statusCode).toBe(400);
  });

  it('gives the same answer for a wrong code and for no code at all', async () => {
    const neverRequested = await verify({ phone: randomPhone(), code: '123456', device: randomDevice() });
    const phone = randomPhone();
    const code = await requestCode(ctx, phone);
    const wrong = await verify({ phone, code: code === '999999' ? '888888' : '999999', device: randomDevice() });
    expect(neverRequested.statusCode).toBe(wrong.statusCode);
    expect(neverRequested.json().error.message).toBe(wrong.json().error.message);
  });

  it('blocks an IP that keeps failing across many numbers', async () => {
    const limited = await createTestContext({ OTP_MAX_FAILED_VERIFY_PER_IP_PER_HOUR: '3' });
    try {
      for (let i = 0; i < 3; i++) {
        await limited.app.inject({ method: 'POST', url: '/v1/auth/otp/verify', payload: { phone: randomPhone(), code: '123456', device: randomDevice() } });
      }
      const res = await limited.app.inject({ method: 'POST', url: '/v1/auth/otp/verify', payload: { phone: randomPhone(), code: '123456', device: randomDevice() } });
      expect(res.statusCode).toBe(429);
    } finally {
      await limited.close();
    }
  });
});

describe('OTP sending limits (SMS cost and abuse)', () => {
  it('enforces a resend cooldown with a retry-after header', async () => {
    const phone = randomPhone();
    await requestCode(ctx, phone);
    const res = await request({ phone });
    expect(res.statusCode).toBe(429);
    expect(res.json().error.code).toBe('otp_cooldown');
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    expect(ctx.sms.sent).toHaveLength(1);
  });

  it('does not use up a send when a request is refused by the resend cooldown', async () => {
    const phone = randomPhone();
    expect((await request({ phone })).statusCode).toBe(202);
    // Impatient taps on "Resend" while the cooldown runs.
    for (let i = 0; i < 3; i++) expect((await request({ phone })).json().error.code).toBe('otp_cooldown');
    // The number still has its other 2 sends for this 10-minute window.
    for (let i = 0; i < 2; i++) {
      await ctx.redis.del(`otp:cooldown:${toE164(phone)}`);
      expect((await request({ phone })).statusCode).toBe(202);
    }
    expect(ctx.sms.sent).toHaveLength(3);
  });

  it('allows at most 3 codes per number per 10 minutes', async () => {
    const phone = randomPhone();
    for (let i = 0; i < 3; i++) {
      expect((await request({ phone })).statusCode).toBe(202);
      await ctx.redis.del(`otp:cooldown:${toE164(phone)}`);
    }
    const res = await request({ phone });
    expect(res.statusCode).toBe(429);
    expect(res.json().error.code).toBe('rate_limited');
    expect(ctx.sms.sent).toHaveLength(3);
  });

  it('allows at most 10 codes per IP per hour across different numbers', async () => {
    for (let i = 0; i < 10; i++) expect((await request({ phone: randomPhone() })).statusCode).toBe(202);
    expect((await request({ phone: randomPhone() })).statusCode).toBe(429);
    expect(ctx.sms.sent).toHaveLength(10);
  });

  it.each(['+447700900123', '+15551234567', '0421234567', 'not a number', '0300+1234567'])(
    'refuses %s without sending anything',
    async (phone) => {
      const res = await request({ phone });
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe('invalid_phone');
      expect(ctx.sms.sent).toHaveLength(0);
    }
  );

  it('rejects unknown fields in the request body', async () => {
    const res = await request({ phone: randomPhone(), countryCode: '+44' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('validation_failed');
  });

  it('cleans up when the SMS provider fails, so the user can retry at once', async () => {
    const phone = randomPhone();
    ctx.sms.failNext = true;
    const failed = await request({ phone });
    expect(failed.statusCode).toBe(503);
    expect(failed.json().error.code).toBe('sms_unavailable');
    expect(await ctx.redis.exists(`otp:code:${toE164(phone)}`)).toBe(0);
    expect((await request({ phone })).statusCode).toBe(202);
  });
});

describe('account status', () => {
  it('does not let a suspended account sign in or refresh', async () => {
    const session = await login(ctx);
    await ctx.owner.query(`update users set status = 'suspended' where id = $1`, [session.user.id]);

    const code = await requestCode(ctx, session.phone);
    const res = await verify({ phone: session.phone, code, device: randomDevice() });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('account_unavailable');

    const refresh = await ctx.app.inject({ method: 'POST', url: '/v1/auth/refresh', payload: { refreshToken: session.refreshToken } });
    expect(refresh.statusCode).toBe(403);
  });
});
