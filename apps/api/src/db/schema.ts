import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const userRole = pgEnum('user_role', ['driver', 'host']);
export const userStatus = pgEnum('user_status', ['active', 'suspended', 'deleted']);
export const language = pgEnum('language', ['en', 'ur']);
export const devicePlatform = pgEnum('device_platform', ['ios', 'android', 'web']);

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** E.164, always +92 followed by 10 digits. */
    phone: varchar('phone', { length: 16 }).notNull().unique(),
    name: varchar('name', { length: 80 }).notNull().default(''),
    email: varchar('email', { length: 254 }),
    city: varchar('city', { length: 60 }),
    avatarUrl: text('avatar_url'),
    language: language('language').notNull().default('en'),
    roles: userRole('roles')
      .array()
      .notNull()
      .default(sql`'{driver}'::user_role[]`),
    activeRole: userRole('active_role').notNull().default('driver'),
    status: userStatus('status').notNull().default('active'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('users_phone_e164', sql`${t.phone} ~ '^\\+923[0-9]{9}$'`),
    check('users_active_role_in_roles', sql`${t.activeRole} = ANY(${t.roles})`),
    check('users_roles_not_empty', sql`cardinality(${t.roles}) between 1 and 2`),
  ]
);

/** One row per signed-in device. Revoking a session signs that device out. */
export const authSessions = pgTable(
  'auth_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: varchar('device_id', { length: 128 }).notNull(),
    deviceName: varchar('device_name', { length: 100 }).notNull(),
    platform: devicePlatform('platform').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastIp: varchar('last_ip', { length: 64 }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokeReason: varchar('revoke_reason', { length: 40 }),
  },
  (t) => [index('auth_sessions_user_idx').on(t.userId, t.revokedAt)]
);

/**
 * Refresh tokens are stored only as SHA-256 hashes. Each is single-use: using it issues
 * a new one. Presenting an already-used token means it was stolen, so the whole session is revoked.
 */
export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => authSessions.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
  },
  (t) => [index('refresh_tokens_session_idx').on(t.sessionId)]
);

/**
 * Append-only record of security-relevant actions. A database trigger blocks UPDATE,
 * DELETE and TRUNCATE, and the app's database role is not granted those privileges either.
 */
export const auditLog = pgTable(
  'audit_log',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
    actorType: varchar('actor_type', { length: 16 }).notNull(),
    actorId: uuid('actor_id'),
    action: varchar('action', { length: 64 }).notNull(),
    targetType: varchar('target_type', { length: 32 }),
    targetId: varchar('target_id', { length: 64 }),
    ip: varchar('ip', { length: 64 }),
    requestId: varchar('request_id', { length: 64 }),
    metadata: jsonb('metadata').notNull().default({}),
  },
  (t) => [
    index('audit_log_actor_idx').on(t.actorId, t.occurredAt),
    index('audit_log_target_idx').on(t.targetType, t.targetId),
  ]
);

export type User = typeof users.$inferSelect;
export type AuthSession = typeof authSessions.$inferSelect;
