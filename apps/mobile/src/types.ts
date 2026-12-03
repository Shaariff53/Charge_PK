/**
 * Charge.pk Core Type Definitions
 * Money represented as integer PAISA (1 PKR = 100 paisa) to avoid IEEE-754 float drift.
 * All timestamps represented as ISO-8601 strings.
 */

import type { ReadingsCheckDto } from '@charge-pk/shared';

export type UserRole = 'driver' | 'host';

export type ChargerConnectorType = 'Type 2' | 'CCS 2' | 'CHAdeMO' | '3-Pin UK/PK' | 'GB/T';

export type ChargerStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'suspended';

export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'active'
  | 'completed'
  | 'disputed'
  | 'no_show'
  | 'expired';

export type PaymentMethodType = 'raast' | 'jazzcash' | 'easypaisa' | 'card';
export type PaymentMethod = PaymentMethodType;

export interface HostCharger {
  id: string;
  name: string;
  hostName: string;
  hostId: string;
  avatar: string;
  address: string;
  city: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  connectorType: ChargerConnectorType;
  powerKw: number;
  ratePerKwhPaisa: number; // e.g. 6500 paisa = Rs. 65.00
  unattendedFeePaisa: number; // e.g. 15000 paisa = Rs. 150.00 / hr
  available: boolean;
  status: ChargerStatus;
  isSolarNetMetered?: boolean;
  solarPercentage?: number;
  powerGrid?: string;
  acceptedPayments: PaymentMethodType[];
  isM2MotorwayCorridor?: boolean;
  amenities?: ('chai' | 'wifi' | 'prayer_room' | 'restroom')[];
  description: string;
  parkingInfo: string;
  isVerified: boolean;
  coordinates: {
    lat: number;
    lng: number;
  };
  photos?: string[];
  exactAddress?: string;
  houseRules?: string[];
  compatibleVehicleIds?: string[];
  operatingHours?: Record<string, string>;
  isSmartOcpp?: boolean;
  isSmartEnabled?: boolean;
  blockedDates?: string[];
  instantBook?: boolean;
  bufferMinutes?: number;
  reviewsList?: {
    id: string;
    author: string;
    avatar?: string;
    rating: number;
    date: string;
    vehicle: string;
    comment: string;
    hostReply?: {
      replyText: string;
      repliedAt: string;
    };
  }[];
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  /** Every plug the charger has (connectorType is the first). */
  connectors?: ChargerConnectorType[];
  /** Bay fee per hour and the shortest booking the host takes. */
  parkingPerHourPaisa?: number;
  minBookingMinutes?: number;
  /** True for Charge.pk-reviewed listings (every listing drivers can see). */
  paused?: boolean;
  /** Owner's view only. */
  reviewMessage?: string | null;
  reviewNotes?: Record<string, string> | null;
  photoIds?: string[];
  documents?: Record<string, string>;
  /** Owner's view only: private instructions drivers get after the host accepts. */
  accessInstructions?: string;
  exactCoordinates?: { lat: number; lng: number };
  /** Raw opening hours per weekday (operatingHours is the display form). */
  schedule?: Record<string, { enabled: boolean; start: string; end: string }>;
}

export interface PayoutRecord {
  id: string;
  hostId: string;
  amountPaisa: number;
  grossPaisa: number;
  commissionPaisa: number; // 12%
  method: 'raast' | 'jazzcash' | 'easypaisa';
  accountDetails: string;
  status: 'paid' | 'pending' | 'processing';
  referenceNo?: string;
  createdAt: string; // ISO 8601
  settledAt?: string; // ISO 8601
}

export interface PayoutAccount {
  method: 'raast' | 'jazzcash' | 'easypaisa';
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  isDefault: boolean;
}

export interface PayoutSummary {
  availableBalancePaisa: number;
  pendingBalancePaisa: number;
  totalPaidPaisa: number;
  grossEarnedPaisa: number;
  commissionDeductedPaisa: number; // 12%
  payoutAccount: PayoutAccount;
  history: PayoutRecord[];
}

