import { sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Redis } from 'ioredis';
import type { Database } from '../../db/client';

interface Deps {
  db: Database;
  redis: Redis;
}

async function check(fn: () => Promise<unknown>): Promise<'ok' | 'fail'> {
  try {
    await Promise.race([fn(), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))]);
    return 'ok';
  } catch {
    return 'fail';
  }
}

export async function healthRoutes(app: FastifyInstance, { db, redis }: Deps): Promise<void> {
  const noLimit = { rateLimit: false } as const;

  /** The process is up. Used by the container runtime to restart a hung process. */
  app.get('/health/live', { config: noLimit, logLevel: 'warn' }, async () => ({ status: 'ok' }));

  /** The process can serve traffic: database and Valkey both answer. */
  app.get('/health/ready', { config: noLimit, logLevel: 'warn' }, async (_req, reply) => {
    const [database, cache] = await Promise.all([check(() => db.execute(sql`select 1`)), check(() => redis.ping())]);
    const ok = database === 'ok' && cache === 'ok';
    return reply.status(ok ? 200 : 503).send({ status: ok ? 'ok' : 'degraded', checks: { database, cache } });
  });
}
