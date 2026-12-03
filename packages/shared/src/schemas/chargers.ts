import { z } from 'zod';

/**
 * Charger listings: what a host submits, what drivers can search and see, and what the
 * owner and reviewers see. Money is integer paisa. Request bodies are strict (unknown
 * fields are a 400), so a client cannot set status, owner or review fields.
 *
 * Privacy: drivers only ever get `approxLocation`, a stored point 150 to 350 m from the
 * charger, plus the city and area. The street, house number, exact point and access
 * instructions are only in the owner's and reviewers' views.
 */

export const CITIES = ['Lahore', 'Islamabad', 'Rawalpindi', 'Karachi', 'Faisalabad', 'Multan', 'Peshawar', 'M-2 Corridor'] as const;
export const City = z.enum(CITIES);
export type City = z.infer<typeof City>;

export const CONNECTORS = ['type2', 'ccs2', 'gbt', 'pk3pin', 'chademo'] as const;
export const Connector = z.enum(CONNECTORS);
export type Connector = z.infer<typeof Connector>;
export const CONNECTOR_LABELS: Record<Connector, string> = {
  type2: 'Type 2',
  ccs2: 'CCS 2',
  gbt: 'GB/T',
  pk3pin: '3-Pin UK/PK',
  chademo: 'CHAdeMO',
};

export const PARKING_TYPES = ['driveway', 'garage', 'street', 'shared'] as const;
export const HARDWARE_TYPES = ['wallbox', 'portable', 'dc_fast'] as const;
export const CURRENT_TYPES = ['AC', 'DC'] as const;
export const PHASES = ['single', 'three'] as const;
export const ACCESS_TYPES = ['24_7', 'restricted'] as const;
export const AMENITIES = ['chai', 'wifi', 'prayer_room', 'restroom'] as const;
export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** Review states. A listing is visible to drivers only when `approved`. */
export const CHARGER_STATUSES = ['submitted', 'approved', 'changes_requested', 'rejected', 'suspended'] as const;
export const ChargerStatus = z.enum(CHARGER_STATUSES);
export type ChargerStatus = z.infer<typeof ChargerStatus>;

/** Pakistan's bounding box. A listing outside it is a mistake or abuse. */
export const PK_BOUNDS = { minLat: 23.6, maxLat: 37.1, minLng: 60.8, maxLng: 77.9 } as const;
export const LatLng = z.strictObject({
  lat: z.number().min(PK_BOUNDS.minLat).max(PK_BOUNDS.maxLat),
  lng: z.number().min(PK_BOUNDS.minLng).max(PK_BOUNDS.maxLng),
});
export type LatLng = z.infer<typeof LatLng>;

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM');
export const DaySchedule = z
  .strictObject({ enabled: z.boolean(), start: Time, end: Time })
  .refine((d) => !d.enabled || d.start < d.end, { message: 'The closing time must be after the opening time', path: ['end'] });
export type DaySchedule = z.infer<typeof DaySchedule>;
export const WeeklySchedule = z
  .strictObject(Object.fromEntries(WEEKDAYS.map((d) => [d, DaySchedule])) as Record<Weekday, typeof DaySchedule>)
  .refine((s) => WEEKDAYS.some((d) => s[d].enabled), { message: 'Open on at least one day' });
export type WeeklySchedule = z.infer<typeof WeeklySchedule>;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const paisa = (min: number, max: number) => z.number().int().min(min).max(max);

export const ChargerPricing = z.strictObject({
  /** Rs 20 to Rs 250 per kWh. */
  energyPerKwhPaisa: paisa(2_000, 25_000),
  /** Rs 50 to Rs 1,000 per hour for the bay. */
  parkingPerHourPaisa: paisa(5_000, 100_000),
  /** Rs 0 to Rs 500 per hour after the booking ends while the car is still plugged in. */
  overstayPerHourPaisa: paisa(0, 50_000),
  minBookingMinutes: z.number().int().min(30).max(480).multipleOf(30),
});
export type ChargerPricing = z.infer<typeof ChargerPricing>;

/** The host confirms these before a listing can be submitted. */
export const SafetyConfirmations = z.strictObject({
  earthingConfirmed: z.literal(true, { error: 'Confirm the charger is earthed' }),
  breakerConfirmed: z.literal(true, { error: 'Confirm the charger has its own breaker' }),
  safetyAcknowledged: z.literal(true, { error: 'Accept the safety terms' }),
  electricianInstalled: z.boolean(),
});

