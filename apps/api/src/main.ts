import { buildApp } from './app';
import { loadConfig } from './config';
import { createDatabase } from './db/client';
import { createRedis } from './lib/redis';

async function main(): Promise<void> {
  const config = loadConfig();
  const { db, pool } = createDatabase(config.DATABASE_URL, config.DATABASE_POOL_MAX);
  const redis = createRedis(config.REDIS_URL);
  await redis.connect();

  const app = await buildApp({ config, db, redis });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    app.log.info({ signal }, 'shutting down');
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    try {
      await app.close(); // stops accepting connections and waits for in-flight requests
      await Promise.allSettled([pool.end(), redis.quit()]);
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, 'error during shutdown');
      process.exit(1);
    }
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => app.log.error({ err }, 'unhandled promise rejection'));

  await app.listen({ host: config.HOST, port: config.PORT });
}

main().catch((err: unknown) => {
  // Config errors list variable names only; never print the environment itself.
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
