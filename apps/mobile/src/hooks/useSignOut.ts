import { useCallback } from 'react';
import { authRepository } from '@/services';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/store/appStore';

/**
 * Signs the user out everywhere it matters: the server session is revoked, tokens are
 * deleted from secure storage, cached data from this account is dropped, and the UI resets.
 * Use this for every "Log out" button instead of the store's logout() alone.
 */
export function useSignOut(): () => Promise<void> {
  const logout = useAppStore((state) => state.logout);
  return useCallback(async () => {
    try {
      await authRepository.logout();
    } catch {
      // Offline or already signed out on the server: this device still forgets the session.
    }
    queryClient.clear();
    logout();
  }, [logout]);
}
