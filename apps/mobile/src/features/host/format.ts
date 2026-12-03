import { COMMISSION_BPS } from '@charge-pk/shared';
import type { Booking, BookingStatus, HostCharger, PayoutAccount } from '@/types';
import type { BadgeTone, IconName } from '@/ui';

/* ---------- Bookings ---------- */

/** The driver's display name, e.g. "Ali R.". */
export function driverName(b: Pick<Booking, 'driverName'>): string {
  return b.driverName || 'The driver';
}

/** "Changan Deepal S07 (ICT-24-4180)" -> { model: "Changan Deepal S07", plate: "ICT-24-4180" } */
export function splitVehicle(name: string): { model: string; plate?: string } {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(name);
  return m ? { model: m[1]!, plate: m[2] } : { model: name };
}

export const commissionPercent = COMMISSION_BPS / 100;

/** What the driver pays, the platform fee and what the host keeps, in integer paisa. */
export function bookingMoney(b: Booking): { gross: number; fee: number; net: number } {
  const gross = b.totalCostPaisa;
  const fee = b.platformFeePaisa ?? Math.floor((gross * COMMISSION_BPS) / 10_000);
  const net = b.chargerFeePaisa ?? gross - fee;
  return { gross, fee, net };
}

/** A Pakistan calendar date, `offset` days from today. */
function isoToday(offset = 0): string {
  return new Date(Date.now() + 5 * 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
}

export function isTodayBooking(b: Booking): boolean {
  return b.date === 'Today' || b.date === isoToday();
}

/** "Today", "Tomorrow" or "Sat 5 Dec". */
export function bookingDay(b: Booking): string {
  if (b.date === 'Today' || b.date === 'Tomorrow' || b.date === 'Yesterday') return b.date;
  if (b.date === isoToday()) return 'Today';
  if (b.date === isoToday(1)) return 'Tomorrow';
  const d = new Date(`${b.date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return b.date;
  return d.toLocaleDateString('en-PK', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
}

export function bookingTime(b: Booking): string {
  return `${b.startTime} – ${b.endTime}`;
}

export function durationLabel(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
}

export const PAST_STATUSES: BookingStatus[] = ['completed', 'cancelled', 'rejected', 'expired', 'no_show', 'disputed'];
export const UPCOMING_STATUSES: BookingStatus[] = ['approved', 'active'];

export function statusBadge(status: BookingStatus): { label: string; tone: BadgeTone; icon?: IconName } {
  switch (status) {
    case 'pending':
      return { label: 'Waiting for you', tone: 'warning' };
    case 'approved':
      return { label: 'Confirmed', tone: 'success' };
    case 'active':
      return { label: 'Charging now', tone: 'primary' };
    case 'completed':
      return { label: 'Completed', tone: 'success' };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' };
    case 'rejected':
      return { label: 'Declined', tone: 'danger' };
    case 'no_show':
      return { label: 'No-show', tone: 'warning' };
    case 'expired':
      return { label: 'Expired', tone: 'neutral' };
    case 'disputed':
      return { label: 'In dispute', tone: 'danger' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

export const PAYMENT_LABEL: Record<Booking['paymentMethod'], string> = {
  raast: 'Raast',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  card: 'Card',
};

export const DECLINE_REASONS = [
  'Driveway occupied offline',
  'Grid load-shedding / Inverter maintenance',
  'Host travelling or unavailable',
  'Vehicle connector mismatch',
  'Personal / Private event at home',
] as const;

/* ---------- Chargers ---------- */

export type ChargerLiveState = 'available' | 'busy' | 'offline';

export function isSmartCharger(c: HostCharger): boolean {
  return Boolean(c.isSmartOcpp || c.isSmartEnabled);
}

export function chargerLiveState(c: HostCharger, bookings: Booking[]): ChargerLiveState {
  if (!c.available) return 'offline';
  return bookings.some((b) => b.chargerId === c.id && b.status === 'active') ? 'busy' : 'available';
}

export const LIVE_STATE_BADGE: Record<ChargerLiveState, { label: string; tone: BadgeTone }> = {
  available: { label: 'Available', tone: 'success' },
  busy: { label: 'Busy', tone: 'warning' },
  offline: { label: 'Offline', tone: 'neutral' },
};

export function verificationBadge(c: HostCharger): { label: string; tone: BadgeTone; icon: IconName } {
  if (c.isVerified && c.status === 'approved') return { label: 'Verified', tone: 'primary', icon: 'shield-checkmark' };
  switch (c.status) {
    case 'in_review':
    case 'submitted':
      return { label: 'In review', tone: 'info', icon: 'time-outline' };
    case 'changes_requested':
      return { label: 'Changes needed', tone: 'warning', icon: 'alert-circle-outline' };
    case 'rejected':
      return { label: 'Not approved', tone: 'danger', icon: 'close-circle-outline' };
    case 'suspended':
      return { label: 'Suspended', tone: 'danger', icon: 'ban-outline' };
    case 'draft':
      return { label: 'Draft', tone: 'neutral', icon: 'create-outline' };
    default:
      return { label: 'Not verified', tone: 'neutral', icon: 'shield-outline' };
  }
}

/** Rupees per unit from integer paisa, e.g. "₨ 65/kWh". */
export function ratePerUnit(paisa: number, unit: string): string {
  const pkr = paisa / 100;
  return `₨ ${Number.isInteger(pkr) ? pkr.toLocaleString('en-PK') : pkr.toFixed(2)}/${unit}`;
}

/** The next `count` days, starting today, for the availability calendar. */
export function nextDays(count = 14) {
  return Array.from({ length: count }).map((_, i) => {
    const iso = isoToday(i);
    const d = new Date(`${iso}T00:00:00Z`);
    return {
      isoDate: iso,
      dayName: d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short' }),
      dayNum: d.getUTCDate(),
      monthName: d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' }),
      isToday: i === 0,
    };
  });
}

/* ---------- Payouts ---------- */

export const PAYOUT_METHOD_LABEL: Record<PayoutAccount['method'], string> = {
  raast: 'Raast',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

/** Shows only the last four characters: "••••2101". Never render a full IBAN or wallet number. */
export function maskAccount(value: string | undefined | null): string {
  const clean = (value ?? '').replace(/\s+/g, '');
  if (!clean) return '••••';
  return `••••${clean.slice(-4)}`;
}

/** "Raast: PK89MEZN00098765432101" -> "Raast ••••2101" */
export function maskAccountDetails(details: string): string {
  const [label, ...rest] = details.split(':');
  const number = rest.join(':').trim();
  if (!number) return maskAccount(label);
  const pretty = label!.trim().toLowerCase();
  const name = pretty === 'raast' ? 'Raast' : pretty === 'jazzcash' ? 'JazzCash' : pretty === 'easypaisa' ? 'Easypaisa' : label!.trim();
  return `${name} ${maskAccount(number)}`;
}

/** Normalises what the host typed: no spaces or dashes, IBAN letters in capitals. */
export function normaliseAccountNumber(raw: string): string {
  return raw.replace(/[\s-]+/g, '').toUpperCase();
}

const IBAN_RE = /^PK\d{2}[A-Z]{4}[A-Z0-9]{16}$/;
const MOBILE_RE = /^(?:\+92|0)3\d{9}$/;

/** Inline validation for the payout form. Returns an error message or null. */
export function validateAccountNumber(method: PayoutAccount['method'], raw: string): string | null {
  const v = normaliseAccountNumber(raw);
  if (!v) return method === 'raast' ? 'Enter your IBAN or Raast ID.' : 'Enter your wallet mobile number.';
  if (method === 'raast') {
    if (v.startsWith('PK')) {
      if (v.length !== 24) return `An IBAN has 24 characters. This one has ${v.length}.`;
      if (!IBAN_RE.test(v)) return 'This IBAN does not look right. It starts with PK, then 2 digits and a 4-letter bank code.';
      return null;
    }
    if (MOBILE_RE.test(v)) return null;
    return 'Enter a 24-character IBAN (PK…) or the mobile number linked to your Raast ID.';
  }
  return MOBILE_RE.test(v) ? null : 'Enter an 11-digit mobile number, e.g. 03001234567.';
}

export function validateAccountTitle(raw: string): string | null {
  const v = raw.trim();
  if (v.length < 3) return 'Enter the name exactly as it appears on the account.';
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return 'Use letters only, as printed by your bank.';
  return null;
}
