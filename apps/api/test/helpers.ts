import { randomInt, randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { normalizePakistaniMobile, type VerifyOtpResponse } from '@charge-pk/shared';
import { buildApp } from '../src/app';
import { loadConfig, type Config } from '../src/config';
import { createDatabase } from '../src/db/client';
import { createRedis } from '../src/lib/redis';
import { CapturingSmsProvider } from '../src/modules/auth/sms';
import { TEST_ENV, TEST_MIGRATION_URL } from './env';

export interface TestContext {
  app: FastifyInstance;
  sms: CapturingSmsProvider;
  config: Config;
  redis: ReturnType<typeof createRedis>;
  /** Schema-owner connection, for test setup that the app itself must never be able to do. */
  owner: pg.Pool;
  close: () => Promise<void>;
}

export async function createTestContext(overrides: Record<string, string> = {}): Promise<TestContext> {
  const config = loadConfig({ ...TEST_ENV, ...overrides });
  const { db, pool } = createDatabase(config.DATABASE_URL, 5);
  const redis = createRedis(config.REDIS_URL);
  await redis.connect();
  await redis.flushdb();
  const sms = new CapturingSmsProvider();
  const app = await buildApp({ config, db, redis, sms, logger: false });
  await app.ready();
  const owner = new pg.Pool({ connectionString: TEST_MIGRATION_URL, max: 2 });
  return {
    app,
    sms,
    config,
    redis,
    owner,
    close: async () => {
      await app.close();
      await Promise.allSettled([pool.end(), redis.quit(), owner.end()]);
    },
  };
}

/** A random, valid Pakistani mobile number in local format. */
export function randomPhone(): string {
  return `03${String(randomInt(0, 1_000_000_000)).padStart(9, '0')}`;
}

export function toE164(input: string): string {
  const result = normalizePakistaniMobile(input);
  if (!result.ok) throw new Error(`test used an invalid number: ${input}`);
  return result.e164;
}

export function randomDevice(platform: 'ios' | 'android' | 'web' = 'android') {
  return { id: randomBytes(16).toString('hex'), name: 'Test phone', platform };
}

export async function requestCode(ctx: TestContext, phone: string): Promise<string> {
  const res = await ctx.app.inject({ method: 'POST', url: '/v1/auth/otp/request', payload: { phone } });
  if (res.statusCode !== 202) throw new Error(`OTP request failed: ${res.statusCode} ${res.body}`);
  const code = ctx.sms.lastCodeFor(toE164(phone));
  if (!code) throw new Error('no code captured');
  return code;
}

export async function login(
  ctx: TestContext,
  phone = randomPhone(),
  device = randomDevice()
): Promise<VerifyOtpResponse & { phone: string; device: typeof device }> {
  const code = await requestCode(ctx, phone);
  const res = await ctx.app.inject({ method: 'POST', url: '/v1/auth/otp/verify', payload: { phone, code, device } });
  if (res.statusCode !== 200) throw new Error(`verify failed: ${res.statusCode} ${res.body}`);
  // Clear per-phone cooldowns so a test can log the same number in again.
  await ctx.redis.del(`otp:cooldown:${toE164(phone)}`);
  return { ...(res.json() as VerifyOtpResponse), phone, device };
}

export const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