/** The host's identity and property documents, as ids of files uploaded with purpose kyc_document. */
export const VerificationDocuments = z.strictObject({
  cnicFront: z.uuid(),
  cnicBack: z.uuid(),
  utilityBill: z.uuid(),
  selfie: z.uuid().optional(),
  landlordNoc: z.uuid().optional(),
  chargerNameplatePhoto: z.uuid().optional(),
  breakerPhoto: z.uuid().optional(),
});
export type VerificationDocuments = z.infer<typeof VerificationDocuments>;
export const DOCUMENT_KEYS = ['cnicFront', 'cnicBack', 'utilityBill', 'selfie', 'landlordNoc', 'chargerNameplatePhoto', 'breakerPhoto'] as const;

/** Fields that define what and where the charger is. Locked once a listing is approved. */
const listingShape = {
  name: text(3, 80),
  city: City,
  area: text(2, 80),
  street: text(2, 120),
  houseNo: text(1, 40),
  location: LatLng,
  accessType: z.enum(ACCESS_TYPES),
  isGatedCommunity: z.boolean(),
  brand: text(1, 60),
  model: text(1, 60),
  hardwareType: z.enum(HARDWARE_TYPES),
  currentType: z.enum(CURRENT_TYPES),
  connectors: z.array(Connector).min(1).max(CONNECTORS.length),
  powerKw: z.number().min(1).max(400),
  phase: z.enum(PHASES),
  cableTethered: z.boolean(),
  ocppSmart: z.boolean(),
  isSolar: z.boolean(),
  solarCapacityKw: z.number().min(0.5).max(1000).nullable(),
  hasBackupPower: z.boolean(),
  safety: SafetyConfirmations,
  /** Uploaded files (purpose kyc_document) that reviewers check. Never shown to drivers. */
  documents: VerificationDocuments,
};

/** Fields a host can change at any time, even on a live listing. */
const operationalShape = {
  description: text(10, 2000),
  parkingType: z.enum(PARKING_TYPES),
  accessInstructions: z.string().trim().max(1000),
  pricing: ChargerPricing,
  schedule: WeeklySchedule,
  instantBook: z.boolean(),
  bufferMinutes: z.number().int().min(0).max(120),
  amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length),
  houseRules: z.array(text(1, 140)).max(10),
  /** Uploaded files (purpose charger_photo), in display order. */
  photoIds: z.array(z.uuid()).max(8),
};

export const LISTING_FIELDS = Object.keys(listingShape) as (keyof typeof listingShape)[];
export const OPERATIONAL_FIELDS = [...(Object.keys(operationalShape) as (keyof typeof operationalShape)[]), 'paused'] as const;

/** City centres and how far a listing may be from one (the M-2 corridor is a road, not a city). */
export const CITY_AREAS: Partial<Record<City, { lat: number; lng: number; radiusKm: number }>> = {
  Lahore: { lat: 31.5204, lng: 74.3587, radiusKm: 45 },
  Karachi: { lat: 24.8607, lng: 67.0011, radiusKm: 60 },
  Islamabad: { lat: 33.6844, lng: 73.0479, radiusKm: 35 },
  Rawalpindi: { lat: 33.5651, lng: 73.0169, radiusKm: 30 },
  Faisalabad: { lat: 31.418, lng: 73.0791, radiusKm: 35 },
  Multan: { lat: 30.1575, lng: 71.5249, radiusKm: 35 },
  Peshawar: { lat: 34.0151, lng: 71.5249, radiusKm: 35 },
};

function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

type ListingLike = {
  city?: City;
  location?: { lat: number; lng: number };
  hardwareType?: (typeof HARDWARE_TYPES)[number];
  currentType?: (typeof CURRENT_TYPES)[number];
  phase?: (typeof PHASES)[number];
  powerKw?: number;
  connectors?: Connector[];
  isSolar?: boolean;
  solarCapacityKw?: number | null;
};

/**
 * Checks across fields, so specs that cannot exist are caught before review. Exported so the
 * server can re-check a listing after merging a partial update into it.
 */
