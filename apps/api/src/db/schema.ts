import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  ACCESS_TYPES,
  AMENITIES,
  BOOKING_STATUSES,
  CHARGER_STATUSES,
  CITIES,
  CONNECTORS,
  CURRENT_TYPES,
  DISPUTE_REASONS,
  FILE_PURPOSES,
  HARDWARE_TYPES,
  NOTIFICATION_TYPES,
  PARKING_TYPES,
  PAYMENT_METHODS,
  PAYOUT_METHODS,
  PHASES,
  SUPPORT_TOPICS,
  type WeeklySchedule,
} from '@charge-pk/shared';

export const userRole = pgEnum('user_role', ['driver', 'host']);
/** Charge.pk staff permissions. Never settable through the API; granted with scripts/grant-staff.ts. */
export const staffRole = pgEnum('staff_role', ['reviewer', 'admin']);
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
    /**
     * E.164, always +92 followed by 10 digits. Unique among accounts that are not deleted
     * (users_phone_live_uq): a deleted account is kept for booking history, and its number
     * can sign up again as a new account.
     */
    phone: varchar('phone', { length: 16 }).notNull(),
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
    staffRole: staffRole('staff_role'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('users_phone_live_uq').on(t.phone).where(sql`${t.status} <> 'deleted'`),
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

/* ---------- Chargers ---------- */

export const chargerStatus = pgEnum('charger_status', CHARGER_STATUSES);
export const chargerCity = pgEnum('charger_city', CITIES);
export const connectorType = pgEnum('connector_type', CONNECTORS);
export const parkingType = pgEnum('parking_type', PARKING_TYPES);
export const hardwareType = pgEnum('hardware_type', HARDWARE_TYPES);
export const currentType = pgEnum('current_type', CURRENT_TYPES);
export const phaseType = pgEnum('phase_type', PHASES);
export const accessType = pgEnum('access_type', ACCESS_TYPES);
export const amenity = pgEnum('amenity', AMENITIES);

/** Reads PostGIS's EWKB hex for a point. */
function parseEwkbPoint(hex: string): { lat: number; lng: number } {
  const b = Buffer.from(hex, 'hex');
  const le = b.readUInt8(0) === 1;
  const type = le ? b.readUInt32LE(1) : b.readUInt32BE(1);
  if ((type & 0xff) !== 1) throw new Error('expected a point');
  const o = type & 0x20000000 ? 9 : 5; // skip the SRID when present
  return le ? { lng: b.readDoubleLE(o), lat: b.readDoubleLE(o + 8) } : { lng: b.readDoubleBE(o), lat: b.readDoubleBE(o + 8) };
}

/** A PostGIS geography point (WGS 84). Callers validate the numbers before they get here. */
const geographyPoint = customType<{ data: { lat: number; lng: number }; driverData: string }>({
  dataType: () => 'geography(Point,4326)',
  toDriver: (p) => `SRID=4326;POINT(${Number(p.lng)} ${Number(p.lat)})`,
  fromDriver: (hex) => parseEwkbPoint(hex),
});

/**
 * A host's charger listing. Drivers see it only once a reviewer approves it, and only ever
 * see `public_location`: a point 150 to 350 m from the charger, chosen once and stored, so
 * repeated requests cannot average it out. The street, house number, exact location and
 * access instructions are for the owner, reviewers and (later) drivers with a confirmed booking.
 */
export const chargers = pgTable(
  'chargers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    hostId: uuid('host_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    status: chargerStatus('status').notNull().default('submitted'),
    name: varchar('name', { length: 80 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    // Where
    city: chargerCity('city').notNull(),
    area: varchar('area', { length: 80 }).notNull(),
    street: varchar('street', { length: 120 }).notNull(),
    houseNo: varchar('house_no', { length: 40 }).notNull(),
    location: geographyPoint('location').notNull(),
    publicLocation: geographyPoint('public_location').notNull(),
    parkingType: parkingType('parking_type').notNull(),
    accessInstructions: varchar('access_instructions', { length: 1000 }).notNull().default(''),
    accessType: accessType('access_type').notNull(),
    isGatedCommunity: boolean('is_gated_community').notNull(),
    // Hardware
    brand: varchar('brand', { length: 60 }).notNull(),
    model: varchar('model', { length: 60 }).notNull(),
    hardwareType: hardwareType('hardware_type').notNull(),
    currentType: currentType('current_type').notNull(),
    connectors: connectorType('connectors').array().notNull(),
    powerKw: doublePrecision('power_kw').notNull(),
    phase: phaseType('phase').notNull(),
    cableTethered: boolean('cable_tethered').notNull(),
    ocppSmart: boolean('ocpp_smart').notNull(),
    // Energy and safety
    isSolar: boolean('is_solar').notNull(),
    solarCapacityKw: doublePrecision('solar_capacity_kw'),
    hasBackupPower: boolean('has_backup_power').notNull(),
    earthingConfirmed: boolean('earthing_confirmed').notNull(),
    breakerConfirmed: boolean('breaker_confirmed').notNull(),
    safetyAcknowledged: boolean('safety_acknowledged').notNull(),
    electricianInstalled: boolean('electrician_installed').notNull(),
    // Pricing, in paisa
    energyPerKwhPaisa: integer('energy_per_kwh_paisa').notNull(),
    parkingPerHourPaisa: integer('parking_per_hour_paisa').notNull(),
    overstayPerHourPaisa: integer('overstay_per_hour_paisa').notNull(),
    minBookingMinutes: integer('min_booking_minutes').notNull(),
    // Availability
    schedule: jsonb('schedule').$type<WeeklySchedule>().notNull(),
    instantBook: boolean('instant_book').notNull(),
    bufferMinutes: integer('buffer_minutes').notNull(),
    paused: boolean('paused').notNull().default(false),
    amenities: amenity('amenities').array().notNull().default(sql`'{}'::amenity[]`),
    houseRules: text('house_rules').array().notNull().default(sql`'{}'::text[]`),
    photoIds: uuid('photo_ids').array().notNull().default(sql`'{}'::uuid[]`),
    /** Ids of the host's verification documents (files with purpose kyc_document). */
    documents: jsonb('documents').$type<Record<string, string>>().notNull().default({}),
    // Kept in step with `reviews` in the same transaction, so search can sort and show ratings cheaply.
    ratingSum: integer('rating_sum').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    // Review
    reviewNotes: jsonb('review_notes').$type<Record<string, string>>(),
    reviewMessage: varchar('review_message', { length: 1000 }),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('chargers_host_idx').on(t.hostId).where(sql`${t.archivedAt} is null`),
    index('chargers_review_queue_idx').on(t.status, t.submittedAt).where(sql`${t.archivedAt} is null`),
    // Nearby search only ever looks at live listings.
    index('chargers_live_public_location_gix')
      .using('gist', t.publicLocation)
      .where(sql`${t.status} = 'approved' and ${t.archivedAt} is null`),
    check('chargers_power', sql`${t.powerKw} between 1 and 400`),
    check('chargers_connectors', sql`cardinality(${t.connectors}) between 1 and 5`),
    check('chargers_solar', sql`(${t.isSolar} and ${t.solarCapacityKw} > 0) or (not ${t.isSolar} and ${t.solarCapacityKw} is null)`),
    check(
      'chargers_prices',
      sql`${t.energyPerKwhPaisa} between 2000 and 25000 and ${t.parkingPerHourPaisa} between 5000 and 100000 and ${t.overstayPerHourPaisa} between 0 and 50000`
    ),
    check('chargers_booking_rules', sql`${t.minBookingMinutes} between 30 and 480 and ${t.bufferMinutes} between 0 and 120`),
    check('chargers_safety', sql`${t.earthingConfirmed} and ${t.breakerConfirmed} and ${t.safetyAcknowledged}`),
  ]
);

/** Days a host has closed their charger (holidays, travel). */
export const chargerBlockedDates = pgTable(
  'charger_blocked_dates',
  {
    chargerId: uuid('charger_id')
      .notNull()
      .references(() => chargers.id, { onDelete: 'cascade' }),
    day: date('day', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.chargerId, t.day] })]
);

