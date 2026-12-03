import { and, eq, isNotNull, lte, or, sql, type SQL } from 'drizzle-orm';
import { READINGS_CHECK_HOURS, type ReadingsCheckDto } from '@charge-pk/shared';
import { bookings, disputes, type Booking } from '../../db/schema';

/**
 * Checking meter readings. One person enters each reading, and the bill (and the host's earnings)
 * follow from them, so after charging the other person checks them:
 *  - whoever did not enter the end reading confirms them, or reports a problem;
 *  - without either, they stand READINGS_CHECK_HOURS after charging finished;
 *  - readings showing more energy than the charger could deliver in that time never stand on their
 *    own: the other person or a Charge.pk admin has to confirm them;
 *  - while a reported problem about the booking is open, the host cannot withdraw its earnings.
 */

/** A reading more than this far above what the car's battery can take is a typo, and is refused. */
export const METER_SLACK_KWH = 5;

/** Allowance over the charger's rated power, and a fixed allowance for meter rounding. */
const POWER_MARGIN = 1.2;
const ROUNDING_KWH = 1;

/** The most energy a charger of `powerKw` can plausibly deliver in `minutes`. */
export function plausibleKwh(powerKw: number, minutes: number): number {
  return Math.round((powerKw * (Math.max(0, minutes) / 60) * POWER_MARGIN + ROUNDING_KWH) * 10) / 10;
}

export const sideOf = (b: Pick<Booking, 'driverId' | 'hostId'>, userId: string | null): 'driver' | 'host' | null =>
  userId === null ? null : userId === b.hostId ? 'host' : userId === b.driverId ? 'driver' : null;

/** An open (not yet resolved or closed) reported problem about the booking, as an SQL condition. */
export const hasOpenDispute = (): SQL =>
  sql`exists (select 1 from ${disputes} where ${disputes.bookingId} = ${bookings.id} and ${disputes.status} in ('submitted', 'under_review'))`;

/** Completed bookings whose earnings the host can withdraw: readings confirmed or past the check window, and no open report. */
export const settledBookings = (): SQL =>
  and(
    eq(bookings.status, 'completed'),
    or(
      isNotNull(bookings.readingsConfirmedAt),
      and(eq(bookings.readingsUnusual, false), lte(bookings.endedAt, sql`now() - make_interval(hours => ${READINGS_CHECK_HOURS})`))
    ),
    sql`not ${hasOpenDispute()}`
  )!;

export function readingsCheckOf(b: Booking, openDispute: boolean, now: Date): ReadingsCheckDto | null {
  if (b.status !== 'completed' || !b.endedAt) return null;
  const by = b.endedBy === b.hostId ? 'driver' : 'host';
  const autoAt = b.readingsUnusual ? null : new Date(b.endedAt.getTime() + READINGS_CHECK_HOURS * 3_600_000);
  let confirmedAt: Date | null = b.readingsConfirmedAt;
  let confirmedBy: ReadingsCheckDto['confirmedBy'] = null;
  if (confirmedAt) confirmedBy = b.readingsConfirmedBy === null ? 'automatic' : (sideOf(b, b.readingsConfirmedBy) ?? 'charge_pk');
  else if (autoAt && now >= autoAt) {
    confirmedAt = autoAt;
    confirmedBy = 'automatic';
  }
  return {
    by,
    confirmedAt: confirmedAt?.toISOString() ?? null,
    confirmedBy,
    autoConfirmAt: autoAt?.toISOString() ?? null,
    unusual: b.readingsUnusual,
    onHold: openDispute,
  };
}
