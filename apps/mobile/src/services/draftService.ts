import AsyncStorage from '@react-native-async-storage/async-storage';
import { COMMISSION_BPS, type CreateChargerBody, type VerificationDocuments } from '@charge-pk/shared';
import type { ChargerListingDraft } from '@/types';
import { connectorCode } from './api/mappers';

/**
 * The listing wizard's draft, kept on the phone until the host submits it to the API.
 * (v2: drafts from older builds held sample images instead of uploads, so they are not reused.)
 */
const DRAFT_STORAGE_KEY = 'charge_pk_listing_draft_v2';

export const DEFAULT_SCHEDULE = {
  monday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  tuesday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  wednesday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  thursday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  friday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  saturday: { enabled: true, startTime: '09:00', endTime: '22:00' },
  sunday: { enabled: true, startTime: '09:00', endTime: '22:00' },
};

/** An empty listing: the host fills in every detail about their own charger. */
export function createInitialDraft(hostId = '', city = ''): ChargerListingDraft {
  return {
    id: `draft-${Date.now()}`,
    hostId,
    currentStep: 1,
    status: 'draft',
    lastSavedAt: new Date().toISOString(),
    name: '',
    description: '',
    photos: [],
    city,
    area: '',
    street: '',
    houseNo: '',
    coordinates: null,
    parkingType: 'driveway',
    accessInstructions: '',
    accessType: 'restricted',
    isGatedCommunity: false,
    brand: '',
    model: '',
    hardwareType: 'wallbox',
    currentType: 'AC',
    connectors: ['Type 2'],
    powerKw: 7.4,
    phase: 'single',
    cableTethered: true,
    ocppSmart: false,
    compatibilityMode: 'all_compatible',
    selectedVehicleIds: [],
    isSolar: false,
    solarCapacityKw: undefined,
    hasBackupPower: false,
    earthingConfirmed: false,
    breakerConfirmed: false,
    electricianInstalled: false,
    safetyAcknowledged: false,
    pricePerHourPkr: 100,
    pricePerKwhPkr: 60,
    idleFeePerHourPkr: 100,
    minBookingHours: 1,
    commissionRate: COMMISSION_BPS / 10_000,
    schedule: DEFAULT_SCHEDULE,
    blockedDates: [],
    bookingMode: 'manual',
    bufferMinutes: 15,
    isRentedProperty: false,
  };
}

/** The API's listing body from a finished draft. Uploads must have finished (every file has an id). */
export function draftToListing(d: ChargerListingDraft): CreateChargerBody {
  if (!d.coordinates) throw new Error('Set where the charger is first.');
  const doc = (key: 'cnicFront' | 'cnicBack' | 'utilityBill' | 'selfie' | 'landlordNoc' | 'chargerNameplatePhoto' | 'breakerPhoto') => d[key]?.fileId;
  const documents: VerificationDocuments = {
    cnicFront: doc('cnicFront') ?? '',
    cnicBack: doc('cnicBack') ?? '',
    utilityBill: doc('utilityBill') ?? '',
    ...(doc('selfie') ? { selfie: doc('selfie') } : {}),
    ...(d.isRentedProperty && doc('landlordNoc') ? { landlordNoc: doc('landlordNoc') } : {}),
    ...(doc('chargerNameplatePhoto') ? { chargerNameplatePhoto: doc('chargerNameplatePhoto') } : {}),
    ...(doc('breakerPhoto') ? { breakerPhoto: doc('breakerPhoto') } : {}),
  };
  const day = (k: keyof typeof DEFAULT_SCHEDULE) => {
    const v = d.schedule[k] ?? DEFAULT_SCHEDULE[k];
    return { enabled: v.enabled, start: v.startTime, end: v.endTime === '24:00' ? '23:59' : v.endTime };
  };
  return {
    name: d.name.trim(),
    description: d.description.trim(),
    city: d.city as CreateChargerBody['city'],
    area: d.area.trim(),
    street: d.street.trim(),
    houseNo: d.houseNo.trim(),
    location: { lat: Math.round(d.coordinates.lat * 1e6) / 1e6, lng: Math.round(d.coordinates.lng * 1e6) / 1e6 },
    accessType: d.accessType,
    isGatedCommunity: d.isGatedCommunity,
    brand: d.brand.trim(),
    model: d.model.trim(),
    hardwareType: d.hardwareType,
    currentType: d.currentType,
    connectors: d.connectors.map((c) => connectorCode(c)).filter((c): c is NonNullable<typeof c> => !!c),
    powerKw: d.powerKw,
    phase: d.phase,
    cableTethered: d.cableTethered,
    ocppSmart: d.ocppSmart,
    isSolar: d.isSolar,
    solarCapacityKw: d.isSolar ? (d.solarCapacityKw ?? null) : null,
    hasBackupPower: d.hasBackupPower,
    safety: {
      earthingConfirmed: d.earthingConfirmed as true,
      breakerConfirmed: d.breakerConfirmed as true,
      safetyAcknowledged: d.safetyAcknowledged as true,
      electricianInstalled: d.electricianInstalled,
    },
    documents,
    parkingType: d.parkingType,
    accessInstructions: d.accessInstructions.trim(),
    pricing: {
      energyPerKwhPaisa: Math.round((d.pricePerKwhPkr ?? 60) * 100),
      parkingPerHourPaisa: Math.round(d.pricePerHourPkr * 100),
      overstayPerHourPaisa: Math.round(d.idleFeePerHourPkr * 100),
      minBookingMinutes: Math.min(480, Math.max(30, Math.round(d.minBookingHours * 2) * 30)),
    },
    schedule: {
      monday: day('monday'),
      tuesday: day('tuesday'),
      wednesday: day('wednesday'),
      thursday: day('thursday'),
      friday: day('friday'),
      saturday: day('saturday'),
      sunday: day('sunday'),
    },
    instantBook: d.bookingMode === 'instant',
    bufferMinutes: Math.min(120, Math.max(0, d.bufferMinutes)),
    amenities: [],
    houseRules: [],
    photoIds: d.photos.map((p) => p.fileId).filter((id): id is string => !!id),
  };
}

export class DraftService {
  /** The saved draft, or a new empty one. */
  static async loadDraft(hostId = '', city = ''): Promise<ChargerListingDraft> {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as ChargerListingDraft;
    } catch {
      // A damaged draft is replaced by a new one below.
    }
    const initial = createInitialDraft(hostId, city);
    await this.saveDraft(initial);
    return initial;
  }

  static async saveDraft(draft: ChargerListingDraft): Promise<void> {
    try {
      await AsyncStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...draft, lastSavedAt: new Date().toISOString() }));
    } catch {
      // Saving is best effort: the wizard keeps the draft in memory.
    }
  }

  /** The saved draft, or null when there is none (does not create one). */
  static async peekDraft(): Promise<ChargerListingDraft | null> {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ChargerListingDraft) : null;
    } catch {
      return null;
    }
  }

  /** Forget the draft (after it has been submitted, or when the host starts over). */
  static async clearDraft(): Promise<void> {
    await AsyncStorage.removeItem(DRAFT_STORAGE_KEY);
  }
}
