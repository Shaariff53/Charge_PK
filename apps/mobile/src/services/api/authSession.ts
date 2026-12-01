import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { AuthTokens, DeviceInfo } from '@charge-pk/shared';
import { secureStorage } from './secureStorage';

/**
 * Holds the signed-in session's tokens. The access token is kept in memory only (it lasts
 * 15 minutes); the refresh token is kept in secure storage so the user stays signed in.
 * Tokens are never placed in the Zustand store, which is persisted in plain AsyncStorage.
 */

const KEYS = {
  refreshToken: 'chargepk.refresh_token',
  deviceId: 'chargepk.device_id',
  // Plain AsyncStorage marker. Its absence means a fresh install (see clearIfFreshInstall).
  installMarker: 'chargepk.install_marker',
} as const;

let accessToken: string | null = null;
let accessTokenExpiresAt = 0;

export const authSession = {
  /** Current access token if it is still valid for at least 30 more seconds. */
  getAccessToken(): string | null {
    return accessToken && Date.now() < accessTokenExpiresAt - 30_000 ? accessToken : null;
  },

  getRefreshToken(): Promise<string | null> {
    return secureStorage.get(KEYS.refreshToken);
  },

  async save(tokens: AuthTokens): Promise<void> {
    accessToken = tokens.accessToken;
    accessTokenExpiresAt = Date.now() + tokens.accessTokenExpiresIn * 1000;
    await secureStorage.set(KEYS.refreshToken, tokens.refreshToken);
  },

  async clear(): Promise<void> {
    accessToken = null;
    accessTokenExpiresAt = 0;
    await secureStorage.remove(KEYS.refreshToken);
  },

  /**
   * iOS keeps keychain items after an app is deleted. On the first launch after a
   * (re)install, drop any refresh token a previous install left behind.
   */
  async clearIfFreshInstall(): Promise<void> {
    if (await AsyncStorage.getItem(KEYS.installMarker)) return;
    await this.clear();
    await secureStorage.remove(KEYS.deviceId);
    await AsyncStorage.setItem(KEYS.installMarker, '1');
  },

  /** A random id for this install, created once. The server uses it to keep one session per device. */
  async getDevice(): Promise<DeviceInfo> {
    let id = await secureStorage.get(KEYS.deviceId);
    if (!id) {
      id = Crypto.randomUUID();
      await secureStorage.set(KEYS.deviceId, id);
    }
    const name =
      Platform.OS === 'ios' ? 'iPhone or iPad' : Platform.OS === 'android' ? 'Android phone' : 'Web browser';
    const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
    return { id, name, platform };
  },
};
