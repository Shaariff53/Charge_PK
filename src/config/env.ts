/**
 * Charge.pk Environment Variables Validator & Config
 * Only EXPO_PUBLIC_* variables are exposed to the client bundle.
 */

export interface AppEnvConfig {
  APP_ENV: 'development' | 'staging' | 'production';
  API_URL: string;
  ENABLE_MOCK_DATA: boolean;
  RAAST_ENABLED: boolean;
  MAPS_PROVIDER: 'google' | 'mapbox' | 'mock';
  DEFAULT_CITY: string;
  COMMISSION_RATE: number;
  ENABLE_DEV_OTP: boolean;
}

export const ENV: AppEnvConfig = {
  APP_ENV: (process.env.EXPO_PUBLIC_APP_ENV as AppEnvConfig['APP_ENV']) || 'development',
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'https://api.charge.pk/v1',
  ENABLE_MOCK_DATA: process.env.EXPO_PUBLIC_ENABLE_MOCK_DATA !== 'false',
  RAAST_ENABLED: process.env.EXPO_PUBLIC_RAAST_ENABLED !== 'false',
  MAPS_PROVIDER: (process.env.EXPO_PUBLIC_MAPS_PROVIDER as AppEnvConfig['MAPS_PROVIDER']) || 'mock',
  DEFAULT_CITY: process.env.EXPO_PUBLIC_DEFAULT_CITY || 'Lahore',
  COMMISSION_RATE: parseFloat(process.env.EXPO_PUBLIC_COMMISSION_RATE || '0.12'),
  ENABLE_DEV_OTP: process.env.EXPO_PUBLIC_ENABLE_DEV_OTP === 'true', // Defaults to FALSE
};

/**
 * Checks whether dev OTP bypass and banners are permitted.
 * Strictly requires BOTH __DEV__ AND EXPO_PUBLIC_ENABLE_DEV_OTP=true.
 */
export const isDevOtpAllowed = (): boolean => {
  return typeof __DEV__ !== 'undefined' && __DEV__ && ENV.ENABLE_DEV_OTP;
};
