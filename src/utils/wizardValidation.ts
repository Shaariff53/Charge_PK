import { z } from 'zod';
import { ChargerConnectorType } from '@/types';

/**
 * Charge.pk Multi-Step Listing Wizard Zod Validation Schemas
 * Supports localized error mapping for English and Urdu.
 */

export interface ValidationMessages {
  en: Record<string, string>;
  ur: Record<string, string>;
}

export const WIZARD_ERROR_MESSAGES: ValidationMessages = {
  en: {
    nameRequired: 'Charger name must be between 3 and 60 characters.',
    descRequired: 'Please provide at least 10 characters describing your charger.',
    photosMin: 'Please capture at least 3 photos (up to 8).',
    photosMax: 'Maximum 8 photos allowed.',
    cityRequired: 'Please select a primary city in Pakistan.',
    areaRequired: 'Area / Sector / Phase is required (e.g. DHA Phase 5).',
    streetRequired: 'Street or road name is required.',
    houseRequired: 'House, building, or plot number is required.',
    accessRequired: 'Please write access instructions (e.g. gate security protocol).',
    brandRequired: 'Charger brand is required (e.g. Wallbox, ABB, Tesla).',
    modelRequired: 'Charger model is required.',
    connectorsRequired: 'Please select at least one charging connector.',
    powerMin: 'Power output must be at least 1 kW.',
    powerMax: 'Power output cannot exceed 350 kW.',
    vehiclesRequired: 'Please select at least one compatible vehicle or choose all.',
    earthingRequired: 'Dedicated earthing/ground rod confirmation is mandatory for safety.',
    breakerRequired: 'Dedicated MCB/RCBO breaker confirmation is required.',
    electricianRequired: 'Declaration of installation by certified electrician is required.',
    safetyRequired: 'You must acknowledge NEPRA domestic charging safety standards.',
    priceHourMin: 'Hourly rate must be at least ₨ 50.',
    priceKwhRange: 'Rate per kWh must be between ₨ 20 and ₨ 250.',
    idleFeeMin: 'Overstay fee cannot be negative.',
    cnicFrontRequired: 'CNIC front photo is required for identity verification.',
    cnicBackRequired: 'CNIC back photo is required.',
    selfieRequired: 'A live host selfie photo is required.',
    billRequired: 'A recent utility electricity bill (LESCO, KE, IESCO, etc.) is required.',
    nameplateRequired: 'Charger rating nameplate photo is required.',
    breakerPicRequired: 'Circuit breaker / distribution box photo is required.',
    nocRequired: 'Landlord NOC is required for rented properties.',
  },
  ur: {
    nameRequired: 'چارجر کا نام 3 سے 60 حروف پر مشتمل ہونا چاہیے۔',
    descRequired: 'براہ کرم چارجر کی کم از کم 10 حروف پر مشتمل تفصیل فراہم کریں۔',
    photosMin: 'براہ کرم کم از کم 3 تصاویر اپ لوڈ کریں (زیادہ سے زیادہ 8)۔',
    photosMax: 'زیادہ سے زیادہ 8 تصاویر کی اجازت ہے۔',
    cityRequired: 'براہ کرم پاکستان کا بنیادی شہر منتخب کریں۔',
    areaRequired: 'علاقہ / فیز درج کرنا ضروری ہے (مثلاً ڈی ایچ اے فیز 5)۔',
    streetRequired: 'گلی یا سڑک کا نام درج کرنا ضروری ہے۔',
    houseRequired: 'مکان یا پلاٹ نمبر درج کرنا ضروری ہے۔',
    accessRequired: 'پارکنگ اور گیٹ رسائی کی ہدایات لکھیں۔',
    brandRequired: 'چارجر کا برانڈ درج کرنا ضروری ہے (مثلاً وال باکس، اے بی بی)۔',
    modelRequired: 'چارجر کا ماڈل درج کرنا ضروری ہے۔',
    connectorsRequired: 'کم از کم ایک کنیکٹر منتخب کریں۔',
    powerMin: 'پاور کم از کم 1 کلو واٹ ہونی چاہیے۔',
    powerMax: 'پاور 350 کلو واٹ سے زیادہ نہیں ہو سکتی۔',
    vehiclesRequired: 'کم از کم ایک گاڑی منتخب کریں یا تمام منتخب کریں۔',
    earthingRequired: 'حفاظت کے لیے مخصوص ارتھنگ وائرنگ کی تصدیق لازمی ہے۔',
    breakerRequired: 'وقف شدہ بریکر (MCB/RCBO) کی تصدیق لازمی ہے۔',
    electricianRequired: 'تصدیق شدہ الیکٹریشن کی تنصیب کا اقرار ضروری ہے۔',
    safetyRequired: 'حفاظتی اور نیپرا قوانین کی پاسداری کا اقرار لازمی ہے۔',
    priceHourMin: 'فی گھنٹہ ریٹ کم از کم 50 روپے ہونا چاہیے۔',
    priceKwhRange: 'فی یونٹ ریٹ 20 سے 250 روپے کے درمیان ہونا چاہیے۔',
    idleFeeMin: 'اضافی پارکنگ فیس منفی نہیں ہو سکتی۔',
    cnicFrontRequired: 'شناختی کارڈ (CNIC) کے سامنے کا رخ ضروری ہے۔',
    cnicBackRequired: 'شناختی کارڈ (CNIC) کا پچھلا رخ ضروری ہے۔',
    selfieRequired: 'تصدیق کے لیے میزبان کی سیلفی تصویر لازمی ہے۔',
    billRequired: 'بجلی کا حالیہ بل (لیسکو، کے الیکٹرک، آئیسکو) لازمی ہے۔',
    nameplateRequired: 'چارجر کی تصدیقی نیم پلیٹ تصویر لازمی ہے۔',
    breakerPicRequired: 'بریکر اور وال باکس وائرنگ کی تصویر لازمی ہے۔',
    nocRequired: 'کرائے کے گھر کے لیے مالک مکان کا این او سی لازمی ہے۔',
  },
};

