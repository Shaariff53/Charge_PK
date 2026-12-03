import { z } from 'zod';

/**
 * All configuration comes from environment variables and is validated once at startup.
 * A missing or weak secret stops the server from booting rather than running insecurely.
 */

const csv = z
  .string()
  .default('')
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    /**
     * Which proxies to trust for the client IP. Behind Cloudflare Tunnel the tunnel daemon
     * connects from localhost, so production uses "loopback". Never "true" on a public port.
     */
    TRUST_PROXY: z.enum(['none', 'loopback']).default('none'),
    CORS_ORIGINS: csv,

    DATABASE_URL: z.url(),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
    REDIS_URL: z.url(),

    /** Base64 of an Ed25519 private key in PKCS#8 PEM form. Generate with `npm run keys:generate`. */
    JWT_PRIVATE_KEY: z.string().min(40),
    JWT_KEY_ID: z.string().regex(/^[A-Za-z0-9_-]{4,64}$/),
    /** During key rotation: the old public key (base64 SPKI PEM) and its id, still accepted for verification. */
    JWT_PREVIOUS_PUBLIC_KEY: z.string().optional(),
    JWT_PREVIOUS_KEY_ID: z.string().optional(),
    JWT_ISSUER: z.string().default('https://api.charge.pk'),
    JWT_AUDIENCE: z.string().default('charge-pk-app'),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(180).default(60),
    MAX_SESSIONS_PER_USER: z.coerce.number().int().min(1).max(50).default(10),

    OTP_HMAC_SECRET: z.string().min(32, 'OTP_HMAC_SECRET must be at least 32 characters'),
    /** 32 random bytes, base64. Encrypts sensitive fields at rest (hosts' payout account numbers). */
    DATA_ENCRYPTION_KEY: z
      .string()
      .refine((v) => Buffer.from(v, 'base64').length === 32, 'DATA_ENCRYPTION_KEY must be 32 bytes, base64 (npm run keys:generate)'),
    OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(10).max(600).default(60),
    OTP_MAX_PER_PHONE_PER_10_MIN: z.coerce.number().int().min(1).default(3),
    OTP_MAX_PER_PHONE_PER_DAY: z.coerce.number().int().min(1).default(10),
    OTP_MAX_PER_IP_PER_HOUR: z.coerce.number().int().min(1).default(10),
    OTP_MAX_FAILED_VERIFY_PER_IP_PER_HOUR: z.coerce.number().int().min(1).default(30),

    /** "console" prints codes to the server log and is refused in production. */
    SMS_PROVIDER: z.enum(['console']).default('console'),

    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(10).default(300),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production') {
      if (env.SMS_PROVIDER === 'console') {
        ctx.addIssue({ code: 'custom', path: ['SMS_PROVIDER'], message: 'console SMS is not allowed in production' });
      }
      if (/dev_only|changeme|example/i.test(env.OTP_HMAC_SECRET)) {
        ctx.addIssue({ code: 'custom', path: ['OTP_HMAC_SECRET'], message: 'looks like a placeholder secret' });
      }
      if (/dev_only/.test(env.DATABASE_URL) || /dev_only/.test(env.REDIS_URL)) {
        ctx.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'dev credentials in production' });
      }
    }
    if (Boolean(env.JWT_PREVIOUS_PUBLIC_KEY) !== Boolean(env.JWT_PREVIOUS_KEY_ID)) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_PREVIOUS_KEY_ID'],
        message: 'set both JWT_PREVIOUS_PUBLIC_KEY and JWT_PREVIOUS_KEY_ID, or neither',
      });
    }
  });

export type Config = z.infer<typeof EnvSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    // Print only variable names and reasons, never the values.
    const problems = result.error.issues.map((i) => `  - ${i.path.join('.') || '(env)'}: ${i.message}`);
    throw new Error(`Invalid configuration:\n${problems.join('\n')}`);
  }
  return result.data;
}
