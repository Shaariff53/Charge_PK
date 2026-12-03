import { CHARGING_EFFICIENCY, OVERSTAY_GRACE_MINUTES, WEEKDAYS, type PriceBreakdown, type Weekday } from '@charge-pk/shared';

/**
 * Booking money and time rules. Pure functions: everything about what a booking costs is
 * decided here, on the server, in integer paisa.
 */

export interface Rates {
  energyPerKwhPaisa: number;
  parkingPerHourPaisa: number;
  overstayPerHourPaisa: number;
  commissionBps: number;
}

/** Splits a total into Charge.pk's commission and the host's share (rounding in the host's favour). */
export function split(totalPaisa: number, commissionBps: number): { commissionPaisa: number; hostPaisa: number } {
  const commissionPaisa = Math.floor((totalPaisa * commissionBps) / 10_000);
  return { commissionPaisa, hostPaisa: totalPaisa - commissionPaisa };
}

export function bayFee(durationMinutes: number, parkingPerHourPaisa: number): number {
  return Math.round((durationMinutes * parkingPerHourPaisa) / 60);
}

/** Energy a booking can be expected to deliver: charger power over the booked time, capped at the battery. */
export function estimateKwh(durationMinutes: number, powerKw: number, batteryKwh: number): number {
  const theoretical = (durationMinutes / 60) * powerKw * CHARGING_EFFICIENCY;
  return Math.round(Math.min(theoretical, batteryKwh) * 10) / 10;
}

export function breakdown(rates: Rates, durationMinutes: number, energyKwh: number, overstayMinutes = 0): PriceBreakdown {
  const bayPaisa = bayFee(durationMinutes, rates.parkingPerHourPaisa);
  const energyPaisa = Math.round(energyKwh * rates.energyPerKwhPaisa);
  const overstayPaisa = overstayFee(overstayMinutes, rates.overstayPerHourPaisa);
  const totalPaisa = bayPaisa + energyPaisa + overstayPaisa;
  return { bayPaisa, energyPaisa, overstayPaisa, totalPaisa, ...split(totalPaisa, rates.commissionBps), energyKwh: Math.round(energyKwh * 1000) / 1000 };
}

/** Overstay: counted from the end of the grace period, each started half hour at half the hourly rate. */
export function overstayFee(minutesLate: number, overstayPerHourPaisa: number): number {
  if (minutesLate <= OVERSTAY_GRACE_MINUTES) return 0;
  return Math.ceil((minutesLate - OVERSTAY_GRACE_MINUTES) / 30) * Math.round(overstayPerHourPaisa / 2);
}

/** Refund owed when a booking is cancelled (payments are not live yet, so this is recorded, not paid). */
export function refundFor(by: 'driver' | 'host', estimateTotalPaisa: number, startAt: Date, now: Date, lateCancelHours: number): { refundPaisa: number; percent: number } {
  if (by === 'host') return { refundPaisa: estimateTotalPaisa, percent: 100 };
  const hoursBefore = (startAt.getTime() - now.getTime()) / 3_600_000;
  const percent = hoursBefore >= lateCancelHours ? 100 : 50;
  return { refundPaisa: Math.round((estimateTotalPaisa * percent) / 100), percent };
}

/* ---------- Pakistan local time (UTC+5, no daylight saving) ---------- */

const PKT_OFFSET_MS = 5 * 3_600_000;

export function pakistanParts(d: Date): { date: string; minutes: number; weekday: Weekday } {
  const local = new Date(d.getTime() + PKT_OFFSET_MS);
  const jsDay = local.getUTCDay(); // 0 = Sunday
  return {
    date: local.toISOString().slice(0, 10),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    weekday: WEEKDAYS[(jsDay + 6) % 7]!,
  };
}

export const hhmmToMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Start of a Pakistan calendar day, as a UTC instant. */
export function pakistanDayStart(date: string): Date {
  return new Date(Date.parse(`${date}T00:00:00Z`) - PKT_OFFSET_MS);
}
