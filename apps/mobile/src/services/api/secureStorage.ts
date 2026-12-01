import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Small key-value storage for secrets (login tokens, the device id).
 *
 * Android and iOS: the OS keychain/keystore through expo-secure-store, readable only while
 * the device is unlocked and never synced or restored to another device.
 *
 * Web: browsers have no equivalent, so values live in sessionStorage. They disappear when
 * the tab closes and are readable by any script on the page. The web app is a preview, not
 * a supported production client; a production web client would need httpOnly cookies.
 */

const NATIVE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const isWeb = Platform.OS === 'web';

function webStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    if (isWeb) return webStorage()?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key, NATIVE_OPTIONS);
  },

  async set(key: string, value: string): Promise<void> {
    if (isWeb) {
      webStorage()?.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, NATIVE_OPTIONS);
  },

  async remove(key: string): Promise<void> {
    if (isWeb) {
      webStorage()?.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key, NATIVE_OPTIONS);
  },
};
