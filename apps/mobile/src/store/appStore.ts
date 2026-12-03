import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, UserRole } from '@/types';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface TempAuthState {
  phone: string;
  isNewUser?: boolean;
  userId?: string;
  devCode?: string;
}

interface AppState {
  user: UserProfile | null;
  /**
   * Whether this device has a signed-in session. Never holds a token: real tokens live in
   * secure storage (src/services/api/authSession.ts), because this store is saved in plain AsyncStorage.
   */
  isSignedIn: boolean;
  /** Not persisted. True once startup has checked the stored session (see useSessionBootstrap). */
  sessionReady: boolean;
  activeRole: UserRole;
  language: 'en' | 'ur';
  /** Light, dark, or follow the phone's setting. */
  themePreference: ThemePreference;
  hasCompletedOnboarding: boolean;
  favorites: string[];
  activeSessionId: string | null;
  tempAuth: TempAuthState | null;

  // Actions
  setUser: (user: UserProfile | null) => void;
  setSignedIn: (signedIn: boolean) => void;
  setSessionReady: (ready: boolean) => void;
  setActiveRole: (role: UserRole) => void;
  switchActiveRole: (role: UserRole) => boolean;
  addRole: (role: UserRole) => void;
  toggleRole: () => void;
  setLanguage: (lang: 'en' | 'ur') => void;
  setThemePreference: (pref: ThemePreference) => void;
  setHasCompletedOnboarding: (val: boolean) => void;
  setTempAuth: (temp: TempAuthState | null) => void;
  toggleFavorite: (chargerId: string) => void;
  setActiveSessionId: (sessionId: string | null) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      isSignedIn: false,
      sessionReady: false,
      activeRole: 'driver',
      language: 'en',
      themePreference: 'system',
      hasCompletedOnboarding: true,
      favorites: [],
      activeSessionId: null,
      tempAuth: null,

      setUser: (user) => {
        set({
          user,
          activeRole: user ? user.activeRole : 'driver',
        });
      },

      setSignedIn: (isSignedIn) => set({ isSignedIn }),

      setSessionReady: (sessionReady) => set({ sessionReady }),

      setActiveRole: (activeRole) => set({ activeRole }),

      switchActiveRole: (role) => {
        const user = get().user;
        if (!user) return false;
        if (user.roles && user.roles.includes(role)) {
          set({
            activeRole: role,
            user: { ...user, activeRole: role },
          });
          return true;
        }
        return false;
      },

      addRole: (role) => {
        const user = get().user;
        if (!user) return;
        const currentRoles = user.roles || ['driver'];
        const newRoles = currentRoles.includes(role) ? currentRoles : [...currentRoles, role];
        set({
          user: {
            ...user,
            roles: newRoles,
            activeRole: role,
          },
          activeRole: role,
        });
      },

      toggleRole: () =>
        set((state) => {
          const user = state.user;
          const nextRole: UserRole = state.activeRole === 'driver' ? 'host' : 'driver';
          if (user) {
            // ensure the role is added if not present
            const roles = user.roles || [state.activeRole];
            const updatedRoles = roles.includes(nextRole) ? roles : [...roles, nextRole];
            return {
              activeRole: nextRole,
              user: { ...user, roles: updatedRoles, activeRole: nextRole },
            };
          }
          return { activeRole: nextRole };
        }),

      setLanguage: (language) => set({ language }),

      setThemePreference: (themePreference) => set({ themePreference }),

      setHasCompletedOnboarding: (hasCompletedOnboarding) => set({ hasCompletedOnboarding }),

      setTempAuth: (tempAuth) => set({ tempAuth }),

      toggleFavorite: (chargerId) =>
        set((state) => ({
          favorites: state.favorites.includes(chargerId)
            ? state.favorites.filter((id) => id !== chargerId)
            : [...state.favorites, chargerId],
        })),

      setActiveSessionId: (activeSessionId) => set({ activeSessionId }),

      logout: () =>
        set({
          user: null,
          isSignedIn: false,
          activeRole: 'driver',
          activeSessionId: null,
          tempAuth: null,
          hasCompletedOnboarding: true, // keep flag so they land on login directly, not splash
        }),
    }),
    {
      name: 'charge-pk-storage',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // v0 stored a token string here in plain AsyncStorage. Keep only whether one existed.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Record<string, unknown>;
        if (version < 1) {
          const { token, ...rest } = state;
          return { ...rest, isSignedIn: Boolean(token) } as unknown as AppState;
        }
        return state as unknown as AppState;
      },
      partialize: (state) => ({
        user: state.user,
        isSignedIn: state.isSignedIn,
        activeRole: state.activeRole,
        language: state.language,
        themePreference: state.themePreference,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        favorites: state.favorites,
        activeSessionId: state.activeSessionId,
      }),
    }
  )
);
