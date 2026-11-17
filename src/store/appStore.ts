import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, UserRole } from '@/types';

interface AppState {
  user: UserProfile | null;
  token: string | null;
  activeRole: UserRole;
  language: 'en' | 'ur';
  favorites: string[];
  activeSessionId: string | null;

  // Actions
  setUser: (user: UserProfile | null) => void;
  setToken: (token: string | null) => void;
  setActiveRole: (role: UserRole) => void;
  toggleRole: () => void;
  setLanguage: (lang: 'en' | 'ur') => void;
  toggleFavorite: (chargerId: string) => void;
  setActiveSessionId: (sessionId: string | null) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: {
        id: 'usr-901',
        name: 'Hamza Khan',
        email: 'hamza@charge.pk',
        phone: '+92 300 1234567',
        activeRole: 'driver',
        raastId: 'hamza.khan@meezan',
        bankIban: 'PK89MEZN00012345678901',
        bankTitle: 'Hamza Khan',
        createdAt: '2026-01-15T10:00:00.000Z',
      },
      token: 'mock-jwt-token-charge-pk-2026',
      activeRole: 'driver',
      language: 'en',
      favorites: ['charger-1', 'charger-m2-1'],
      activeSessionId: 'sess-8942',

      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setActiveRole: (activeRole) => set({ activeRole }),
      toggleRole: () =>
        set((state) => ({
          activeRole: state.activeRole === 'driver' ? 'host' : 'driver',
        })),
      setLanguage: (language) => set({ language }),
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
        favorites: state.favorites,
        activeSessionId: state.activeSessionId,
      }),
    }
  )
);
