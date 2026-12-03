import { z } from 'zod';
import { DISPUTE_REASONS, PAYOUT_METHODS, SUPPORT_TOPICS } from './bookings';

/**
 * The staff console (apps/admin). Two staff roles: reviewers handle listings, disputes, reports and
 * support; admins also handle payouts, account suspension and account deletion.
 */

export const STAFF_ROLES = ['reviewer', 'admin'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const CASE_STATUSES = ['submitted', 'under_review', 'resolved', 'rejected'] as const;
export const CaseStatus = z.enum(CASE_STATUSES);
export type CaseStatus = z.infer<typeof CaseStatus>;

export const AdminSummaryDto = z.object({
  staff: z.object({ id: z.uuid(), name: z.string(), role: z.enum(STAFF_ROLES) }),
  counts: z.object({
    listingsToReview: z.number().int(),
    openDisputes: z.number().int(),
    openReports: z.number().int(),
    openSupport: z.number().int(),
    payoutsToSend: z.number().int(),
  }),
});
export type AdminSummaryDto = z.infer<typeof AdminSummaryDto>;

export const AdminPersonDto = z.object({ id: z.uuid(), name: z.string(), phone: z.string(), status: z.string() });
export type AdminPersonDto = z.infer<typeof AdminPersonDto>;

const queue = { status: z.enum(['open', ...CASE_STATUSES]).default('open'), limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).default(0) };
export const CaseQueueQuery = z.strictObject(queue);

/** A decision on a case: the note is sent to the person who opened it. */
export const CaseDecisionBody = z
  .strictObject({ status: z.enum(['under_review', 'resolved', 'rejected']), note: z.string().trim().min(3).max(1000).optional() })
  .refine((b) => b.status === 'under_review' || !!b.note, { message: 'Write a note for the person who reported it', path: ['note'] });
export type CaseDecisionBody = z.infer<typeof CaseDecisionBody>;

export const AdminDisputeDto = z.object({
  id: z.uuid(),
  status: CaseStatus,
  reason: z.enum(DISPUTE_REASONS),
  description: z.string(),
  photos: z.array(z.string()),
  resolutionNote: z.string().nullable(),
  createdAt: z.string(),
  openedBy: AdminPersonDto.extend({ side: z.enum(['driver', 'host']) }),
  booking: z.object({
    id: z.uuid(),
    status: z.string(),
    startAt: z.string(),
    endAt: z.string(),
    chargerId: z.uuid(),
    chargerName: z.string(),
    driver: AdminPersonDto,
    host: AdminPersonDto,
    meterStartKwh: z.number().nullable(),
    meterEndKwh: z.number().nullable(),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
    /** Who entered each reading. */
    startedBy: z.enum(['driver', 'host']).nullable(),
    endedBy: z.enum(['driver', 'host']).nullable(),
    energyKwh: z.number().nullable(),
    /** The most energy the charger could plausibly have delivered between the two readings. */
    plausibleKwh: z.number().nullable(),
    powerKw: z.number(),
    batteryKwh: z.number(),
    readingsUnusual: z.boolean(),
    readingsConfirmedAt: z.string().nullable(),
    totalPaisa: z.number().int().nullable(),
    hostPaisa: z.number().int().nullable(),
    estimateTotalPaisa: z.number().int(),
  }),
});
export type AdminDisputeDto = z.infer<typeof AdminDisputeDto>;

/** Admins: confirm or correct a finished session's meter readings. The bill is worked out again and both sides are told. */
export const CorrectReadingsBody = z
  .strictObject({
    startKwh: z.number().min(0).max(10_000_000),
    endKwh: z.number().min(0).max(10_000_000),
    note: z.string().trim().min(3).max(500),
  })
  .refine((b) => b.endKwh >= b.startKwh, { message: 'The end reading must be at least the start reading', path: ['endKwh'] });
export type CorrectReadingsBody = z.infer<typeof CorrectReadingsBody>;

export const AdminListingReportDto = z.object({
  id: z.uuid(),
  status: CaseStatus,
  reason: z.enum(DISPUTE_REASONS),
  details: z.string(),
  createdAt: z.string(),
  charger: z.object({ id: z.uuid(), name: z.string(), status: z.string() }),
  reportedBy: AdminPersonDto,
});
export type AdminListingReportDto = z.infer<typeof AdminListingReportDto>;

export const AdminSupportRequestDto = z.object({
  id: z.uuid(),
  reference: z.string(),
  status: CaseStatus,
  topic: z.enum(SUPPORT_TOPICS),
  details: z.string(),
  bookingId: z.uuid().nullable(),
  createdAt: z.string(),
  user: AdminPersonDto,
});
export type AdminSupportRequestDto = z.infer<typeof AdminSupportRequestDto>;

export const PAYOUT_STATUSES = ['requested', 'processing', 'paid', 'rejected'] as const;
export const PayoutQueueQuery = z.strictObject({ ...queue, status: z.enum(['open', ...PAYOUT_STATUSES]).default('open') });
export const AdminPayoutDto = z.object({
  id: z.uuid(),
  status: z.enum(PAYOUT_STATUSES),
  amountPaisa: z.number().int(),
  method: z.enum(PAYOUT_METHODS),
  accountNumberMasked: z.string(),
  reference: z.string().nullable(),
  createdAt: z.string(),
  settledAt: z.string().nullable(),
  host: AdminPersonDto,
});
export type AdminPayoutDto = z.infer<typeof AdminPayoutDto>;

/** Sending money: "paid" needs the bank or wallet transaction reference; "rejected" needs a reason. */
export const PayoutDecisionBody = z
  .strictObject({
    status: z.enum(['processing', 'paid', 'rejected']),
    reference: z.string().trim().min(3).max(64).optional(),
    note: z.string().trim().min(3).max(500).optional(),
  })
  .refine((b) => b.status !== 'paid' || !!b.reference, { message: 'Enter the transaction reference', path: ['reference'] })
  .refine((b) => b.status !== 'rejected' || !!b.note, { message: 'Tell the host why', path: ['note'] });
export type PayoutDecisionBody = z.infer<typeof PayoutDecisionBody>;

/** The full payout destination, for the admin sending the money. Every view is audited. */
export const PayoutDestinationDto = z.object({ method: z.enum(PAYOUT_METHODS), accountTitle: z.string(), accountNumber: z.string(), bankName: z.string().nullable() });
export type PayoutDestinationDto = z.infer<typeof PayoutDestinationDto>;

export const UserSearchQuery = z.strictObject({ q: z.string().trim().min(2).max(40) });
export const AdminUserDto = AdminPersonDto.extend({
  city: z.string().nullable(),
  roles: z.array(z.string()),
  staffRole: z.enum(STAFF_ROLES).nullable(),
  createdAt: z.string(),
  lastLoginAt: z.string().nullable(),
  counts: z.object({ listings: z.number().int(), bookingsAsDriver: z.number().int(), bookingsAsHost: z.number().int(), openCases: z.number().int() }).optional(),
});
export type AdminUserDto = z.infer<typeof AdminUserDto>;

export const UserStatusBody = z.strictObject({ status: z.enum(['active', 'suspended']), reason: z.string().trim().min(3).max(500) });
export type UserStatusBody = z.infer<typeof UserStatusBody>;

/** Deleting an account: type the phone number to confirm, and link the support request it answers. */
export const DeleteUserBody = z.strictObject({ confirmPhone: z.string().max(32), supportRequestId: z.uuid().optional() });
export type DeleteUserBody = z.infer<typeof DeleteUserBody>;
