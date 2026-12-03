import type { BookingDto, PriceBreakdown } from '@charge-pk/shared';
import type { Booking, Charger, User, Vehicle } from '../../db/schema';
import { displayName } from '../chargers/chargers.dto';
import { breakdown, type Rates } from './pricing';

export type Party = Pick<User, 'id' | 'name' | 'avatarUrl'>;
export type BookingCharger = Pick<Charger, 'id' | 'name' | 'city' | 'area' | 'street' | 'houseNo' | 'connectors' | 'powerKw' | 'publicLocation' | 'location' | 'accessInstructions'>;

export interface BookingRow {
  booking: Booking;
  charger: BookingCharger;
  driver: Party;
  host: Party;
  vehicle: Pick<Vehicle, 'id' | 'make' | 'model' | 'plateNumber' | 'batteryKwh' | 'connector'>;
  review: { rating: number; comment: string; hostReply: string | null } | null;
}

export const ratesOf = (b: Booking): Rates => ({
  energyPerKwhPaisa: b.energyPerKwhPaisa,
  parkingPerHourPaisa: b.parkingPerHourPaisa,
  overstayPerHourPaisa: b.overstayPerHourPaisa,
  commissionBps: b.commissionBps,
});

export const durationMinutes = (b: Pick<Booking, 'startAt' | 'endAt'>) => Math.round((b.endAt.getTime() - b.startAt.getTime()) / 60_000);

/** Statuses in which the driver may see where the charger is and how to get in. */
const ACCESS_FOR_DRIVER: Booking['status'][] = ['approved', 'active', 'completed'];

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
export function toBookingDto(r: BookingRow, viewerId: string, unreadMessages: number): BookingDto {
  const b = r.booking;
  const viewerRole = viewerId === b.hostId ? 'host' : 'driver';
  const showAccess = viewerRole === 'host' || ACCESS_FOR_DRIVER.includes(b.status);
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
    },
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