export function chargerSpecIssues(v: ListingLike): { path: string; message: string }[] {
  const issues: { path: string; message: string }[] = [];
  const issue = (path: string, message: string) => issues.push({ path, message });
  if (v.connectors && new Set(v.connectors).size !== v.connectors.length) issue('connectors', 'List each connector once');
  if (v.hardwareType && v.currentType) {
    if (v.hardwareType === 'dc_fast' && v.currentType !== 'DC') issue('currentType', 'A DC fast charger supplies DC');
    if (v.hardwareType !== 'dc_fast' && v.currentType !== 'AC') issue('currentType', 'Wallbox and portable chargers supply AC');
  }
  if (v.currentType === 'AC' && v.powerKw !== undefined) {
    if (v.powerKw > 22) issue('powerKw', 'AC chargers deliver at most 22 kW');
    if (v.phase === 'single' && v.powerKw > 7.4) issue('powerKw', 'Single-phase chargers deliver at most 7.4 kW');
  }
  if (v.currentType === 'DC' && v.powerKw !== undefined && v.powerKw < 15) issue('powerKw', 'DC fast chargers deliver at least 15 kW');
  if (v.isSolar === false && v.solarCapacityKw != null) issue('solarCapacityKw', 'Only for solar-powered chargers');
  if (v.isSolar === true && v.solarCapacityKw === null) issue('solarCapacityKw', 'Enter your solar capacity');
  // The map location has to be in the city the listing says it is in.
  const area = v.city ? CITY_AREAS[v.city] : undefined;
  if (area && v.location && kmBetween(area, v.location) > area.radiusKm) issue('location', `This map location is not in ${v.city}. Check the city or the location.`);
  return issues;
}

const checkSpecs = (v: ListingLike, ctx: z.RefinementCtx) => {
  for (const i of chargerSpecIssues(v)) ctx.addIssue({ code: 'custom', path: [i.path], message: i.message });
};

export const CreateChargerBody = z
  .strictObject({
    ...listingShape,
    ...operationalShape,
    accessInstructions: operationalShape.accessInstructions.default(''),
    amenities: operationalShape.amenities.default([]),
    houseRules: operationalShape.houseRules.default([]),
    photoIds: operationalShape.photoIds.default([]),
  })
  .superRefine(checkSpecs);
export type CreateChargerBody = z.input<typeof CreateChargerBody>;
export type CreateChargerInput = z.output<typeof CreateChargerBody>;

/** Any subset of fields. The server decides which ones the listing's status allows. */
export const UpdateChargerBody = z
  .strictObject({
    ...listingShape,
    ...operationalShape,
    /** The host takes the listing off for now (it shows as unavailable). */
    paused: z.boolean(),
  })
  .partial()
  .superRefine(checkSpecs)
  .refine((b) => Object.keys(b).length > 0, { message: 'Nothing to change' });
export type UpdateChargerBody = z.input<typeof UpdateChargerBody>;
export type UpdateChargerInput = z.output<typeof UpdateChargerBody>;

/* ---------- Search ---------- */

const flag = z.enum(['true', 'false']).transform((v) => v === 'true');
export const SearchChargersQuery = z
  .strictObject({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(1).max(500).default(25),
    city: City.optional(),
    connector: Connector.optional(),
    minPowerKw: z.coerce.number().min(0).max(400).optional(),
    maxEnergyPerKwhPaisa: z.coerce.number().int().min(0).optional(),
    solar: flag.optional(),
    availableOnly: flag.optional(),
    instantBook: flag.optional(),
    q: z.string().trim().min(1).max(60).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).max(1000).default(0),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), { message: 'Send lat and lng together', path: ['lng'] });
export type SearchChargersQuery = z.input<typeof SearchChargersQuery>;

/* ---------- Responses ---------- */

export const ChargerHostDto = z.object({
  id: z.uuid(),
  /** First name and last initial, e.g. "Hamza K.". */
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  memberSince: z.string(),
});
export type ChargerHostDto = z.infer<typeof ChargerHostDto>;

