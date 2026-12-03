import { ADDRESS_REVEAL_HOURS, type BookingDto, type PriceBreakdown } from '@charge-pk/shared';
import type { Booking, Charger, User, Vehicle } from '../../db/schema';
import { displayName } from '../chargers/chargers.dto';
import { breakdown, type Rates } from './pricing';
import { readingsCheckOf, sideOf } from './readings';

export type Party = Pick<User, 'id' | 'name' | 'avatarUrl'>;
export type BookingCharger = Pick<Charger, 'id' | 'name' | 'city' | 'area' | 'street' | 'houseNo' | 'connectors' | 'powerKw' | 'publicLocation' | 'location' | 'accessInstructions'>;

export interface BookingRow {
  booking: Booking;
  charger: BookingCharger;
  driver: Party;
  host: Party;
  vehicle: Pick<Vehicle, 'id' | 'make' | 'model' | 'plateNumber' | 'batteryKwh' | 'connector'>;
  review: { rating: number; comment: string; hostReply: string | null } | null;
  /** A reported problem about this booking is still open. */
  openDispute: boolean;
}

export const ratesOf = (b: Booking): Rates => ({
  energyPerKwhPaisa: b.energyPerKwhPaisa,
  parkingPerHourPaisa: b.parkingPerHourPaisa,
  overstayPerHourPaisa: b.overstayPerHourPaisa,
  commissionBps: b.commissionBps,
});

export const durationMinutes = (b: Pick<Booking, 'startAt' | 'endAt'>) => Math.round((b.endAt.getTime() - b.startAt.getTime()) / 60_000);

/** When the driver of an accepted booking gets the exact address and access instructions. */
export const accessFrom = (b: Pick<Booking, 'startAt'>) => new Date(b.startAt.getTime() - ADDRESS_REVEAL_HOURS * 3_600_000);

/**
 * The host always sees their own address. The driver sees it during and after the session, and
 * before it only once the booking is accepted and starts within ADDRESS_REVEAL_HOURS: accepting a
 * booking (or an instant booking) alone does not hand out a home address.
 */
function driverSeesAccess(b: Booking, now: Date): boolean {
  if (b.status === 'active' || b.status === 'completed') return true;
  return b.status === 'approved' && now >= accessFrom(b);
}

const party = (p: Party) => ({ id: p.id, displayName: displayName(p.name), avatarUrl: p.avatarUrl });

export function finalOf(b: Booking): PriceBreakdown | null {
  if (b.totalPaisa === null || b.energyKwh === null) return null;
  return {
    bayPaisa: b.bayPaisa ?? 0,
    energyPaisa: b.energyPaisa ?? 0,
    overstayPaisa: b.overstayPaisa ?? 0,
    totalPaisa: b.totalPaisa,
    commissionPaisa: b.commissionPaisa ?? 0,
    hostPaisa: b.hostPaisa ?? 0,
    energyKwh: b.energyKwh,
  };
}

/** The only shape a booking leaves the server in. */
export function toBookingDto(r: BookingRow, viewerId: string, unreadMessages: number, now = new Date()): BookingDto {
  const b = r.booking;
  const viewerRole = viewerId === b.hostId ? 'host' : 'driver';
  const showAccess = viewerRole === 'host' || driverSeesAccess(b, now);
  const accessLater = !showAccess && (b.status === 'pending' || b.status === 'approved');
  const c = r.charger;
  return {
    id: b.id,
    status: b.status,
    viewerRole,
    charger: {
      id: c.id,
      name: c.name,
      city: c.city,
      area: c.area,
      connectors: c.connectors,
      powerKw: c.powerKw,
      approxLocation: { lat: Math.round(c.publicLocation.lat * 1e5) / 1e5, lng: Math.round(c.publicLocation.lng * 1e5) / 1e5 },
    },
    access: showAccess
      ? { address: [c.houseNo, c.street, c.area, c.city].filter(Boolean).join(', '), location: { lat: c.location.lat, lng: c.location.lng }, instructions: c.accessInstructions }
      : null,
    accessFrom: accessLater ? accessFrom(b).toISOString() : null,
    driver: party(r.driver),
    host: party(r.host),
    vehicle: { id: r.vehicle.id, make: r.vehicle.make, model: r.vehicle.model, plateNumber: r.vehicle.plateNumber, batteryKwh: r.vehicle.batteryKwh, connector: r.vehicle.connector },
    startAt: b.startAt.toISOString(),
    endAt: b.endAt.toISOString(),
    durationMinutes: durationMinutes(b),
    rates: { energyPerKwhPaisa: b.energyPerKwhPaisa, parkingPerHourPaisa: b.parkingPerHourPaisa, overstayPerHourPaisa: b.overstayPerHourPaisa },
    estimate: breakdown(ratesOf(b), durationMinutes(b), b.estimatedKwh),
    final: finalOf(b),
    meter: {
      startKwh: b.startMeterKwh,
      endKwh: b.endMeterKwh,
      startedAt: b.startedAt?.toISOString() ?? null,
      endedAt: b.endedAt?.toISOString() ?? null,
      startedBy: sideOf(b, b.startedBy),
      endedBy: sideOf(b, b.endedBy),
    },
    readingsCheck: readingsCheckOf(b, r.openDispute, now),
    paymentMethod: b.paymentMethod,
    paymentStatus: 'not_charged',
    cancelledBy: b.cancelledBy,
    cancelReason: b.cancelReason,
    refundPaisa: b.refundPaisa,
    rejectReason: b.rejectReason,
    review: r.review,
    unreadMessages,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}
