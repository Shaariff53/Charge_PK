import { ENV } from '@/config/env';
import type { Booking, BookingStatus, PaymentMethodType } from '@/types';
import type { BadgeTone, IconName } from '@/ui';

export type BookingTab = 'upcoming' | 'past' | 'cancelled';

/** Which statuses show under each tab of the Bookings screen. */
export const BOOKING_TAB_STATUSES: Record<BookingTab, BookingStatus[]> = {
  upcoming: ['pending', 'approved', 'active'],
  past: ['completed', 'no_show', 'disputed'],
  cancelled: ['cancelled', 'rejected'],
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
  switch (b.status) {
    case 'pending':
      return {
        label: 'Awaiting host',
        tone: 'warning',
        icon: 'time-outline',
        title: 'Waiting for the host',
        next: `We sent your request to ${b.hostName}. You will get a notification when they reply. The exact address and chat unlock once they accept.`,
      };
    case 'approved':
      return {
        label: 'Confirmed',
        tone: 'success',
        icon: 'checkmark-circle-outline',
        title: 'Booking confirmed',
        next: 'Drive to the address below at your slot time. Once you have plugged in, tap Start charging.',
      };
    case 'active':
      return {
        label: 'Charging',
        tone: 'primary',
        icon: 'flash-outline',
        title: 'Charging now',
        next: 'Your car is charging. Follow the battery level and cost live on the Charge tab.',
      };
    case 'completed':
      return {
        label: 'Completed',
        tone: 'neutral',
        icon: 'checkmark-done-outline',
        title: 'Charging complete',
        next: b.rating ? 'Thanks for rating this host. Your receipt is below.' : 'How did it go? A quick rating helps other drivers choose.',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        tone: 'danger',
        icon: 'close-circle-outline',
        title: 'Booking cancelled',
        next: b.cancelReason ? `Reason: ${b.cancelReason}.` : 'This booking was cancelled.',
      };
    case 'rejected':
      return {
        label: 'Declined',
        tone: 'danger',
        icon: 'close-circle-outline',
        title: 'The host declined',
        next: 'The host could not take this booking. Your payment is refunded in full.',
      };
    case 'no_show':
      return {
        label: 'No-show',
        tone: 'warning',
        icon: 'alert-circle-outline',
        title: 'Marked as no-show',
        next: 'You did not arrive within 30 minutes of the start time, so the slot was released.',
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

/** "Today", "Tomorrow", "Nov 14, 2026" stay readable; "2026-11-17" becomes "Tue, 17 Nov". */
export function formatBookingDate(b: Booking): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(b.date)) {
    const d = new Date(b.date);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  return b.date;
}

/** Best-effort start time of a booking, used for the cancellation policy. */
export function bookingStart(b: Booking, now = new Date()): Date | null {
  if (b.startTime.includes('T')) {
    const d = new Date(b.startTime);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const [h, m] = b.startTime.split(':').map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return null;
  let d: Date;
  if (b.date === 'Today') d = new Date(now);
  else if (b.date === 'Tomorrow') {
    d = new Date(now);
    d.setDate(d.getDate() + 1);
  } else {
    const parsed = new Date(b.date);
    if (Number.isNaN(parsed.getTime())) return null;
    d = parsed;
  }
  d.setHours(h, m, 0, 0);
  return d;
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
  energyPaisa: number;
  serviceFeePaisa: number;
  /** Service fee as a whole percentage of the energy cost, or null when there is none. */
  serviceFeePercent: number | null;
  totalPaisa: number;
}

/**
 * Splits a booking total into what goes to the host (energy) and the platform service fee.
 * Uses the stored split when present; older bookings without one are derived so the lines
 * always add up to the total.
 */
export function bookingPriceBreakdown(b: Booking): PriceBreakdown {
  const total = b.totalCostPaisa;
  let energy = b.chargerFeePaisa ?? Math.round(b.estimatedKwh * b.ratePerKwhPaisa);
  let fee = b.platformFeePaisa ?? total - energy;
  if (fee < 0 || energy + fee !== total) {
    energy = Math.round(total / (1 + ENV.COMMISSION_RATE));
    fee = total - energy;
  }
  return {
    energyPaisa: energy,
    serviceFeePaisa: fee,
    serviceFeePercent: fee > 0 && energy > 0 ? Math.round((fee / energy) * 100) : null,
    totalPaisa: total,
  };
}

export interface RefundPreview {
  percent: number;
  amountPaisa: number;
  rule: string;
}

/** Cancellation policy: full refund until 2 hours before the start (or while still pending), then 50%. */
export function refundPreview(b: Booking, now = new Date()): RefundPreview {
  let percent = 100;
  let rule = 'Free cancellation until 2 hours before the start time.';
  if (b.status === 'pending') {
    rule = 'The host has not accepted yet, so you get everything back.';
  } else {
    const start = bookingStart(b, now);
    const hoursLeft = start ? (start.getTime() - now.getTime()) / 3_600_000 : Infinity;
    if (hoursLeft <= 2) {
      percent = 50;
      rule = 'It is less than 2 hours before the start time, so half is refunded.';
    }
  }
  return { percent, amountPaisa: Math.round((b.totalCostPaisa * percent) / 100), rule };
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
