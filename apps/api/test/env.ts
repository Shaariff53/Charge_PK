import { generateKeyPairSync, randomBytes } from 'node:crypto';

/**
 * Test configuration. Defaults match infra/docker-compose.dev.yml (database charge_test,
 * Valkey db 1); CI overrides them with TEST_* variables.
 */
export const TEST_MIGRATION_URL =
  process.env.TEST_MIGRATION_URL ?? 'postgres://charge_owner:charge_owner_dev_only@127.0.0.1:5432/charge_test';

const { privateKey } = generateKeyPairSync('ed25519');
export const TEST_PRIVATE_KEY_PEM = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

export const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'warn',
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://charge_app:charge_app_dev_only@127.0.0.1:5432/charge_test',
  REDIS_URL: process.env.TEST_REDIS_URL ?? 'redis://:valkey_dev_only@127.0.0.1:6379/1',
  JWT_PRIVATE_KEY: Buffer.from(TEST_PRIVATE_KEY_PEM).toString('base64'),
  JWT_KEY_ID: 'test-key-1',
  OTP_HMAC_SECRET: randomBytes(32).toString('hex'),
  DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  CORS_ORIGINS: 'http://localhost:8081',
};
