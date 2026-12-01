/**
 * Charge.pk Environment Variables Validator & Config
 * Only EXPO_PUBLIC_* variables are exposed to the client bundle. They are public by design:
 * never put a secret in one.
 */

/** Data services that can be switched from mock data to the real API, one at a time. */
export const API_SERVICE_NAMES = [
  'auth',
  'chargers',
  'bookings',
  'vehicles',
  'sessions',
  'payouts',
  'chat',
  'disputes',
] as const;
export type ApiServiceName = (typeof API_SERVICE_NAMES)[number];

export interface AppEnvConfig {
  APP_ENV: 'development' | 'staging' | 'production';
  API_URL: string;
  /** Services served by the real API. Every other service uses in-app mock data. */
  API_SERVICES: ApiServiceName[];
  RAAST_ENABLED: boolean;
  /** Web map styles (MapLibre). Phones use Apple Maps on iOS and Google Maps on Android. */
  MAP_STYLE_URL: string;
  MAP_STYLE_URL_DARK: string;
  DEFAULT_CITY: string;
  COMMISSION_RATE: number;
  ENABLE_DEV_OTP: boolean;
}

function parseServices(raw: string | undefined): ApiServiceName[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is ApiServiceName => (API_SERVICE_NAMES as readonly string[]).includes(s));
}

export const ENV: AppEnvConfig = {
  APP_ENV: (process.env.EXPO_PUBLIC_APP_ENV as AppEnvConfig['APP_ENV']) || 'development',
  API_URL: (process.env.EXPO_PUBLIC_API_URL || 'https://api.charge.pk/v1').replace(/\/+$/, ''),
  API_SERVICES: parseServices(process.env.EXPO_PUBLIC_API_SERVICES),
  RAAST_ENABLED: process.env.EXPO_PUBLIC_RAAST_ENABLED !== 'false',
  // OpenFreeMap: free OpenStreetMap tiles with no key and no usage limits. Swap for self-hosted tiles later.
  MAP_STYLE_URL: process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/positron',
  MAP_STYLE_URL_DARK: process.env.EXPO_PUBLIC_MAP_STYLE_URL_DARK || 'https://tiles.openfreemap.org/styles/dark',
  DEFAULT_CITY: process.env.EXPO_PUBLIC_DEFAULT_CITY || 'Lahore',
  COMMISSION_RATE: parseFloat(process.env.EXPO_PUBLIC_COMMISSION_RATE || '0.12'),
  ENABLE_DEV_OTP: process.env.EXPO_PUBLIC_ENABLE_DEV_OTP === 'true', // Defaults to FALSE
};

export function isApiService(name: ApiServiceName): boolean {
  return ENV.API_SERVICES.includes(name);
}

// A production build must never fall back to mock login or talk to the API over plain HTTP.
if (ENV.APP_ENV === 'production') {
  if (!isApiService('auth')) {
    throw new Error('Production builds must set EXPO_PUBLIC_API_SERVICES to include "auth".');
  }
  if (!ENV.API_URL.startsWith('https://')) {
    throw new Error('Production builds must use an https:// EXPO_PUBLIC_API_URL.');
  }
}

/**
 * Checks whether dev OTP bypass and banners are permitted.
 * Strictly requires BOTH __DEV__ AND EXPO_PUBLIC_ENABLE_DEV_OTP=true, and only applies
 * to mock login: the real API never accepts a fixed code.
 */
export const isDevOtpAllowed = (): boolean => {
  return typeof __DEV__ !== 'undefined' && __DEV__ && ENV.ENABLE_DEV_OTP && !isApiService('auth');
};
