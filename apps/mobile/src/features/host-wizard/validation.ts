import type { ChargerListingDraft } from '@/types';
import {
  createStep1Schema,
  createStep2Schema,
  createStep3Schema,
  createStep4Schema,
  createStep5Schema,
  createStep6Schema,
  createStep7Schema,
  createStep8Schema,
  getMsg,
  WIZARD_ERROR_MESSAGES,
} from '@/utils/wizardValidation';

export type FieldErrors = Record<string, string>;
type Lang = 'en' | 'ur';
type MsgKey = keyof typeof WIZARD_ERROR_MESSAGES.en;

/** Fields in visual order per step, so Continue can jump to the first one with an error. */
export const FIELD_ORDER: Record<number, string[]> = {
  1: ['name', 'description', 'photos'],
  2: ['city', 'area', 'street', 'houseNo', 'coordinates', 'parkingType', 'accessType', 'accessInstructions'],
  3: ['brand', 'model', 'hardwareType', 'connectors', 'powerKw', 'phase'],
  4: ['compatibilityMode', 'selectedVehicleIds'],
  5: ['earthingConfirmed', 'breakerConfirmed', 'electricianInstalled', 'safetyAcknowledged'],
  6: ['pricePerKwhPkr', 'pricePerHourPkr', 'idleFeePerHourPkr', 'minBookingHours'],
  7: ['bookingMode', 'bufferMinutes', 'schedule'],
  8: ['cnicFront', 'cnicBack', 'selfie', 'utilityBill', 'chargerNameplatePhoto', 'breakerPhoto', 'landlordNoc'],
};

/**
 * Friendly message for fields whose schema reports a generic type error (for example a
 * document that was never added is `undefined`, which Zod reports as "Invalid input").
 */
const FALLBACK: Record<string, MsgKey> = {
  name: 'nameRequired',
  description: 'descRequired',
  photos: 'photosMin',
  city: 'cityRequired',
  area: 'areaRequired',
  street: 'streetRequired',
  houseNo: 'houseRequired',
  accessInstructions: 'accessRequired',
  brand: 'brandRequired',
  model: 'modelRequired',
  connectors: 'connectorsRequired',
  powerKw: 'powerMin',
  selectedVehicleIds: 'vehiclesRequired',
  earthingConfirmed: 'earthingRequired',
  breakerConfirmed: 'breakerRequired',
  electricianInstalled: 'electricianRequired',
  safetyAcknowledged: 'safetyRequired',
  pricePerHourPkr: 'priceHourMin',
  pricePerKwhPkr: 'priceKwhRange',
  idleFeePerHourPkr: 'idleFeeMin',
  cnicFront: 'cnicFrontRequired',
  cnicBack: 'cnicBackRequired',
  selfie: 'selfieRequired',
  utilityBill: 'billRequired',
  chargerNameplatePhoto: 'nameplateRequired',
  breakerPhoto: 'breakerPicRequired',
  landlordNoc: 'nocRequired',
};

function parse(step: number, d: ChargerListingDraft, lang: Lang) {
  // Text is trimmed first, so a name of only spaces does not pass.
  switch (step) {
    case 1:
      return createStep1Schema(lang).safeParse({ name: d.name.trim(), description: d.description.trim(), photos: d.photos });
    case 2:
      return createStep2Schema(lang).safeParse({
        city: d.city,
        area: d.area.trim(),
        street: d.street.trim(),
        houseNo: d.houseNo.trim(),
        coordinates: d.coordinates,
        parkingType: d.parkingType,
        accessInstructions: d.accessInstructions.trim(),
        accessType: d.accessType,
        isGatedCommunity: d.isGatedCommunity,
      });
    case 3:
      return createStep3Schema(lang).safeParse({
        brand: d.brand.trim(),
        model: d.model.trim(),
        hardwareType: d.hardwareType,
        currentType: d.currentType,
        connectors: d.connectors,
        powerKw: d.powerKw,
        phase: d.phase,
        cableTethered: d.cableTethered,
        ocppSmart: d.ocppSmart,
      });
    case 4:
      return createStep4Schema(lang).safeParse({ compatibilityMode: d.compatibilityMode, selectedVehicleIds: d.selectedVehicleIds });
    case 5:
      return createStep5Schema(lang).safeParse({
        isSolar: d.isSolar,
        solarCapacityKw: d.solarCapacityKw,
        hasBackupPower: d.hasBackupPower,
        earthingConfirmed: d.earthingConfirmed,
        breakerConfirmed: d.breakerConfirmed,
        electricianInstalled: d.electricianInstalled,
        safetyAcknowledged: d.safetyAcknowledged,
      });
    case 6:
      return createStep6Schema(lang).safeParse({
        pricePerHourPkr: d.pricePerHourPkr,
        pricePerKwhPkr: d.pricePerKwhPkr,
        idleFeePerHourPkr: d.idleFeePerHourPkr,
        minBookingHours: d.minBookingHours,
        commissionRate: d.commissionRate,
      });
    case 7:
      return createStep7Schema().safeParse({
        schedule: d.schedule,
        blockedDates: d.blockedDates,
        bookingMode: d.bookingMode,
        bufferMinutes: d.bufferMinutes,
      });
    case 8:
      return createStep8Schema(lang).safeParse({
        cnicFront: d.cnicFront,
        cnicBack: d.cnicBack,
        selfie: d.selfie,
        utilityBill: d.utilityBill,
        chargerNameplatePhoto: d.chargerNameplatePhoto,
        breakerPhoto: d.breakerPhoto,
        isRentedProperty: d.isRentedProperty,
        landlordNoc: d.landlordNoc,
      });
    default:
      return null;
  }
}

/** Validates one step with the shared Zod schemas. Returns one message per field (empty when valid). */
export function validateStep(step: number, draft: ChargerListingDraft, lang: Lang): FieldErrors {
  const out: FieldErrors = {};
  const result = parse(step, draft, lang);
  if (result && !result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (out[key]) continue;
      const fallback = FALLBACK[key];
      out[key] = issue.code === 'invalid_type' && fallback ? getMsg(fallback, lang) : issue.message;
    }
  }
  // The NOC rule is a whole-form refinement, which Zod skips while other documents are missing.
  // Check it directly so every missing document is reported at once.
  if (step === 8 && draft.isRentedProperty && !draft.landlordNoc?.fileId && !out.landlordNoc) {
    out.landlordNoc = getMsg('nocRequired', lang);
  }
  // The charger's real position, set by the host (no default location).
  if (step === 2) {
    if (!draft.coordinates) out.coordinates = lang === 'ur' ? 'چارجر کا مقام مقرر کریں۔' : 'Set where the charger is: use your current location or paste its coordinates.';
    else delete out.coordinates;
  }
  // Every photo and document must have finished uploading.
  if (step === 1 && draft.photos.some((p) => !p.fileId)) out.photos = 'A photo did not finish uploading. Remove it and add it again.';
  if (step === 8) {
    for (const key of ['cnicFront', 'cnicBack', 'selfie', 'utilityBill', 'chargerNameplatePhoto', 'breakerPhoto'] as const) {
      const doc = draft[key];
      if (doc?.uri && !doc.fileId && !out[key]) out[key] = 'This file did not finish uploading. Add it again.';
    }
  }
  return out;
}

export function firstErrorField(step: number, errors: FieldErrors): string | undefined {
  return (FIELD_ORDER[step] ?? []).find((k) => errors[k]) ?? Object.keys(errors)[0];
}