export function getMsg(key: keyof typeof WIZARD_ERROR_MESSAGES.en, lang: 'en' | 'ur' = 'en'): string {
  const dict = WIZARD_ERROR_MESSAGES[lang] || WIZARD_ERROR_MESSAGES.en;
  return dict[key] || WIZARD_ERROR_MESSAGES.en[key];
}

// ---------------------------------------------------------------------------
// Step 1: Basics Schema
// ---------------------------------------------------------------------------
export const createStep1Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    name: z
      .string()
      .min(3, getMsg('nameRequired', lang))
      .max(60, getMsg('nameRequired', lang)),
    description: z.string().min(10, getMsg('descRequired', lang)),
    photos: z
      .array(
        z.object({
          uri: z.string().min(1),
          gpsStamp: z.string().optional(),
          timestamp: z.string(),
        })
      )
      .min(3, getMsg('photosMin', lang))
      .max(8, getMsg('photosMax', lang)),
  });

// ---------------------------------------------------------------------------
// Step 2: Location Schema
// ---------------------------------------------------------------------------
export const createStep2Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    city: z.string().min(2, getMsg('cityRequired', lang)),
    area: z.string().min(2, getMsg('areaRequired', lang)),
    street: z.string().min(2, getMsg('streetRequired', lang)),
    houseNo: z.string().min(1, getMsg('houseRequired', lang)),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    parkingType: z.enum(['driveway', 'garage', 'street', 'shared']),
    accessInstructions: z.string().min(5, getMsg('accessRequired', lang)),
    accessType: z.enum(['24_7', 'restricted']),
    isGatedCommunity: z.boolean(),
  });

