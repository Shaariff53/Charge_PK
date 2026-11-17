import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChargerListingDraft, ChargerStatus, VerificationDocument } from '@/types';
import { ENV } from '@/config/env';

const DRAFT_STORAGE_KEY = 'charge_pk_listing_draft_v1';

export const DEFAULT_SCHEDULE = {
  monday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  tuesday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  wednesday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  thursday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  friday: { enabled: true, startTime: '08:00', endTime: '22:00' },
  saturday: { enabled: true, startTime: '09:00', endTime: '23:00' },
  sunday: { enabled: true, startTime: '09:00', endTime: '23:00' },
};

export function createInitialDraft(hostId = 'usr-901'): ChargerListingDraft {
  return {
    id: `draft-${Date.now()}`,
    hostId,
    currentStep: 1,
    status: 'draft',
    lastSavedAt: new Date().toISOString(),

    // Step 1: Basics
    name: 'DHA Phase 5 Solar EV Bay',
    description:
      'High-speed 11kW Type 2 home charger powered by a 15kW on-grid solar system. Safe gated driveway with shaded parking.',
    photos: [
      {
        uri: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
        gpsStamp: '31.4682° N, 74.4093° E (DHA Lahore)',
        timestamp: '2026-11-17T14:30:00Z',
      },
      {
        uri: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=600&auto=format&fit=crop',
        gpsStamp: '31.4682° N, 74.4093° E (DHA Lahore)',
        timestamp: '2026-11-17T14:31:00Z',
      },
      {
        uri: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=600&auto=format&fit=crop',
        gpsStamp: '31.4682° N, 74.4093° E (DHA Lahore)',
        timestamp: '2026-11-17T14:32:00Z',
      },
    ],

    // Step 2: Location
    city: 'Lahore',
    area: 'DHA Phase 5, Sector C',
    street: 'Street 14, Main Boulevard',
    houseNo: 'House 24-B',
    coordinates: {
      lat: 31.4682,
      lng: 74.4093,
    },
    parkingType: 'driveway',
    accessInstructions:
      'Inform DHA Sector C security checkpost that you are visiting 24-B for verified EV charging. Driveway is on the left.',
    accessType: '24_7',
    isGatedCommunity: true,

    // Step 3: Hardware
    brand: 'Wallbox Pulsar Plus',
    model: 'Type 2 3-Phase Smart',
    hardwareType: 'wallbox',
    currentType: 'AC',
    connectors: ['Type 2'],
    powerKw: 11,
    phase: 'three',
    cableTethered: true,
    ocppSmart: true,

    // Step 4: Compatible Vehicles
    compatibilityMode: 'all_compatible',
    selectedVehicleIds: ['byd-atto-3', 'deepal-s07', 'mg4-ev', 'honri-ve'],

    // Step 5: Energy & Safety
    isSolar: true,
    solarCapacityKw: 15,
    hasBackupPower: true,
    earthingConfirmed: true,
    breakerConfirmed: true,
    electricianInstalled: true,
    safetyAcknowledged: true,

    // Step 6: Pricing
    pricePerHourPkr: 150,
    pricePerKwhPkr: 65,
    idleFeePerHourPkr: 120,
    minBookingHours: 1,
    commissionRate: ENV.COMMISSION_RATE || 0.12,

    // Step 7: Availability
    schedule: DEFAULT_SCHEDULE,
    blockedDates: [],
    bookingMode: 'instant',
    bufferMinutes: 15,

    // Step 8: Verification Documents
    isRentedProperty: false,
    cnicFront: {
      uri: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
    cnicBack: {
      uri: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
    selfie: {
      uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
    utilityBill: {
      uri: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
    chargerNameplatePhoto: {
      uri: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
    breakerPhoto: {
      uri: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    },
  };
}

export class DraftService {
  /**
   * Load draft from AsyncStorage, or create initial draft if none exists.
   */
  static async loadDraft(): Promise<ChargerListingDraft> {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('Failed to load draft from storage:', e);
    }
    const initial = createInitialDraft();
    await this.saveDraft(initial);
    return initial;
  }

  /**
   * Persist draft updates to AsyncStorage immediately.
   */
  static async saveDraft(draft: ChargerListingDraft): Promise<void> {
    try {
      const updated = {
        ...draft,
        lastSavedAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save draft:', e);
    }
  }

  /**
   * Transition draft to 'submitted' / 'in_review'.
   */
  static async submitDraft(draft: ChargerListingDraft): Promise<ChargerListingDraft> {
    const submittedDraft: ChargerListingDraft = {
      ...draft,
      status: 'submitted',
      lastSavedAt: new Date().toISOString(),
    };
    await this.saveDraft(submittedDraft);
    return submittedDraft;
  }

  /**
   * Simulate a verification status change for testing (in_review, changes_requested, approved, rejected, suspended).
   */
  static async setStatus(
    status: ChargerStatus,
    reasons?: Record<string, string>
  ): Promise<ChargerListingDraft> {
    const draft = await this.loadDraft();
    draft.status = status;
    draft.rejectionReasons = reasons;

    if (status === 'changes_requested' && reasons) {
      // Mark specific documents as rejected with reason
      if (reasons.utilityBill && draft.utilityBill) {
        draft.utilityBill.status = 'rejected';
        draft.utilityBill.reason = reasons.utilityBill;
      }
      if (reasons.breakerPhoto && draft.breakerPhoto) {
        draft.breakerPhoto.status = 'rejected';
        draft.breakerPhoto.reason = reasons.breakerPhoto;
      }
      if (reasons.cnicFront && draft.cnicFront) {
        draft.cnicFront.status = 'rejected';
        draft.cnicFront.reason = reasons.cnicFront;
      }
    } else if (status === 'approved') {
      // Mark all documents approved
      ['cnicFront', 'cnicBack', 'selfie', 'utilityBill', 'chargerNameplatePhoto', 'breakerPhoto'].forEach(
        (key) => {
          const doc = (draft as any)[key] as VerificationDocument | undefined;
          if (doc) doc.status = 'approved';
        }
      );
    }

    await this.saveDraft(draft);
    return draft;
  }

  /**
   * Re-upload a rejected document and resubmit for review.
   */
  static async resubmitRejectedDoc(
    docKey: keyof ChargerListingDraft,
    newUri: string
  ): Promise<ChargerListingDraft> {
    const draft = await this.loadDraft();
    const doc = (draft as any)[docKey] as VerificationDocument | undefined;
    if (doc) {
      doc.uri = newUri;
      doc.status = 'pending';
      doc.reason = undefined;
      doc.updatedAt = new Date().toISOString();
    }

    // Check if any other doc is still rejected
    const hasRemainingRejections = Object.values(draft).some(
      (v) => v && typeof v === 'object' && (v as VerificationDocument).status === 'rejected'
    );

    if (!hasRemainingRejections) {
      draft.status = 'in_review';
    }

    await this.saveDraft(draft);
    return draft;
  }

  /**
   * Reset or clear draft to start fresh.
   */
  static async clearDraft(): Promise<ChargerListingDraft> {
    const fresh = createInitialDraft();
    await this.saveDraft(fresh);
    return fresh;
  }
}
