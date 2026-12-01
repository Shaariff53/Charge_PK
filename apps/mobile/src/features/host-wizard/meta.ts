import type { IconName } from '@/ui';
import type { ChargerConnectorType, ChargerListingDraft } from '@/types';

/** The nine wizard steps, in order. `short` feeds the StepIndicator ("Step 3 of 9 · Hardware"). */
export const STEPS = [
  { short: 'Basics', title: 'Name and photos', helper: 'Drivers see this first. A clear name and real photos help them find your bay.' },
  { short: 'Location', title: 'Where is your charger?', helper: 'Drivers see the area on the map. Your access instructions stay private until a booking is confirmed.' },
  { short: 'Hardware', title: 'About your charger', helper: 'Accurate specs make sure only cars that can use your charger book it.' },
  { short: 'Vehicles', title: 'Which cars can charge?', helper: "We match each car's plug against the connectors you picked." },
  { short: 'Energy and safety', title: 'Power and safety', helper: 'Tell drivers about clean energy, and confirm your installation is safe.' },
  { short: 'Pricing', title: 'Set your prices', helper: 'You choose the rates. The platform fee is taken from each booking, and you see exactly what you keep.' },
  { short: 'Availability', title: 'When can drivers book?', helper: 'Choose how bookings are accepted and which days your bay is open.' },
  { short: 'Documents', title: 'Verify your identity', helper: 'We check these before your charger goes live. They are encrypted and only seen by our verification team.' },
  { short: 'Review', title: 'Review and submit', helper: 'Check each section once more. After you submit, our team reviews your listing and documents.' },
] as const;

export const TOTAL_STEPS = STEPS.length;
export const REVIEW_STEP = TOTAL_STEPS;

export const CITY_OPTIONS = [
  { value: 'Lahore', label: 'Lahore', description: 'DHA, Gulberg, Bahria, Model Town' },
  { value: 'Islamabad', label: 'Islamabad', description: 'Blue Area, F-6 to F-11, DHA, Bahria' },
  { value: 'Rawalpindi', label: 'Rawalpindi', description: 'Cantt, Saddar, Chaklala' },
  { value: 'Karachi', label: 'Karachi', description: 'Clifton, DHA, KDA, PECHS' },
  { value: 'Faisalabad', label: 'Faisalabad', description: 'Canal Road, Madina Town' },
  { value: 'Multan', label: 'Multan', description: 'Cantt, Bosan Road' },
  { value: 'Peshawar', label: 'Peshawar', description: 'University Town, Hayatabad' },
  { value: 'M-2 Corridor', label: 'M-2 Motorway corridor', description: 'Bhera and Sukheke rest areas' },
];

export const CONNECTOR_OPTIONS: ChargerConnectorType[] = ['Type 2', 'CCS 2', 'GB/T', '3-Pin UK/PK', 'CHAdeMO'];

export const PARKING_OPTIONS: { value: ChargerListingDraft['parkingType']; label: string; icon: IconName }[] = [
  { value: 'driveway', label: 'Driveway', icon: 'car-outline' },
  { value: 'garage', label: 'Garage', icon: 'home-outline' },
  { value: 'street', label: 'Street bay', icon: 'trail-sign-outline' },
  { value: 'shared', label: 'Shared lot', icon: 'business-outline' },
];

export const HARDWARE_OPTIONS: { value: ChargerListingDraft['hardwareType']; label: string; helper: string }[] = [
  { value: 'wallbox', label: 'Wallbox', helper: 'A fixed AC unit on the wall.' },
  { value: 'portable', label: 'Portable', helper: 'A plug-in charging brick (AC).' },
  { value: 'dc_fast', label: 'DC fast', helper: 'A DC rapid charger, usually 30 kW or more.' },
];

export const POWER_PRESETS = [3.7, 7.4, 11, 22, 50, 120];

export const DAY_LABELS: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export type DocKey = 'cnicFront' | 'cnicBack' | 'selfie' | 'utilityBill' | 'chargerNameplatePhoto' | 'breakerPhoto' | 'landlordNoc';

export interface DocumentMeta {
  key: DocKey;
  title: string;
  hint: string;
  icon: IconName;
  group: 'identity' | 'property' | 'rental';
}

export const DOCUMENTS: DocumentMeta[] = [
  { key: 'cnicFront', title: 'CNIC, front', hint: 'Your valid national identity card.', icon: 'card-outline', group: 'identity' },
  { key: 'cnicBack', title: 'CNIC, back', hint: 'Shows your permanent address.', icon: 'card-outline', group: 'identity' },
  { key: 'selfie', title: 'Selfie', hint: 'A clear photo of your face, to match your CNIC.', icon: 'person-circle-outline', group: 'identity' },
  { key: 'utilityBill', title: 'Electricity bill', hint: 'A recent bill showing the reference number (LESCO, K-Electric, IESCO and others).', icon: 'receipt-outline', group: 'property' },
  { key: 'chargerNameplatePhoto', title: 'Charger nameplate', hint: 'Shows the brand, model, kW rating and CE mark.', icon: 'pricetag-outline', group: 'property' },
  { key: 'breakerPhoto', title: 'Breaker board', hint: 'Shows the dedicated MCB or RCBO for the charger.', icon: 'flash-outline', group: 'property' },
  { key: 'landlordNoc', title: 'Landlord NOC', hint: 'Signed permission from your landlord to share the charger.', icon: 'document-text-outline', group: 'rental' },
];

/** Documents that apply to this draft (the landlord NOC only for rented property). */
export function documentsFor(draft: Pick<ChargerListingDraft, 'isRentedProperty'>): DocumentMeta[] {
  return DOCUMENTS.filter((d) => d.group !== 'rental' || draft.isRentedProperty);
}

/** This build has no file picker yet: "uploads" insert these sample images. */
export const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1563720223185-11003d516935?w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop',
];

export const SAMPLE_DOCUMENTS: Record<DocKey, string> = {
  cnicFront: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
  cnicBack: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
  selfie: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop',
  utilityBill: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop',
  chargerNameplatePhoto: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
  breakerPhoto: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop',
  landlordNoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop',
};

export const MAX_PHOTOS = 8;
export const MIN_PHOTOS = 3;

/** "₨ 57.20" style split of a host price into the platform fee and what the host keeps, all in paisa. */
export function splitEarnings(grossPaisa: number, commissionRate: number) {
  const feePaisa = Math.round(grossPaisa * commissionRate);
  return { grossPaisa, feePaisa, netPaisa: grossPaisa - feePaisa };
}

export function formatKw(kw: number): string {
  return `${Number.isInteger(kw) ? kw : kw.toFixed(1)} kW`;
}
