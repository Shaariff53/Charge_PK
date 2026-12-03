import { z } from 'zod';
import { City, Connector, WeeklySchedule } from './chargers';

/**
 * Bookings, charging sessions (meter readings), reviews, messages, disputes, notifications,
 * host earnings and file uploads. All money is integer paisa; all times are ISO 8601 (UTC).
 *
 * Pricing (the server is the only place money is calculated):
 *   bay fee     = booked hours x parking rate
 *   energy fee  = kWh (end meter - start meter) x energy rate
 *   overstay    = each started half hour after the 15-minute grace period that follows the booking x overstay rate / 2
 *   total       = what the driver pays; Charge.pk keeps COMMISSION_BPS of it and the host gets the rest.
 * Until the session ends, `estimate` uses the booked hours and an energy estimate.
 */

/** Charge.pk's share of each booking, in basis points (1200 = 12%). */
export const COMMISSION_BPS = 1200;
/** Driver cancellations this close to the start get half back; earlier ones get everything back. */
export const LATE_CANCEL_HOURS = 2;
/** How early a session can start, and the grace period before overstay is charged. */
export const START_EARLY_MINUTES = 15;
export const OVERSTAY_GRACE_MINUTES = 15;
/** Energy estimate: charger power x hours x this efficiency, capped at the battery size. */
export const CHARGING_EFFICIENCY = 0.85;
export const MAX_BOOKING_DAYS_AHEAD = 60;
export const MAX_BOOKING_MINUTES = 12 * 60;
/**
 * The driver sees the exact address and access instructions this long before the start (the host
 * accepting is not enough). It matches LATE_CANCEL_HOURS: once the address shows, cancelling costs half.
 */
export const ADDRESS_REVEAL_HOURS = 2;
/** Drivers with this many late cancellations or no-shows in STRIKE_WINDOW_DAYS can only send requests (no instant book). */
export const INSTANT_BOOK_STRIKES = 3;
export const STRIKE_WINDOW_DAYS = 30;
/**
 * After charging, the person who did not enter the end reading checks the readings. They stand
 * automatically after this many hours unless a problem is reported, or the energy is more than the
 * charger could deliver in that time (then someone has to confirm them).
 */
export const READINGS_CHECK_HOURS = 24;

export const PAYMENT_METHODS = ['raast', 'jazzcash', 'easypaisa', 'card'] as const;
export const PaymentMethod = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof PaymentMethod>;

export const BOOKING_STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'expired', 'active', 'completed', 'no_show'] as const;
export const BookingStatus = z.enum(BOOKING_STATUSES);
export type BookingStatus = z.infer<typeof BookingStatus>;

/* ---------- Availability ---------- */

export const AvailabilityQuery = z.strictObject({
  from: z.iso.date(),
  days: z.coerce.number().int().min(1).max(31).default(7),
});

export const AvailabilityDto = z.object({
  timeZone: z.literal('Asia/Karachi'),
  schedule: WeeklySchedule,
  blockedDates: z.array(z.string()),
  /** Times already taken (including the host's buffer between bookings). No booking details. */
  busy: z.array(z.object({ startAt: z.string(), endAt: z.string() })),
  minBookingMinutes: z.number().int(),
  bufferMinutes: z.number().int(),
});
export type AvailabilityDto = z.infer<typeof AvailabilityDto>;

/* ---------- Quote and booking ---------- */

const BookingSlot = {
  chargerId: z.uuid(),
  vehicleId: z.uuid(),
  startAt: z.iso.datetime({ offset: true }),
  durationMinutes: z.number().int().min(30).max(MAX_BOOKING_MINUTES).multipleOf(30),
};

export const QuoteBody = z.strictObject(BookingSlot);
export type QuoteBody = z.infer<typeof QuoteBody>;

export const CreateBookingBody = z.strictObject({ ...BookingSlot, paymentMethod: PaymentMethod });
export type CreateBookingBody = z.infer<typeof CreateBookingBody>;

export const PriceBreakdown = z.object({
  bayPaisa: z.number().int(),
  energyPaisa: z.number().int(),
  overstayPaisa: z.number().int(),
  totalPaisa: z.number().int(),
  commissionPaisa: z.number().int(),
  hostPaisa: z.number().int(),
  energyKwh: z.number(),
});
export type PriceBreakdown = z.infer<typeof PriceBreakdown>;

export const QuoteDto = z.object({
  startAt: z.string(),
  endAt: z.string(),
  durationMinutes: z.number().int(),
  rates: z.object({ energyPerKwhPaisa: z.number().int(), parkingPerHourPaisa: z.number().int(), overstayPerHourPaisa: z.number().int() }),
  estimate: PriceBreakdown,
  /** Whether this booking would be confirmed at once. False for drivers with several late cancellations or no-shows. */
  instantBook: z.boolean(),
});
export type QuoteDto = z.infer<typeof QuoteDto>;

export const BookingPartyDto = z.object({ id: z.uuid(), displayName: z.string(), avatarUrl: z.string().nullable() });
export const BookingSide = z.enum(['driver', 'host']);
export type BookingSide = z.infer<typeof BookingSide>;

