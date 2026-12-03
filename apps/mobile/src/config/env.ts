/**
 * Charge.pk app configuration. Only EXPO_PUBLIC_* variables reach the app bundle, and they are
 * public by design: never put a secret in one. All data comes from the API at API_URL.
 */

export interface AppEnvConfig {
  APP_ENV: 'development' | 'staging' | 'production';
  API_URL: string;
  /** Web map styles (MapLibre). Phones use Apple Maps on iOS and Google Maps on Android. */
  MAP_STYLE_URL: string;
  MAP_STYLE_URL_DARK: string;
}

export const ENV: AppEnvConfig = {
  APP_ENV: (process.env.EXPO_PUBLIC_APP_ENV as AppEnvConfig['APP_ENV']) || 'development',
  API_URL: (process.env.EXPO_PUBLIC_API_URL || 'https://api.charge.pk/v1').replace(/\/+$/, ''),
  // OpenFreeMap: free OpenStreetMap tiles with no key and no usage limits. Swap for self-hosted tiles later.
  MAP_STYLE_URL: process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/positron',
  MAP_STYLE_URL_DARK: process.env.EXPO_PUBLIC_MAP_STYLE_URL_DARK || 'https://tiles.openfreemap.org/styles/dark',
};

// A production build must never talk to the API over plain HTTP.
if (ENV.APP_ENV === 'production' && !ENV.API_URL.startsWith('https://')) {
  throw new Error('Production builds must use an https:// EXPO_PUBLIC_API_URL.');
}
