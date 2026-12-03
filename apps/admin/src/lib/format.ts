/** Money is integer paisa everywhere; shown as rupees. */
export const rs = (paisa: number | null | undefined) =>
  paisa == null ? '—' : `Rs ${(paisa / 100).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const pkt = new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const pktDay = new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', year: 'numeric' });

/** Times are shown in Pakistan time, whatever the staff member's computer is set to. */
export const when = (iso: string | null | undefined) => (iso ? pkt.format(new Date(iso)) : '—');
export const day = (iso: string | null | undefined) => (iso ? pktDay.format(new Date(iso)) : '—');

export function ago(iso: string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** +923001234567 → 0300 1234567 */
export const phone = (e164: string) => (/^\+923\d{9}$/.test(e164) ? `0${e164.slice(3, 6)} ${e164.slice(6)}` : e164);

export const REASONS: Record<string, string> = {
  ice_blocking_bay: 'Bay blocked by another car',
  charger_broken_power_cut: 'Charger broken or power cut',
  host_unavailable_access_denied: 'Host unavailable or no access',
  overstay_bay_blocked: 'Overstay, bay blocked',
  billing_paisa_discrepancy: 'Billing is wrong',
  safety_hazard_cable_damage: 'Safety hazard or damaged cable',
  other: 'Other',
  account_deletion: 'Delete my account',
};

export const STATUS_LABEL: Record<string, string> = {
  submitted: 'New',
  under_review: 'Looking into it',
  resolved: 'Resolved',
  rejected: 'Rejected',
  approved: 'Live',
  changes_requested: 'Changes requested',
  suspended: 'Suspended',
  requested: 'To send',
  processing: 'Sending',
  paid: 'Paid',
  active: 'Active',
  deleted: 'Deleted',
};

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export const STATUS_TONE: Record<string, Tone> = {
  submitted: 'info',
  under_review: 'warning',
  resolved: 'success',
  rejected: 'neutral',
  approved: 'success',
  changes_requested: 'warning',
  suspended: 'danger',
  requested: 'info',
  processing: 'warning',
  paid: 'success',
  active: 'success',
  deleted: 'neutral',
};

export const DOCUMENT_LABEL: Record<string, string> = {
  cnicFront: 'CNIC, front',
  cnicBack: 'CNIC, back',
  selfie: 'Selfie',
  utilityBill: 'Electricity bill',
  chargerNameplatePhoto: 'Charger nameplate',
  breakerPhoto: 'Breaker board',
  landlordNoc: 'Landlord NOC',
};

/** Fields a reviewer can attach a note to; the app shows the note next to that field. Keys match the app. */
export const NOTE_FIELDS: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  photos: 'Photos',
  city: 'City',
  area: 'Area',
  street: 'Street',
  houseNo: 'House number',
  location: 'Map location',
  accessInstructions: 'Access instructions',
  brand: 'Brand',
  model: 'Model',
  powerKw: 'Power',
  connectors: 'Connectors',
  ...DOCUMENT_LABEL,
};

export const PAYOUT_METHOD: Record<string, string> = { raast: 'Raast / bank (IBAN)', jazzcash: 'JazzCash', easypaisa: 'Easypaisa' };

/** Bookings use some of the same words as listings for different things, so they have their own labels. */
export const BOOKING_STATUS: Record<string, string> = {
  pending: 'Waiting for the host',
  approved: 'Accepted',
  rejected: 'Declined',
  active: 'Charging now',
  completed: 'Charging finished',
  cancelled: 'Cancelled',
  expired: 'Expired (no answer)',
  no_show: 'No-show',
};

export const CONNECTOR: Record<string, string> = { type2: 'Type 2', ccs2: 'CCS2', gbt: 'GB/T', pk3pin: '3-pin plug', chademo: 'CHAdeMO' };
export const PARKING: Record<string, string> = { driveway: 'Driveway', garage: 'Garage', street: 'Street', shared: 'Shared parking' };
export const ACCESS: Record<string, string> = { '24_7': 'Open 24/7', restricted: 'Set hours' };
export const HARDWARE: Record<string, string> = { wallbox: 'wallbox', portable: 'portable charger', dc_fast: 'DC fast charger' };
export const ROLE: Record<string, string> = { driver: 'Driver', host: 'Host' };

export const label = (map: Record<string, string>, key: string) => map[key] ?? key.replace(/_/g, ' ');
