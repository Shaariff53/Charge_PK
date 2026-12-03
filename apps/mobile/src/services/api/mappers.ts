import {
  CONNECTOR_LABELS,
  WEEKDAYS,
  type BookingDto,
  type ChargerDetailDto,
  type ChargerSummaryDto,
  type Connector,
  type DisputeDto,
  type HostChargerDto,
  type MessageDto,
  type VehicleDto,
} from '@charge-pk/shared';
import type { Booking, ChargerConnectorType, ChargingSession, ChatMessage, DisputeReport, EVVehicle, HostCharger } from '@/types';
import { assetUrl } from './httpClient';

/** Turns API data into the app's types. All money stays in integer paisa. */

const LABEL_TO_CONNECTOR = Object.fromEntries(Object.entries(CONNECTOR_LABELS).map(([k, v]) => [v, k])) as Record<string, Connector>;
export const connectorLabel = (c: Connector) => CONNECTOR_LABELS[c] as ChargerConnectorType;
export const connectorCode = (label: string): Connector | undefined => LABEL_TO_CONNECTOR[label];

const PARKING_LABEL: Record<string, string> = { driveway: 'Driveway bay', garage: 'Garage bay', street: 'Street bay', shared: 'Shared parking lot' };

/** Pakistan time (UTC+5, no daylight saving) for display. */
export function pakistanTime(iso: string): { date: string; time: string } {
  const local = new Date(Date.parse(iso) + 5 * 3_600_000).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

function hoursOf(schedule: ChargerDetailDto['schedule']): Record<string, string> {
  return Object.fromEntries(
    WEEKDAYS.map((d) => [d[0]!.toUpperCase() + d.slice(1), schedule[d].enabled ? `${schedule[d].start}–${schedule[d].end === '23:59' ? '24:00' : schedule[d].end}` : 'Closed'])
  );
}

export function toHostCharger(dto: ChargerSummaryDto | ChargerDetailDto | HostChargerDto): HostCharger {
  const detail = 'description' in dto ? dto : null;
  const owner = 'status' in dto ? (dto as HostChargerDto) : null;
  return {
    id: dto.id,
    name: dto.name,
    hostName: dto.host.displayName,
    hostId: dto.host.id,
    avatar: assetUrl(dto.host.avatarUrl) ?? '',
    address: `${dto.area}, ${dto.city}`,
    city: dto.city,
    // Unknown (no search point) stays unknown: negative means "do not show a distance".
    distanceKm: dto.distanceKm ?? -1,
    rating: dto.rating ?? 0,
    reviewCount: dto.reviewCount,
    connectorType: connectorLabel(dto.connectors[0]!),
    connectors: dto.connectors.map(connectorLabel),
    powerKw: dto.powerKw,
    ratePerKwhPaisa: dto.pricing.energyPerKwhPaisa,
    unattendedFeePaisa: dto.pricing.overstayPerHourPaisa,
    parkingPerHourPaisa: dto.pricing.parkingPerHourPaisa,
    minBookingMinutes: dto.pricing.minBookingMinutes,
    available: dto.available,
    status: owner?.status ?? 'approved',
    paused: owner?.paused ?? !dto.available,
    isSolarNetMetered: dto.isSolar,
    acceptedPayments: ['raast', 'jazzcash', 'easypaisa', 'card'],
    isM2MotorwayCorridor: dto.city === 'M-2 Corridor',
    amenities: dto.amenities,
    description: detail?.description ?? '',
    parkingInfo: detail ? PARKING_LABEL[detail.parkingType] ?? '' : '',
    // Every listing a driver can see was checked and approved by the Charge.pk team.
    isVerified: (owner?.status ?? 'approved') === 'approved',
    coordinates: dto.approxLocation,
    photos: dto.photos.map((p) => assetUrl(p)!),
    exactAddress: owner ? `${owner.houseNo}, ${owner.street}, ${owner.area}, ${owner.city}` : undefined,
    exactCoordinates: owner?.location,
    houseRules: detail?.houseRules,
    operatingHours: detail ? hoursOf(detail.schedule) : undefined,
    schedule: detail?.schedule,
    isSmartOcpp: detail?.ocppSmart,
    blockedDates: detail?.blockedDates,
    instantBook: dto.instantBook,
    bufferMinutes: detail?.bufferMinutes,
    reviewsList: detail?.reviews.map((r) => ({
      id: r.id,
      author: r.authorName,
      rating: r.rating,
      date: r.createdAt,
      vehicle: r.vehicle,
      comment: r.comment,
      hostReply: r.hostReply ? { replyText: r.hostReply, repliedAt: r.createdAt } : undefined,
    })),
    accessInstructions: owner?.accessInstructions,
    reviewMessage: owner?.reviewMessage,
    reviewNotes: owner?.reviewNotes,
    photoIds: owner?.photoIds,
    documents: owner?.documents,
    createdAt: detail?.createdAt ?? '',
    updatedAt: owner?.updatedAt ?? detail?.createdAt ?? '',
  };
}

export function toBooking(dto: BookingDto): Booking {
  const start = pakistanTime(dto.startAt);
  const end = pakistanTime(dto.endAt);
  const bill = dto.final ?? dto.estimate;
  return {
    id: dto.id,
    chargerId: dto.charger.id,
    chargerName: dto.charger.name,
    hostId: dto.host.id,
    hostName: dto.host.displayName,
    driverName: dto.driver.displayName,
    address: `${dto.charger.area}, ${dto.charger.city}`,
    exactAddress: dto.access?.address,
    accessInstructions: dto.access?.instructions || undefined,
    accessFrom: dto.accessFrom ?? undefined,
    driverId: dto.driver.id,
    vehicleId: dto.vehicle.id,
    vehicleName: `${dto.vehicle.make} ${dto.vehicle.model} (${dto.vehicle.plateNumber})`,
    date: start.date,
    startTime: start.time,
    endTime: end.time,
    startAt: dto.startAt,
    endAt: dto.endAt,
    durationHours: dto.durationMinutes / 60,
    estimatedKwh: bill.energyKwh,
    ratePerKwhPaisa: dto.rates.energyPerKwhPaisa,
    parkingPerHourPaisa: dto.rates.parkingPerHourPaisa,
    overstayPerHourPaisa: dto.rates.overstayPerHourPaisa,
    // The host's share and Charge.pk's commission add up to the total the driver pays.
    chargerFeePaisa: bill.hostPaisa,
    platformFeePaisa: bill.commissionPaisa,
    totalCostPaisa: bill.totalPaisa,
    priceLines: { bayPaisa: bill.bayPaisa, energyPaisa: bill.energyPaisa, overstayPaisa: bill.overstayPaisa },
    isFinal: dto.final !== null,
    meter: dto.meter,
    readingsCheck: dto.readingsCheck,
    refundPaisa: dto.refundPaisa ?? undefined,
    cancelReason: dto.cancelReason ?? undefined,
    cancelledBy: dto.cancelledBy,
    rejectReason: dto.rejectReason,
    rating: dto.review?.rating,
    review: dto.review?.comment,
    hostReply: dto.review?.hostReply ?? null,
    status: dto.status,
    paymentMethod: dto.paymentMethod,
    paymentStatus: dto.paymentStatus,
    viewerRole: dto.viewerRole,
    unreadMessages: dto.unreadMessages,
    isRecurring: false,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

/** A booking whose session is running, as the Charge tab shows it. */
export function toSession(dto: BookingDto): ChargingSession {
  return {
    id: dto.id,
    bookingId: dto.id,
    chargerId: dto.charger.id,
    chargerName: dto.charger.name,
    hostName: dto.host.displayName,
    driverId: dto.driver.id,
    vehicleName: `${dto.vehicle.make} ${dto.vehicle.model} (${dto.vehicle.plateNumber})`,
    startedAt: dto.meter.startedAt ?? dto.startAt,
    startMeterKwh: dto.meter.startKwh ?? 0,
    endAt: dto.endAt,
    estimatedKwh: dto.estimate.energyKwh,
    batteryKwh: dto.vehicle.batteryKwh,
    powerKw: dto.charger.powerKw,
    ratePerKwhPaisa: dto.rates.energyPerKwhPaisa,
    parkingPerHourPaisa: dto.rates.parkingPerHourPaisa,
    overstayPerHourPaisa: dto.rates.overstayPerHourPaisa,
    bayPaisa: dto.estimate.bayPaisa,
    status: 'charging',
  };
}

export function toVehicle(dto: VehicleDto, userId = ''): EVVehicle {
  return {
    id: dto.id,
    userId,
    make: dto.make,
    model: dto.model,
    batteryKwh: dto.batteryKwh,
    connectorType: connectorLabel(dto.connector),
    plateNumber: dto.plateNumber,
    isDefault: dto.isDefault,
    estimatedRangeKm: dto.rangeKm,
    createdAt: dto.createdAt,
  };
}

export function toChatMessage(dto: MessageDto, viewerId: string): ChatMessage {
  return {
    id: dto.id,
    bookingId: dto.bookingId,
    senderId: dto.senderId,
    senderName: dto.senderName,
    senderRole: dto.senderRole,
    text: dto.text,
    createdAt: dto.createdAt,
    isRead: dto.senderId === viewerId || dto.readAt !== null,
  };
}

export function toDispute(dto: DisputeDto, userId: string): DisputeReport {
  return {
    id: dto.id,
    bookingId: dto.bookingId,
    reportedByUserId: userId,
    reason: dto.reason,
    description: dto.description,
    photos: dto.photos.map((p) => assetUrl(p)!),
    contactPhone: '',
    status: dto.status,
    resolutionNote: dto.resolutionNote ?? undefined,
    createdAt: dto.createdAt,
  };
}