/* ---------- Files ---------- */

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });
export const filePurpose = pgEnum('file_purpose', FILE_PURPOSES);

/**
 * Uploaded images, stored in Postgres for now (free and behind the API's access checks).
 * Listing photos and avatars are served to signed-in users by their unguessable id;
 * verification documents only to their owner and staff. Can move to object storage later.
 */
export const files = pgTable(
  'files',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    purpose: filePurpose('purpose').notNull(),
    contentType: varchar('content_type', { length: 32 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    data: bytea('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('files_owner_idx').on(t.ownerId, t.createdAt), check('files_size', sql`${t.sizeBytes} between 1 and 2097152`)]
);

/* ---------- Vehicles ---------- */

export const vehicles = pgTable(
  'vehicles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    make: varchar('make', { length: 40 }).notNull(),
    model: varchar('model', { length: 60 }).notNull(),
    batteryKwh: doublePrecision('battery_kwh').notNull(),
    connector: connectorType('connector').notNull(),
    plateNumber: varchar('plate_number', { length: 16 }).notNull(),
    rangeKm: integer('range_km').notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    // Removed vehicles are kept for the bookings that used them.
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('vehicles_plate_per_user_uq').on(t.userId, t.plateNumber).where(sql`${t.deletedAt} is null`),
    uniqueIndex('vehicles_one_default_uq').on(t.userId).where(sql`${t.isDefault} and ${t.deletedAt} is null`),
    check('vehicles_battery', sql`${t.batteryKwh} between 5 and 250`),
  ]
);

/* ---------- Bookings ---------- */

export const bookingStatus = pgEnum('booking_status', BOOKING_STATUSES);
export const paymentMethod = pgEnum('payment_method', PAYMENT_METHODS);
export const bookingParty = pgEnum('booking_party', ['driver', 'host']);

/**
 * A driver's booking of a charger. Prices are copied from the listing when booked, so later
 * price changes never affect it. A database exclusion constraint (migration 0005) stops two
 * live bookings from overlapping on one charger, including the host's buffer.
 */
export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    chargerId: uuid('charger_id')
      .notNull()
      .references(() => chargers.id, { onDelete: 'restrict' }),
    driverId: uuid('driver_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    hostId: uuid('host_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    status: bookingStatus('status').notNull(),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    /** endAt plus the host's buffer: the charger is taken until then. */
    blockEndAt: timestamp('block_end_at', { withTimezone: true }).notNull(),
    // Prices at the time of booking
    energyPerKwhPaisa: integer('energy_per_kwh_paisa').notNull(),
    parkingPerHourPaisa: integer('parking_per_hour_paisa').notNull(),
    overstayPerHourPaisa: integer('overstay_per_hour_paisa').notNull(),
    commissionBps: integer('commission_bps').notNull(),
    estimatedKwh: doublePrecision('estimated_kwh').notNull(),
    estimateTotalPaisa: integer('estimate_total_paisa').notNull(),
    // Session (meter readings) and final bill
    startMeterKwh: doublePrecision('start_meter_kwh'),
    endMeterKwh: doublePrecision('end_meter_kwh'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    startedBy: uuid('started_by').references(() => users.id),
    endedBy: uuid('ended_by').references(() => users.id),
    energyKwh: doublePrecision('energy_kwh'),
    /** More energy than the charger could deliver between the readings: these readings never stand automatically. */
    readingsUnusual: boolean('readings_unusual').notNull().default(false),
    /** Set when the other side (or a Charge.pk admin) confirms the readings. */
    readingsConfirmedAt: timestamp('readings_confirmed_at', { withTimezone: true }),
    readingsConfirmedBy: uuid('readings_confirmed_by').references(() => users.id),
    bayPaisa: integer('bay_paisa'),
    energyPaisa: integer('energy_paisa'),
    overstayPaisa: integer('overstay_paisa'),
    totalPaisa: integer('total_paisa'),
    commissionPaisa: integer('commission_paisa'),
    hostPaisa: integer('host_paisa'),
    paymentMethod: paymentMethod('payment_method').notNull(),
    // Decisions
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    rejectReason: varchar('reject_reason', { length: 500 }),
    cancelledBy: bookingParty('cancelled_by'),
    cancelReason: varchar('cancel_reason', { length: 500 }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    refundPaisa: integer('refund_paisa'),
    ...timestamps,
  },
  (t) => [
    index('bookings_driver_idx').on(t.driverId, t.startAt),
    index('bookings_host_idx').on(t.hostId, t.startAt),
    index('bookings_charger_idx').on(t.chargerId, t.startAt),
    index('bookings_pending_start_idx').on(t.startAt).where(sql`${t.status} in ('pending', 'approved')`),
    check('bookings_times', sql`${t.startAt} < ${t.endAt} and ${t.endAt} <= ${t.blockEndAt}`),
    check('bookings_meter', sql`${t.endMeterKwh} is null or ${t.endMeterKwh} >= ${t.startMeterKwh}`),
  ]
);

/** One review per completed booking, by its driver. */
export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    chargerId: uuid('charger_id')
      .notNull()
      .references(() => chargers.id, { onDelete: 'cascade' }),
    driverId: uuid('driver_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: varchar('comment', { length: 1000 }).notNull().default(''),
    hostReply: varchar('host_reply', { length: 500 }),
    repliedAt: timestamp('replied_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('reviews_charger_idx').on(t.chargerId, t.createdAt), check('reviews_rating', sql`${t.rating} between 1 and 5`)]
);

/** Messages between a booking's driver and host. */
export const bookingMessages = pgTable(
  'booking_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: varchar('body', { length: 1000 }).notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('booking_messages_booking_idx').on(t.bookingId, t.createdAt)]
);

export const disputeReason = pgEnum('dispute_reason', DISPUTE_REASONS);
export const disputeStatus = pgEnum('dispute_status', ['submitted', 'under_review', 'resolved', 'rejected']);

export const disputes = pgTable(
  'disputes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    openedBy: uuid('opened_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: disputeReason('reason').notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    photoIds: uuid('photo_ids').array().notNull().default(sql`'{}'::uuid[]`),
    status: disputeStatus('status').notNull().default('submitted'),
    resolutionNote: varchar('resolution_note', { length: 1000 }),
    ...timestamps,
  },
  (t) => [index('disputes_opened_by_idx').on(t.openedBy, t.createdAt), index('disputes_booking_idx').on(t.bookingId)]
);

/** A driver's report about a listing itself (wrong place, unsafe, fake), with or without a booking. */
export const listingReports = pgTable(
  'listing_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    chargerId: uuid('charger_id')
      .notNull()
      .references(() => chargers.id, { onDelete: 'cascade' }),
    reportedBy: uuid('reported_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: disputeReason('reason').notNull(),
    details: varchar('details', { length: 1000 }).notNull(),
    status: disputeStatus('status').notNull().default('submitted'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // One open report per person per listing: repeating it does not pile up.
  (t) => [uniqueIndex('listing_reports_open_uq').on(t.chargerId, t.reportedBy).where(sql`${t.status} in ('submitted', 'under_review')`)]
);

export const supportTopic = pgEnum('support_topic', SUPPORT_TOPICS);

/** Messages to the support team, including account deletion requests. */
export const supportRequests = pgTable(
  'support_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    topic: supportTopic('topic').notNull(),
    details: varchar('details', { length: 2000 }).notNull(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    status: disputeStatus('status').notNull().default('submitted'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('support_requests_user_idx').on(t.userId, t.createdAt), index('support_requests_open_idx').on(t.status, t.createdAt)]
);

export const notificationType = pgEnum('notification_type', NOTIFICATION_TYPES);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: notificationType('type').notNull(),
    title: varchar('title', { length: 120 }).notNull(),
    body: varchar('body', { length: 500 }).notNull(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'cascade' }),
    chargerId: uuid('charger_id').references(() => chargers.id, { onDelete: 'cascade' }),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)]
);

/* ---------- Host payouts ---------- */

export const payoutMethod = pgEnum('payout_method', PAYOUT_METHODS);
export const payoutStatus = pgEnum('payout_status', ['requested', 'processing', 'paid', 'rejected']);

/** Where a host's money goes. The account number is encrypted (AES-256-GCM, DATA_ENCRYPTION_KEY). */
export const payoutAccounts = pgTable('payout_accounts', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  method: payoutMethod('method').notNull(),
  accountTitle: varchar('account_title', { length: 80 }).notNull(),
  accountNumberEnc: text('account_number_enc').notNull(),
  accountNumberLast4: varchar('account_number_last4', { length: 4 }).notNull(),
  bankName: varchar('bank_name', { length: 60 }),
  ...timestamps,
});

export const payouts = pgTable(
  'payouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    hostId: uuid('host_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    amountPaisa: integer('amount_paisa').notNull(),
    status: payoutStatus('status').notNull().default('requested'),
    method: payoutMethod('method').notNull(),
    accountNumberLast4: varchar('account_number_last4', { length: 4 }).notNull(),
    reference: varchar('reference', { length: 64 }),
    settledAt: timestamp('settled_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('payouts_host_idx').on(t.hostId, t.createdAt), check('payouts_amount', sql`${t.amountPaisa} > 0`)]
);

export type User = typeof users.$inferSelect;
export type Charger = typeof chargers.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type NewCharger = typeof chargers.$inferInsert;
export type AuthSession = typeof authSessions.$inferSelect;
