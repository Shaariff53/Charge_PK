import type { ChargerConnectorType, EVVehicle, HostCharger, PaymentMethodType } from '@/types';
import type { BadgeTone, IconName } from '@/ui';

/** A vehicle can use a charger when the connectors match. CCS 2 inlets also take a Type 2 (AC) plug. */
export function isCompatible(charger: Pick<HostCharger, 'connectorType' | 'connectors'>, vehicle?: Pick<EVVehicle, 'connectorType'> | null): boolean {
  if (!vehicle) return true;
  const plugs = charger.connectors ?? [charger.connectorType];
  if (plugs.includes(vehicle.connectorType)) return true;
  return vehicle.connectorType === 'CCS 2' && plugs.includes('Type 2');
}

/** Distances are only known once the phone's location is; unknown ones are negative. */
export const hasDistance = (km: number | null | undefined): km is number => typeof km === 'number' && km >= 0;

export function formatKm(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function formatKw(kw: number): string {
  return `${Number.isInteger(kw) ? kw : kw.toFixed(1)} kW`;
}

/** The public area of a listing ("DHA Phase 5, Lahore"). The street and house stay private until a booking is approved. */
export function publicArea(charger: Pick<HostCharger, 'address' | 'city'>): string {
  const parts = charger.address.split(',').map((p) => p.trim()).filter(Boolean);
  const area = parts[parts.length - 1] ?? '';
  if (!area || area.toLowerCase() === charger.city.toLowerCase()) return charger.city;
  return `${area}, ${charger.city}`;
}

export function availability(charger: Pick<HostCharger, 'available'>): { label: string; tone: BadgeTone; icon: IconName } {
  return charger.available
    ? { label: 'Available', tone: 'success', icon: 'flash' }
    : { label: 'In use', tone: 'warning', icon: 'time' };
}

/* ---------- Filters ---------- */

export const CITY_OPTIONS = ['all', 'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'M-2 Corridor'] as const;
export type CityFilter = (typeof CITY_OPTIONS)[number];
export const cityLabel = (c: CityFilter) => (c === 'all' ? 'All cities' : c === 'M-2 Corridor' ? 'M-2 Motorway' : c);

export interface ExploreFilters {
  query: string;
  city: CityFilter;
  myVehicle: boolean;
  availableNow: boolean;
  solar: boolean;
  fast: boolean;
  connectors: ChargerConnectorType[];
  saved: boolean;
}

export const DEFAULT_FILTERS: ExploreFilters = {
  query: '',
  city: 'all',
  myVehicle: true,
  availableNow: false,
  solar: false,
  fast: false,
  connectors: [],
  saved: false,
};

/** Filters that narrow the results (the search text and the vehicle filter are counted separately). */
export function activeFilterCount(f: ExploreFilters): number {
  return (
    (f.city !== 'all' ? 1 : 0) +
    (f.availableNow ? 1 : 0) +
    (f.solar ? 1 : 0) +
    (f.fast ? 1 : 0) +
    f.connectors.length +
    (f.saved ? 1 : 0)
  );
}

export function applyFilters(
  chargers: HostCharger[],
  f: ExploreFilters,
  vehicle: EVVehicle | undefined,
  favorites: string[]
): HostCharger[] {
  const q = f.query.trim().toLowerCase();
  return chargers.filter((c) => {
    if (f.city !== 'all') {
      if (f.city === 'M-2 Corridor') {
        if (!c.isM2MotorwayCorridor) return false;
      } else if (c.city.toLowerCase() !== f.city.toLowerCase()) return false;
    }
    if (q) {
      const hay = `${c.name} ${c.address} ${c.city} ${c.hostName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.myVehicle && vehicle && !isCompatible(c, vehicle)) return false;
    if (f.availableNow && !c.available) return false;
    if (f.solar && !c.isSolarNetMetered) return false;
    if (f.fast && c.powerKw < 50) return false;
    if (f.connectors.length > 0 && !f.connectors.includes(c.connectorType)) return false;
    if (f.saved && !favorites.includes(c.id)) return false;
    return true;
  });
}

/* ---------- Payments ---------- */

export const PAYMENT_OPTIONS: { id: PaymentMethodType; label: string; description: string; icon: IconName }[] = [
  { id: 'jazzcash', label: 'JazzCash', description: 'Mobile wallet', icon: 'wallet-outline' },
  { id: 'easypaisa', label: 'Easypaisa', description: 'Mobile wallet', icon: 'phone-portrait-outline' },
  { id: 'raast', label: 'Raast', description: 'Instant bank transfer from any Pakistani bank app', icon: 'swap-horizontal-outline' },
  { id: 'card', label: 'Debit or credit card', description: 'Any Pakistani debit or credit card', icon: 'card-outline' },
];

export const paymentLabel = (id: PaymentMethodType) => PAYMENT_OPTIONS.find((p) => p.id === id)?.label ?? id;
