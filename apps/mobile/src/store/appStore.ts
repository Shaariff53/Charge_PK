import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, UserRole } from '@/types';

export interface TempAuthState {
  phone: string;
  token?: string;
  isNewUser?: boolean;
  userId?: string;
  devCode?: string;
}

interface AppState {
  user: UserProfile | null;
  token: string | null;
  activeRole: UserRole;
  language: 'en' | 'ur';
  hasCompletedOnboarding: boolean;
  favorites: string[];
  activeSessionId: string | null;
  tempAuth: TempAuthState | null;

  // Actions
  setUser: (user: UserProfile | null) => void;
  setToken: (token: string | null) => void;
  setActiveRole: (role: UserRole) => void;
  switchActiveRole: (role: UserRole) => boolean;
  addRole: (role: UserRole) => void;
  toggleRole: () => void;
  setLanguage: (lang: 'en' | 'ur') => void;
  setHasCompletedOnboarding: (val: boolean) => void;
  setTempAuth: (temp: TempAuthState | null) => void;
  toggleFavorite: (chargerId: string) => void;
  setActiveSessionId: (sessionId: string | null) => void;
  logout: () => void;
}

const SEED_USER: UserProfile = {
  id: 'usr-901',
  name: 'Hamza Khan',
  email: 'hamza@charge.pk',
  phone: '+923009876543',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop',
  city: 'Lahore',
  roles: ['driver', 'host'],
  activeRole: 'driver',
  raastId: 'hamza.khan@meezan',
  bankIban: 'PK89MEZN00098765432101',
  bankTitle: 'Hamza Khan',
  createdAt: '2026-01-15T10:00:00.000Z',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: SEED_USER,
      token: 'mock-token-usr-901',
      activeRole: 'driver',
      language: 'en',
      hasCompletedOnboarding: true,
      favorites: ['charger-1', 'charger-m2-1'],
      activeSessionId: null,
      tempAuth: null,

      setUser: (user) => {
        set({
          user,
          activeRole: user ? user.activeRole : 'driver',
        });
      },

      setToken: (token) => set({ token }),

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
          token: null,
          activeRole: 'driver',
          activeSessionId: null,
          tempAuth: null,
          hasCompletedOnboarding: true, // keep flag so they land on login directly, not splash
        }),
    }),
    {
      name: 'charge-pk-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        activeRole: state.activeRole,
        language: state.language,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        favorites: state.favorites,
        activeSessionId: state.activeSessionId,
      }),
    }
  )
);