// ---------------------------------------------------------------------------
// Step 3: Hardware Schema
// ---------------------------------------------------------------------------
export const createStep3Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    brand: z.string().min(2, getMsg('brandRequired', lang)),
    model: z.string().min(1, getMsg('modelRequired', lang)),
    hardwareType: z.enum(['wallbox', 'portable', 'dc_fast']),
    currentType: z.enum(['AC', 'DC']),
    connectors: z
      .array(z.enum(['Type 2', 'CCS 2', 'CHAdeMO', '3-Pin UK/PK', 'GB/T']))
      .min(1, getMsg('connectorsRequired', lang)),
    powerKw: z
      .number()
      .min(1, getMsg('powerMin', lang))
      .max(350, getMsg('powerMax', lang)),
    phase: z.enum(['single', 'three']),
    cableTethered: z.boolean(),
    ocppSmart: z.boolean(),
  });

// ---------------------------------------------------------------------------
// Step 4: Compatible Vehicles Schema
// ---------------------------------------------------------------------------
export const createStep4Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    compatibilityMode: z.enum(['all_compatible', 'custom_selection']),
    selectedVehicleIds: z.array(z.string()),
  }).refine(
    (data) => {
      if (data.compatibilityMode === 'custom_selection') {
        return data.selectedVehicleIds.length > 0;
      }
      return true;
    },
    {
      message: getMsg('vehiclesRequired', lang),
      path: ['selectedVehicleIds'],
    }
  );

// ---------------------------------------------------------------------------
// Step 5: Energy & Safety Schema
// ---------------------------------------------------------------------------
export const createStep5Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    isSolar: z.boolean(),
    solarCapacityKw: z.number().optional(),
    hasBackupPower: z.boolean(),
    earthingConfirmed: z.literal(true, {
      message: getMsg('earthingRequired', lang),
    }),
    breakerConfirmed: z.literal(true, {
      message: getMsg('breakerRequired', lang),
    }),
    electricianInstalled: z.literal(true, {
      message: getMsg('electricianRequired', lang),
    }),
    safetyAcknowledged: z.literal(true, {
      message: getMsg('safetyRequired', lang),
    }),
  });

// ---------------------------------------------------------------------------
// Step 6: Pricing Schema
// ---------------------------------------------------------------------------
export const createStep6Schema = (lang: 'en' | 'ur' = 'en') =>
  z.object({
    pricePerHourPkr: z.number().min(50, getMsg('priceHourMin', lang)),
    pricePerKwhPkr: z
      .number()
      .min(20, getMsg('priceKwhRange', lang))
      .max(250, getMsg('priceKwhRange', lang))
      .optional(),
    idleFeePerHourPkr: z.number().min(0, getMsg('idleFeeMin', lang)),
    minBookingHours: z.number().min(1).max(12),
    commissionRate: z.number(),
  });

// ---------------------------------------------------------------------------
// Step 7: Availability Schema
// ---------------------------------------------------------------------------
export const createStep7Schema = () =>
  z.object({
    schedule: z.record(
      z.string(),
      z.object({
        enabled: z.boolean(),
        startTime: z.string(),
        endTime: z.string(),
      })
    ),
    blockedDates: z.array(z.string()),
    bookingMode: z.enum(['instant', 'manual']),
    bufferMinutes: z.number().min(0),
  });

// ---------------------------------------------------------------------------
// Step 8: Verification Documents Schema
// ---------------------------------------------------------------------------
export const createStep8Schema = (lang: 'en' | 'ur' = 'en') =>
  z
    .object({
      cnicFront: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('cnicFrontRequired', lang)),
      cnicBack: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('cnicBackRequired', lang)),
      selfie: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('selfieRequired', lang)),
      utilityBill: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('billRequired', lang)),
      chargerNameplatePhoto: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('nameplateRequired', lang)),
      breakerPhoto: z
        .object({ uri: z.string().min(1) })
        .refine((val) => !!val?.uri, getMsg('breakerPicRequired', lang)),
      isRentedProperty: z.boolean(),
      landlordNoc: z.object({ uri: z.string() }).optional(),
    })
    .refine(
      (data) => {
        if (data.isRentedProperty && (!data.landlordNoc || !data.landlordNoc.uri)) {
          return false;
        }
        return true;
      },
      {
        message: getMsg('nocRequired', lang),
        path: ['landlordNoc'],
      }
    );