export interface EVVehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  batteryKwh: number;
  connectorType: ChargerConnectorType;
  plateNumber: string;
  isDefault: boolean;
  estimatedRangeKm: number;
  createdAt: string; // ISO 8601
  updatedAt?: string; // ISO 8601
}

export interface CatalogVehicle {
  id: string;
  make: string;
  model: string;
  connectorType: ChargerConnectorType;
  batteryKwh: number;
}

export interface VerificationDocument {
  /** Local preview of the picked image. */
  uri: string;
  /** The uploaded file (purpose kyc_document). */
  fileId?: string;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  updatedAt: string;
}

export interface ChargerPhoto {
  /** Local preview of the picked image. */
  uri: string;
  /** The uploaded file (purpose charger_photo). */
  fileId?: string;
  gpsStamp?: string;
  timestamp: string;
}

export interface ChargerListingDraft {
  id: string;
  hostId: string;
  currentStep: number;
  status: ChargerStatus;
  lastSavedAt: string;
  rejectionReasons?: Record<string, string>;

  // Step 1: Basics
  name: string;
  description: string;
  photos: ChargerPhoto[];

  // Step 2: Location
  city: string;
  area: string;
  street: string;
  houseNo: string;
  /** Where the charger is; null until the host sets it. */
  coordinates: {
    lat: number;
    lng: number;
  } | null;
  parkingType: 'driveway' | 'garage' | 'street' | 'shared';
  accessInstructions: string;
  accessType: '24_7' | 'restricted';
  isGatedCommunity: boolean;

  // Step 3: Hardware
  brand: string;
  model: string;
  hardwareType: 'wallbox' | 'portable' | 'dc_fast';
  currentType: 'AC' | 'DC';
  connectors: ChargerConnectorType[];
  powerKw: number;
  phase: 'single' | 'three';
  cableTethered: boolean;
  ocppSmart: boolean;

  // Step 4: Compatible Vehicles
  compatibilityMode: 'all_compatible' | 'custom_selection';
  selectedVehicleIds: string[];

  // Step 5: Energy & Safety
  isSolar: boolean;
  solarCapacityKw?: number;
  hasBackupPower: boolean;
  earthingConfirmed: boolean;
  breakerConfirmed: boolean;
  electricianInstalled: boolean;
  safetyAcknowledged: boolean;

  // Step 6: Pricing
  pricePerHourPkr: number;
  pricePerKwhPkr?: number;
  idleFeePerHourPkr: number;
  minBookingHours: number;
  commissionRate: number;

  // Step 7: Availability
  schedule: Record<string, { enabled: boolean; startTime: string; endTime: string }>;
  blockedDates: string[];
  bookingMode: 'instant' | 'manual';
  bufferMinutes: number;

  // Step 8: Verification Documents
  cnicFront?: VerificationDocument;
  cnicBack?: VerificationDocument;
  selfie?: VerificationDocument;
  utilityBill?: VerificationDocument;
  isRentedProperty: boolean;
  landlordNoc?: VerificationDocument;
  chargerNameplatePhoto?: VerificationDocument;
  breakerPhoto?: VerificationDocument;
}

