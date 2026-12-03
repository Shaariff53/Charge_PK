import type { ChargerDetailDto, ChargerHostDto, ChargerPricing, ChargerReviewDto, ChargerSummaryDto, CreateChargerInput, HostChargerDto, UpdateChargerInput } from '@charge-pk/shared';
import type { Charger, NewCharger } from '../../db/schema';
import { fileUrl } from '../files/files.routes';

/**
 * The only shapes a charger leaves the server in. Drivers get the summary and detail views,
 * which never include the street, house number, exact location or access instructions.
 * Owners and reviewers get the host view. Add fields here deliberately.
 */

export interface HostInfo {
  id: string;
  name: string;
  avatarUrl: string | null;
  createdAt: Date;
}

/** "Hamza Khan" -> "Hamza K.": enough to recognise a host, not to look them up. */
export function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Host';
  const first = parts[0]!;
  const last = parts.length > 1 ? parts[parts.length - 1]! : '';
  return last ? `${first} ${last[0]!.toUpperCase()}.` : first;
}

function toHostDto(h: HostInfo): ChargerHostDto {
  return { id: h.id, displayName: displayName(h.name), avatarUrl: h.avatarUrl, memberSince: h.createdAt.toISOString() };
}

function pricingOf(c: Charger): ChargerPricing {
  return {
    energyPerKwhPaisa: c.energyPerKwhPaisa,
    parkingPerHourPaisa: c.parkingPerHourPaisa,
    overstayPerHourPaisa: c.overstayPerHourPaisa,
    minBookingMinutes: c.minBookingMinutes,
  };
}

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

export function toSummaryDto(c: Charger, host: HostInfo, distanceM: number | null): ChargerSummaryDto {
  return {
    id: c.id,
    name: c.name,
    city: c.city,
    area: c.area,
    approxLocation: { lat: round(c.publicLocation.lat, 5), lng: round(c.publicLocation.lng, 5) },
    distanceKm: distanceM === null ? null : round(distanceM / 1000, 1),
    connectors: c.connectors,
    powerKw: c.powerKw,
    currentType: c.currentType,
    pricing: pricingOf(c),
    isSolar: c.isSolar,
    instantBook: c.instantBook,
    available: !c.paused,
    accessType: c.accessType,
    amenities: c.amenities,
    rating: c.ratingCount > 0 ? Math.round((c.ratingSum / c.ratingCount) * 10) / 10 : null,
    reviewCount: c.ratingCount,
    photos: c.photoIds.map(fileUrl),
    host: toHostDto(host),
  };
}

export function toDetailDto(c: Charger, host: HostInfo, blockedDates: string[], reviews: ChargerReviewDto[] = [], distanceM: number | null = null): ChargerDetailDto {
  return {
    ...toSummaryDto(c, host, distanceM),
    description: c.description,
    parkingType: c.parkingType,
    isGatedCommunity: c.isGatedCommunity,
    brand: c.brand,
    model: c.model,
    hardwareType: c.hardwareType,
    phase: c.phase,
    cableTethered: c.cableTethered,
    ocppSmart: c.ocppSmart,
    solarCapacityKw: c.solarCapacityKw,
    hasBackupPower: c.hasBackupPower,
    schedule: c.schedule,
    bufferMinutes: c.bufferMinutes,
    houseRules: c.houseRules,
    blockedDates,
    reviews,
    createdAt: c.createdAt.toISOString(),
  };
}

export function toHostChargerDto(c: Charger, host: HostInfo, blockedDates: string[], reviews: ChargerReviewDto[] = []): HostChargerDto {
  return {
    ...toDetailDto(c, host, blockedDates, reviews),
    status: c.status,
    paused: c.paused,
    street: c.street,
    houseNo: c.houseNo,
    location: { lat: c.location.lat, lng: c.location.lng },
    accessInstructions: c.accessInstructions,
    safety: {
      earthingConfirmed: c.earthingConfirmed,
      breakerConfirmed: c.breakerConfirmed,
      safetyAcknowledged: c.safetyAcknowledged,
      electricianInstalled: c.electricianInstalled,
    },
    documents: c.documents,
    photoIds: c.photoIds,
    reviewNotes: c.reviewNotes ?? null,
    reviewMessage: c.reviewMessage ?? null,
    submittedAt: c.submittedAt?.toISOString() ?? null,
    approvedAt: c.approvedAt?.toISOString() ?? null,
    updatedAt: c.updatedAt.toISOString(),
  };
}

/** Request fields to table columns (pricing and safety are stored flat). */
export function toColumns(input: UpdateChargerInput | CreateChargerInput): Partial<NewCharger> {
  const { pricing, safety, ...rest } = input;
  return {
    ...rest,
    ...(pricing
      ? {
          energyPerKwhPaisa: pricing.energyPerKwhPaisa,
          parkingPerHourPaisa: pricing.parkingPerHourPaisa,
          overstayPerHourPaisa: pricing.overstayPerHourPaisa,
          minBookingMinutes: pricing.minBookingMinutes,
        }
      : {}),
    ...(safety
      ? {
          earthingConfirmed: safety.earthingConfirmed,
          breakerConfirmed: safety.breakerConfirmed,
          safetyAcknowledged: safety.safetyAcknowledged,
          electricianInstalled: safety.electricianInstalled,
        }
      : {}),
  };
}