/** A search result. */
export const ChargerSummaryDto = z.object({
  id: z.uuid(),
  name: z.string(),
  city: City,
  area: z.string(),
  approxLocation: z.object({ lat: z.number(), lng: z.number() }),
  /** From the search point to the approximate location; null when the search had no point. */
  distanceKm: z.number().nullable(),
  connectors: z.array(Connector),
  powerKw: z.number(),
  currentType: z.enum(CURRENT_TYPES),
  pricing: ChargerPricing,
  isSolar: z.boolean(),
  instantBook: z.boolean(),
  /** False while the host has paused the listing. */
  available: z.boolean(),
  accessType: z.enum(ACCESS_TYPES),
  amenities: z.array(z.enum(AMENITIES)),
  rating: z.number().nullable(),
  reviewCount: z.number().int(),
  photos: z.array(z.string()),
  host: ChargerHostDto,
});
export type ChargerSummaryDto = z.infer<typeof ChargerSummaryDto>;

export const SearchChargersResponse = z.object({
  chargers: z.array(ChargerSummaryDto),
  /** Pass as `offset` for the next page; null on the last page. */
  nextOffset: z.number().int().nullable(),
});
export type SearchChargersResponse = z.infer<typeof SearchChargersResponse>;

/** A driver's review, as shown on a charger's page. */
export const ChargerReviewDto = z.object({
  id: z.uuid(),
  authorName: z.string(),
  rating: z.number().int(),
  comment: z.string(),
  vehicle: z.string(),
  hostReply: z.string().nullable(),
  createdAt: z.string(),
});
export type ChargerReviewDto = z.infer<typeof ChargerReviewDto>;

/** What any signed-in driver sees on a charger's page. */
export const ChargerDetailDto = ChargerSummaryDto.extend({
  description: z.string(),
  parkingType: z.enum(PARKING_TYPES),
  isGatedCommunity: z.boolean(),
  brand: z.string(),
  model: z.string(),
  hardwareType: z.enum(HARDWARE_TYPES),
  phase: z.enum(PHASES),
  cableTethered: z.boolean(),
  ocppSmart: z.boolean(),
  solarCapacityKw: z.number().nullable(),
  hasBackupPower: z.boolean(),
  schedule: WeeklySchedule,
  bufferMinutes: z.number().int(),
  houseRules: z.array(z.string()),
  /** Dates from today on that the host has closed (YYYY-MM-DD). */
  blockedDates: z.array(z.string()),
  /** The latest reviews from drivers who charged here. */
  reviews: z.array(ChargerReviewDto),
  createdAt: z.string(),
});
export type ChargerDetailDto = z.infer<typeof ChargerDetailDto>;

/** The owner's (and reviewers') view: everything, including the private address and review state. */
export const HostChargerDto = ChargerDetailDto.extend({
  status: ChargerStatus,
  paused: z.boolean(),
  street: z.string(),
  houseNo: z.string(),
  location: z.object({ lat: z.number(), lng: z.number() }),
  accessInstructions: z.string(),
  safety: z.object({
    earthingConfirmed: z.boolean(),
    breakerConfirmed: z.boolean(),
    safetyAcknowledged: z.boolean(),
    electricianInstalled: z.boolean(),
  }),
  /** Reviewer feedback per field, when changes were requested or the listing was rejected. */
  /** Which documents are on file (ids only; reviewers open them through the files API). */
  documents: z.record(z.string(), z.uuid()),
  photoIds: z.array(z.uuid()),
  reviewNotes: z.record(z.string(), z.string()).nullable(),
  reviewMessage: z.string().nullable(),
  submittedAt: z.string().nullable(),
  approvedAt: z.string().nullable(),
  updatedAt: z.string(),
});
export type HostChargerDto = z.infer<typeof HostChargerDto>;

/* ---------- Review (staff) ---------- */

export const ReviewChargerBody = z.discriminatedUnion('decision', [
  z.strictObject({ decision: z.literal('approve'), message: text(1, 1000).optional() }),
  z.strictObject({
    decision: z.literal('request_changes'),
    message: text(1, 1000),
    notes: z.record(z.string().max(40), text(1, 500)).refine((n) => Object.keys(n).length <= 20, 'At most 20 notes').optional(),
  }),
  z.strictObject({ decision: z.literal('reject'), message: text(1, 1000) }),
]);
export type ReviewChargerBody = z.infer<typeof ReviewChargerBody>;

export const SuspendChargerBody = z.strictObject({ reason: text(3, 1000) });
export type SuspendChargerBody = z.infer<typeof SuspendChargerBody>;

/** A calendar date, YYYY-MM-DD. */
export const IsoDate = z.iso.date();