export interface Booking {
  id: string;
  chargerId: string;
  chargerName: string;
  hostId: string;
  hostName: string;
  address: string;
  exactAddress?: string;
  gateCode?: string;
  accessInstructions?: string;
  driverId: string;
  vehicleId: string;
  vehicleName: string;
  date: string; // e.g. "Today" or "2026-11-17"
  startTime: string; // ISO 8601 or HH:mm
  endTime: string;
  durationHours: number;
  estimatedKwh: number;
  ratePerKwhPaisa: number;
  chargerFeePaisa?: number;
  platformFeePaisa?: number;
  totalCostPaisa: number;
  refundPaisa?: number;
  cancelReason?: string;
  rating?: number;
  review?: string;
  status: BookingStatus;
  paymentMethod: PaymentMethodType;
  isRecurring: boolean;
  recurringDays?: string[];
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  /** Exact start and end (ISO 8601); date/startTime/endTime are their Pakistan-time display forms. */
  startAt?: string;
  endAt?: string;
  /** Whether the signed-in user is this booking's driver or host. */
  viewerRole?: UserRole;
  driverName?: string;
  /** Bay, energy and overstay: estimated until the session ends, then final. */
  priceLines?: { bayPaisa: number; energyPaisa: number; overstayPaisa: number };
  isFinal?: boolean;
  parkingPerHourPaisa?: number;
  overstayPerHourPaisa?: number;
  meter?: { startKwh: number | null; endKwh: number | null; startedAt: string | null; endedAt: string | null; startedBy?: UserRole | null; endedBy?: UserRole | null };
  /** For the driver while the exact address is hidden: when it appears (2 hours before the start, once accepted). */
  accessFrom?: string;
  /** After charging: the other person checks the meter readings; the host is paid once they are confirmed. */
  readingsCheck?: ReadingsCheckDto | null;
  /** Online payments are not live yet: no money has been taken. */
  paymentStatus?: 'not_charged';
  unreadMessages?: number;
  cancelledBy?: UserRole | null;
  rejectReason?: string | null;
  hostReply?: string | null;
}

/**
 * A charging session in progress: a confirmed booking whose start meter reading has been
 * entered. Home chargers do not report live power, so the energy is known when the end
 * reading is entered.
 */
export interface ChargingSession {
  id: string;
  bookingId: string;
  chargerId: string;
  chargerName: string;
  hostName: string;
  driverId: string;
  vehicleName: string;
  /** When the start reading was entered (ISO 8601). */
  startedAt: string;
  startMeterKwh: number;
  /** When the booking ends (ISO 8601). Overstay is charged after a 15-minute grace period. */
  endAt: string;
  estimatedKwh: number;
  batteryKwh: number;
  powerKw: number;
  ratePerKwhPaisa: number;
  parkingPerHourPaisa: number;
  overstayPerHourPaisa: number;
  /** Bay fee for the booked time (already fixed). */
  bayPaisa: number;
  status: 'charging';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'booking' | 'session' | 'payment' | 'system';
  createdAt: string; // ISO 8601
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string; // ISO 8601
  isRead: boolean;
}

export type DisputeReason =
  | 'ice_blocking_bay'
  | 'charger_broken_power_cut'
  | 'host_unavailable_access_denied'
  | 'overstay_bay_blocked'
  | 'billing_paisa_discrepancy'
  | 'safety_hazard_cable_damage'
  | 'other';

export interface DisputeReport {
  id: string;
  bookingId?: string;
  chargerId?: string;
  reportedByUserId: string;
  reason: DisputeReason;
  description: string;
  photos: string[];
  contactPhone: string;
  status: 'submitted' | 'under_review' | 'resolved' | 'rejected';
  resolutionNote?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone: string;
  avatar?: string;
  city?: string;
  roles: UserRole[]; // Can hold ['driver'], ['host'], or both ['driver', 'host']
  activeRole: UserRole;
  raastId?: string;
  bankIban?: string;
  bankTitle?: string;
  createdAt: string;
}

export interface OtpRequestResult {
  success: boolean;
  message: string;
  expiresInSeconds: number;
  devCode?: string;
}

export interface VerifyOtpResult {
  user: UserProfile | null;
  token: string;
  isNewUser: boolean;
}

export interface CompleteProfileInput {
  name: string;
  email?: string;
  avatar?: string;
  city?: string;
}

// ---------------------------------------------------------------------------
// Currency / Money Utilities (Paisa <-> PKR)
// ---------------------------------------------------------------------------

export function paisaToPkr(paisa: number): number {
  return +(paisa / 100).toFixed(2);
}

export function pkrToPaisa(pkr: number): number {
  return Math.round(pkr * 100);
}

export function formatPaisa(paisa: number, includeCurrency = true): string {
  const pkr = paisaToPkr(paisa);
  const formatted = pkr.toLocaleString('en-PK', {
    minimumFractionDigits: pkr % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return includeCurrency ? `₨ ${formatted}` : formatted;
}
