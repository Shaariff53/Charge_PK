import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyError, type FastifyInstance, type FastifyServerOptions } from 'fastify';
import type { Redis } from 'ioredis';
import type { ApiError } from '@charge-pk/shared';
import type { Config } from './config';
import type { Database } from './db/client';
import { AppError } from './lib/errors';
import { adminChargerRoutes } from './modules/admin/admin-chargers.routes';
import { adminOpsRoutes } from './modules/admin/admin-ops.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { OtpService } from './modules/auth/otp.service';
import { ConsoleSmsProvider, type SmsProvider } from './modules/auth/sms';
import { TokenService } from './modules/auth/token.service';
import { bookingRoutes } from './modules/bookings/bookings.routes';
import { chargerRoutes } from './modules/chargers/chargers.routes';
import { disputeRoutes } from './modules/disputes/disputes.routes';
import { fileRoutes } from './modules/files/files.routes';
import { notificationRoutes } from './modules/notifications/notifications';
import { payoutRoutes } from './modules/payouts/payouts.routes';
import { vehicleRoutes } from './modules/vehicles/vehicles.routes';
import { healthRoutes } from './modules/health/health.routes';
import { userRoutes } from './modules/users/users.routes';
import { makeAuthenticate } from './plugins/authenticate';

export interface AppDeps {
  config: Config;
  db: Database;
  redis: Redis;
  /** Defaults to the provider named in config. Tests pass a capturing provider. */
  sms?: SmsProvider;
  logger?: FastifyServerOptions['logger'];
}

/** Log redaction: these never reach log storage, even if a future log line includes them. */
const REDACT = [
  'req.headers.authorization',
  'req.headers.cookie',
  '*.accessToken',
  '*.refreshToken',
  '*.code',
  '*.password',
  '*.otp',
];

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const { config, db, redis } = deps;

  const app = Fastify({
    logger: deps.logger ?? { level: config.LOG_LEVEL, redact: { paths: REDACT, censor: '[redacted]' } },
    trustProxy: config.TRUST_PROXY === 'loopback' ? 'loopback' : false,
    bodyLimit: 64 * 1024,
    connectionTimeout: 30_000,
    requestTimeout: 15_000,
    // Never trust a request id sent by the client.
    requestIdHeader: false,
    genReqId: () => randomUUID(),
    routerOptions: { maxParamLength: 200 },
  });

  app.addHook('onSend', async (req, reply) => {
    reply.header('x-request-id', req.id);
    // Responses carry personal data (addresses, phone numbers, payout accounts): never cached by a
    // browser or proxy unless a route says otherwise (public listing photos do).
    if (!reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store');
  });

  await app.register(helmet, { global: true });
  await app.register(cors, {
    // Mobile apps send no Origin header and are unaffected; browsers are limited to this list.
    origin: config.CORS_ORIGINS.length > 0 ? config.CORS_ORIGINS : false,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['authorization', 'content-type'],
    exposedHeaders: ['x-request-id', 'retry-after'],
    maxAge: 600,
  });
  await app.register(rateLimit, {
    global: true,
    max: config.RATE_LIMIT_PER_MINUTE,
    timeWindow: '1 minute',
    redis,
    nameSpace: 'rl:http:',
    keyGenerator: (req) => req.ip,
    errorResponseBuilder: (_req, ctx) => {
      const seconds = Math.max(Math.ceil(ctx.ttl / 1000), 1);
      return new AppError(429, 'rate_limited', 'Too many requests. Please wait and try again.', {
        retryAfterSeconds: seconds,
      });
    },
  });

  app.setNotFoundHandler((req, reply) => {
    const body: ApiError = { error: { code: 'not_found', message: 'Not found.', requestId: req.id } };
    return reply.status(404).send(body);
  });

  app.setErrorHandler((err: FastifyError | AppError, req, reply) => {
    if (err instanceof AppError) {
      if (err.headers) reply.headers(err.headers);
      const body: ApiError = {
        error: { code: err.code, message: err.message, requestId: req.id, ...(err.details ? { details: err.details } : {}) },
      };
      if (err.statusCode >= 500) req.log.error({ err }, err.message);
      return reply.status(err.statusCode).send(body);
    }

    // Errors Fastify raises for bad requests (malformed JSON, wrong content type, body too big).
    const status = typeof err.statusCode === 'number' ? err.statusCode : 500;
    if (status >= 400 && status < 500) {
      const body: ApiError = { error: { code: err.code?.toLowerCase() ?? 'bad_request', message: 'The request was not valid.', requestId: req.id } };
      return reply.status(status).send(body);
    }

    // Anything else is a bug: full details in the log, nothing internal to the client.
    req.log.error({ err }, 'unhandled error');
    const body: ApiError = { error: { code: 'internal_error', message: 'Something went wrong. Please try again.', requestId: req.id } };
    return reply.status(500).send(body);
  });

  const sms = deps.sms ?? new ConsoleSmsProvider(app.log);
  const tokens = new TokenService(db, redis, config);
  const otp = new OtpService(redis, sms, config, app.log);
  const authenticate = makeAuthenticate(tokens);

  await app.register(healthRoutes, { db, redis });
  await app.register(authRoutes, { db, otp, tokens, authenticate });
  await app.register(userRoutes, { db, tokens, authenticate });
  await app.register(chargerRoutes, { db, redis, authenticate });
  await app.register(adminChargerRoutes, { db, authenticate });
  await app.register(adminOpsRoutes, { db, config, tokens, authenticate });
  await app.register(fileRoutes, { db, redis, authenticate });
  await app.register(vehicleRoutes, { db, authenticate });
  await app.register(bookingRoutes, { db, authenticate });
  await app.register(disputeRoutes, { db, redis, authenticate });
  await app.register(notificationRoutes, { db, authenticate });
  await app.register(payoutRoutes, { db, config, authenticate });

  return app;
}
