import { useEffect } from 'react';
import { isApiService } from '@/config/env';
import { authRepository } from '@/services';
import { authSession } from '@/services/api/authSession';
import { setSessionEndedHandler } from '@/services/api/httpClient';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/store/appStore';

function waitForHydration(): Promise<void> {
  return new Promise((resolve) => {
    if (useAppStore.persist.hasHydrated()) resolve();
    else useAppStore.persist.onFinishHydration(() => resolve());
  });
}

/**
 * Runs once at startup. With real login enabled it reconciles the saved UI state with the
 * session in secure storage, so the app never shows someone as signed in without a valid session.
 * Sets `sessionReady` when done; the entry screen waits for it before routing.
 */
export function useSessionBootstrap(): void {
  useEffect(() => {
    // If the server ends the session (revoked, expired, stolen token), sign the UI out.
    setSessionEndedHandler(() => {
      queryClient.clear();
      useAppStore.getState().logout();
    });

    let cancelled = false;
    (async () => {
      await waitForHydration();
      if (!isApiService('auth')) return;

      await authSession.clearIfFreshInstall();
      const store = useAppStore.getState();
      const hasSession = Boolean(await authSession.getRefreshToken());

      if (!hasSession) {
        // Saved UI state from mock mode or an older install, with no real session behind it.
        if (store.isSignedIn || store.user) store.logout();
        return;
      }
      if (!store.isSignedIn) {
        // Sign-up was abandoned after the code was verified: revoke that half-finished session.
        await authRepository.logout().catch(() => undefined);
        return;
      }
      {
        try {
          const user = await authRepository.getCurrentUser();
          if (user && !cancelled) store.setUser(user);
        } catch {
          // Offline: keep the cached profile. A rejected session is handled by the handler above.
        }
      }
    })().finally(() => {
      if (!cancelled) useAppStore.getState().setSessionReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);
}
