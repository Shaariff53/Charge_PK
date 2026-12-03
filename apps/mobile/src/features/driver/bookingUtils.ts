import type { Booking, BookingStatus, PaymentMethodType } from '@/types';
import type { BadgeTone, IconName } from '@/ui';

export type BookingTab = 'upcoming' | 'past' | 'cancelled';

/** Which statuses show under each tab of the Bookings screen. */
export const BOOKING_TAB_STATUSES: Record<BookingTab, BookingStatus[]> = {
  upcoming: ['pending', 'approved', 'active'],
  past: ['completed', 'no_show', 'disputed'],
  cancelled: ['cancelled', 'rejected', 'expired'],
};

/** The exact address, gate code and chat with the host only unlock once the host has accepted. */
export const ARRIVAL_UNLOCKED: BookingStatus[] = ['approved', 'active', 'completed', 'disputed'];

export interface StatusMeta {
  /** Short label for badges. */
  label: string;
  tone: BadgeTone;
  icon: IconName;
  /** Heading on the booking detail screen. */
  title: string;
  /** What this means and what happens next. */
  next: string;
}

export function bookingStatusMeta(b: Booking): StatusMeta {
  const host = b.viewerRole === 'host';
  const other = host ? (b.driverName ?? 'The driver') : b.hostName;
  switch (b.status) {
    case 'pending':
      return host
        ? { label: 'New request', tone: 'warning', icon: 'time-outline', title: 'Booking request', next: `${other} wants to charge here. Accept or decline before the start time, or it expires.` }
        : {
            label: 'Awaiting host',
            tone: 'warning',
            icon: 'time-outline',
            title: 'Waiting for the host',
            next: `We sent your request to ${other}. You will get a notification when they reply. The exact address unlocks once they accept.`,
          };
    case 'approved':
      return {
        label: 'Confirmed',
        tone: 'success',
        icon: 'checkmark-circle-outline',
        title: 'Booking confirmed',
        next: host
          ? `${other} is coming at the time below. When the car is plugged in, either of you enters the meter reading to start.`
          : 'Go to the address below at your slot time. Once you have plugged in, tap Start charging and enter the meter reading.',
      };
    case 'active':
      return {
        label: 'Charging',
        tone: 'primary',
        icon: 'flash-outline',
        title: 'Charging now',
        next: 'When charging is done, enter the meter reading again to finish. The bill is worked out from the two readings.',
      };
    case 'completed':
      return {
        label: 'Completed',
        tone: 'neutral',
        icon: 'checkmark-done-outline',
        title: 'Charging complete',
        next: host ? 'The final bill is below.' : b.rating ? 'Thanks for your rating. The final bill is below.' : 'How did it go? A quick rating helps other drivers choose.',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        tone: 'danger',
        icon: 'close-circle-outline',
        title: 'Booking cancelled',
        next: `${b.cancelledBy ? `Cancelled by the ${b.cancelledBy}. ` : ''}${b.cancelReason ? `Reason: ${b.cancelReason}` : ''}`.trim() || 'This booking was cancelled.',
      };
    case 'rejected':
      return {
        label: 'Declined',
        tone: 'danger',
        icon: 'close-circle-outline',
        title: host ? 'You declined this request' : 'The host declined',
        next: `${b.rejectReason ? `"${b.rejectReason}" ` : ''}No payment was taken.`,
      };
    case 'expired':
      return {
        label: 'Expired',
        tone: 'neutral',
        icon: 'hourglass-outline',
        title: 'Request expired',
        next: host ? 'This request was not answered before its start time.' : `${other} did not answer before the start time. No payment was taken; try another charger.`,
      };
    case 'no_show':
      return {
        label: 'No-show',
        tone: 'warning',
        icon: 'alert-circle-outline',
        title: 'No session',
        next: 'The booking time passed without a charging session being started.',
      };
    case 'disputed':
      return {
        label: 'In review',
        tone: 'warning',
        icon: 'alert-circle-outline',
        title: 'Problem reported',
        next: 'Our support team is looking into the problem you reported. We will message you with the outcome.',
      };
    default:
      return { label: String(b.status), tone: 'neutral', icon: 'information-circle-outline', title: String(b.status), next: '' };
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "19:00" stays as is; an ISO timestamp becomes local "HH:mm". */
export function formatClock(value: string): string {
  if (/^\d{1,2}:\d{2}$/.test(value)) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatSlot(b: Booking): string {
  return `${formatClock(b.startTime)}–${formatClock(b.endTime)}`;
}

/** Today in Pakistan, as YYYY-MM-DD. */
const pktToday = (offsetDays = 0) => new Date(Date.now() + 5 * 3_600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

/** "Today", "Tomorrow", or "Tue, 17 Nov" (dates are Pakistan dates). */
export function formatBookingDate(b: Booking): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(b.date)) {
    if (b.date === pktToday()) return 'Today';
    if (b.date === pktToday(1)) return 'Tomorrow';
    if (b.date === pktToday(-1)) return 'Yesterday';
    return new Date(`${b.date}T00:00:00Z`).toLocaleDateString('en-PK', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  }
  return b.date;
}

/** When the booking starts. */
export function bookingStart(b: Booking): Date | null {
  if (!b.startAt) return null;
  const d = new Date(b.startAt);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatHours(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatKwh(kwh: number): string {
  return `${Number.isInteger(kwh) ? kwh : kwh.toFixed(1)} kWh`;
}

export const PAYMENT_LABEL: Record<PaymentMethodType, string> = {
  raast: 'Raast',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  card: 'Card',
};

export interface PriceBreakdown {
  bayPaisa: number;
  energyPaisa: number;
  overstayPaisa: number;
  totalPaisa: number;
  /** Charge.pk's commission and the host's share of the total. */
  commissionPaisa: number;
  hostPaisa: number;
}

/** The booking's bill: estimated until the session ends, then final from the meter readings. */
export function bookingPriceBreakdown(b: Booking): PriceBreakdown {
  const lines = b.priceLines ?? { bayPaisa: 0, energyPaisa: b.totalCostPaisa, overstayPaisa: 0 };
  return {
    bayPaisa: lines.bayPaisa,
    energyPaisa: lines.energyPaisa,
    overstayPaisa: lines.overstayPaisa,
    totalPaisa: b.totalCostPaisa,
    commissionPaisa: b.platformFeePaisa ?? 0,
    hostPaisa: b.chargerFeePaisa ?? b.totalCostPaisa,
  };
}

export interface RefundPreview {
  percent: number;
  amountPaisa: number;
  rule: string;
}

/** Cancellation policy: everything back until 2 hours before the start (or while still pending), then 50%. */
export function refundPreview(b: Booking, now = new Date()): RefundPreview {
  if (b.status === 'pending') return { percent: 100, amountPaisa: b.totalCostPaisa, rule: 'The host has not accepted yet, so nothing is owed.' };
  const start = bookingStart(b);
  const hoursLeft = start ? (start.getTime() - now.getTime()) / 3_600_000 : Infinity;
  const percent = hoursLeft >= 2 ? 100 : 50;
  return {
    percent,
    amountPaisa: Math.round((b.totalCostPaisa * percent) / 100),
    rule: percent === 100 ? 'Free cancellation until 2 hours before the start time.' : 'It is less than 2 hours before the start time, so half the estimate stays due under the cancellation policy.',
  };
}

/** "+923009876543" → "+92 300 9876543". */
export function formatPkPhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('92') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
  return local.length === 10 ? `+92 ${local.slice(0, 3)} ${local.slice(3)}` : phone;
}

/** "+923009876543" → "3009876543" for PhoneField. */
export function phoneDigits(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('92') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
}