export const ReadingsCheckDto = z.object({
  /** Who checks the readings: the side that did not enter the end reading. */
  by: BookingSide,
  /** When the readings were confirmed (by that person, by Charge.pk, or automatically). Null while waiting. */
  confirmedAt: z.string().nullable(),
  confirmedBy: z.enum(['driver', 'host', 'charge_pk', 'automatic']).nullable(),
  /** The readings stand automatically at this time unless a problem is reported. Null when they need a confirmation. */
  autoConfirmAt: z.string().nullable(),
  /** More energy than the charger could deliver in that time: someone has to confirm these readings. */
  unusual: z.boolean(),
  /** A reported problem about this booking is open: the host's earnings from it wait for the Charge.pk team. */
  onHold: z.boolean(),
});
export type ReadingsCheckDto = z.infer<typeof ReadingsCheckDto>;

export const BookingDto = z.object({
  id: z.uuid(),
  status: BookingStatus,
  /** Whether the caller is the driver or the host of this booking. */
  viewerRole: z.enum(['driver', 'host']),
  charger: z.object({
    id: z.uuid(),
    name: z.string(),
    city: City,
    area: z.string(),
    connectors: z.array(Connector),
    powerKw: z.number(),
    approxLocation: z.object({ lat: z.number(), lng: z.number() }),
  }),
  /**
   * Street, house, exact point and gate instructions. The host always sees them; the driver once the
   * booking is accepted and starts within ADDRESS_REVEAL_HOURS, during the session, and afterwards.
   */
  access: z
    .object({
      address: z.string(),
      location: z.object({ lat: z.number(), lng: z.number() }),
      instructions: z.string(),
    })
    .nullable(),
  /** For the driver while `access` is hidden: when it will show (if the booking is accepted by then). */
  accessFrom: z.string().nullable(),
  driver: BookingPartyDto,
  host: BookingPartyDto,
  vehicle: z.object({ id: z.uuid(), make: z.string(), model: z.string(), plateNumber: z.string(), batteryKwh: z.number(), connector: Connector }),
  startAt: z.string(),
  endAt: z.string(),
  durationMinutes: z.number().int(),
  rates: QuoteDto.shape.rates,
  estimate: PriceBreakdown,
  /** Set when the session ends: the final bill from the meter readings. */
  final: PriceBreakdown.nullable(),
  meter: z.object({
    startKwh: z.number().nullable(),
    endKwh: z.number().nullable(),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
    /** Who entered each reading. */
    startedBy: BookingSide.nullable(),
    endedBy: BookingSide.nullable(),
  }),
  /** Once charging has finished: the check of the readings by the person who did not enter the end reading. */
  readingsCheck: ReadingsCheckDto.nullable(),
  paymentMethod: PaymentMethod,
  /** Online payments are not live yet: no money is taken or refunded by Charge.pk. */
  paymentStatus: z.literal('not_charged'),
  cancelledBy: z.enum(['driver', 'host']).nullable(),
  cancelReason: z.string().nullable(),
  refundPaisa: z.number().int().nullable(),
  rejectReason: z.string().nullable(),
  review: z.object({ rating: z.number().int(), comment: z.string(), hostReply: z.string().nullable() }).nullable(),
  unreadMessages: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type BookingDto = z.infer<typeof BookingDto>;

export const BookingListQuery = z.strictObject({ role: z.enum(['driver', 'host']).default('driver') });

export const RejectBookingBody = z.strictObject({ reason: z.string().trim().max(500).optional() });
export const CancelBookingBody = z.strictObject({ reason: z.string().trim().min(3).max(500) });
export const MeterBody = z.strictObject({ meterKwh: z.number().min(0).max(10_000_000) });
export type MeterBody = z.infer<typeof MeterBody>;

export const ReviewBody = z.strictObject({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') });
export const ReviewReplyBody = z.strictObject({ reply: z.string().trim().min(1).max(500) });

/* ---------- Messages ---------- */

export const MessageBody = z.strictObject({ text: z.string().trim().min(1).max(1000) });
export const MessageDto = z.object({
  id: z.uuid(),
  bookingId: z.uuid(),
  senderId: z.uuid(),
  senderRole: z.enum(['driver', 'host']),
  senderName: z.string(),
  text: z.string(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
});
export type MessageDto = z.infer<typeof MessageDto>;

/* ---------- Disputes ---------- */

export const DISPUTE_REASONS = [
  'ice_blocking_bay',
  'charger_broken_power_cut',
  'host_unavailable_access_denied',
  'overstay_bay_blocked',
  'billing_paisa_discrepancy',
  'safety_hazard_cable_damage',
  'other',
] as const;
export const DisputeBody = z.strictObject({
  bookingId: z.uuid(),
  reason: z.enum(DISPUTE_REASONS),
  description: z.string().trim().min(10).max(2000),
  photoIds: z.array(z.uuid()).max(4).default([]),
});
export type DisputeBody = z.input<typeof DisputeBody>;
/** A report about a listing itself, from any signed-in user (no booking needed). */
export const ListingReportBody = z.strictObject({
  reason: z.enum(DISPUTE_REASONS),
  details: z.string().trim().min(3).max(1000),
});
export type ListingReportBody = z.infer<typeof ListingReportBody>;

/** A message to the support team (any topic, optionally about a booking), including account deletion. */
export const SUPPORT_TOPICS = [...DISPUTE_REASONS, 'account_deletion'] as const;
export const SupportRequestBody = z.strictObject({
  topic: z.enum(SUPPORT_TOPICS),
  details: z.string().trim().min(10).max(2000),
  bookingId: z.uuid().optional(),
});
export type SupportRequestBody = z.infer<typeof SupportRequestBody>;
export const SupportRequestDto = z.object({ id: z.uuid(), reference: z.string(), status: z.enum(['submitted', 'under_review', 'resolved', 'rejected']), createdAt: z.string() });
export type SupportRequestDto = z.infer<typeof SupportRequestDto>;
export const DisputeDto = z.object({
  id: z.uuid(),
  bookingId: z.uuid(),
  chargerName: z.string(),
  reason: z.enum(DISPUTE_REASONS),
  description: z.string(),
  photos: z.array(z.string()),
  status: z.enum(['submitted', 'under_review', 'resolved', 'rejected']),
  resolutionNote: z.string().nullable(),
  createdAt: z.string(),
});
export type DisputeDto = z.infer<typeof DisputeDto>;

/* ---------- Notifications ---------- */

export const NOTIFICATION_TYPES = ['booking', 'session', 'payment', 'system'] as const;
export const NotificationDto = z.object({
  id: z.uuid(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string(),
  body: z.string(),
  bookingId: z.uuid().nullable(),
  chargerId: z.uuid().nullable(),
  read: z.boolean(),
  createdAt: z.string(),
});
export type NotificationDto = z.infer<typeof NotificationDto>;
export const MarkReadBody = z.strictObject({ ids: z.array(z.uuid()).max(200).optional() });

/* ---------- Host earnings and payouts ---------- */

export const PAYOUT_METHODS = ['raast', 'jazzcash', 'easypaisa'] as const;
export const PayoutAccountBody = z.strictObject({
  method: z.enum(PAYOUT_METHODS),
  accountTitle: z.string().trim().min(3).max(80),
  /** IBAN (PK + 22 characters) for Raast/bank, or an 03XX mobile wallet number. Leave out to keep the saved one (same method). */
  accountNumber: z.string().trim().min(10).max(34).optional(),
  bankName: z.string().trim().max(60).optional(),
});
export type PayoutAccountBody = z.infer<typeof PayoutAccountBody>;
export const PayoutAccountDto = z.object({
  method: z.enum(PAYOUT_METHODS),
  accountTitle: z.string(),
  /** Only the last 4 characters; the full number never leaves the server. */
  accountNumberMasked: z.string(),
  bankName: z.string().nullable(),
});
export type PayoutAccountDto = z.infer<typeof PayoutAccountDto>;
export const PayoutRequestBody = z.strictObject({ amountPaisa: z.number().int().min(50_000) });
export const PayoutDto = z.object({
  id: z.uuid(),
  amountPaisa: z.number().int(),
  status: z.enum(['requested', 'processing', 'paid', 'rejected']),
  method: z.enum(PAYOUT_METHODS),
  accountNumberMasked: z.string(),
  reference: z.string().nullable(),
  createdAt: z.string(),
  settledAt: z.string().nullable(),
});
export type PayoutDto = z.infer<typeof PayoutDto>;
export const EarningsDto = z.object({
  grossPaisa: z.number().int(),
  commissionPaisa: z.number().int(),
  netPaisa: z.number().int(),
  /** Net earnings from settled sessions (readings confirmed, no open report) not yet requested as a payout. */
  availablePaisa: z.number().int(),
  /** Net earnings from sessions whose readings are still being checked, or that have an open report. */
  awaitingConfirmationPaisa: z.number().int(),
  /** Requested, not yet paid. */
  pendingPayoutPaisa: z.number().int(),
  paidOutPaisa: z.number().int(),
  completedBookings: z.number().int(),
  account: PayoutAccountDto.nullable(),
  payouts: z.array(PayoutDto),
});
export type EarningsDto = z.infer<typeof EarningsDto>;

/* ---------- Files ---------- */

export const FILE_PURPOSES = ['charger_photo', 'avatar', 'kyc_document', 'dispute_photo'] as const;
export const FilePurpose = z.enum(FILE_PURPOSES);
export type FilePurpose = z.infer<typeof FilePurpose>;
export const UploadQuery = z.strictObject({ purpose: FilePurpose });
/** Images only (JPEG, PNG, WebP), checked by their content, at most this size. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const FileDto = z.object({ id: z.uuid(), url: z.string(), contentType: z.string(), sizeBytes: z.number().int() });
export type FileDto = z.infer<typeof FileDto>;
