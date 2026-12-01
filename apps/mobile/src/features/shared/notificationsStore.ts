import { create } from 'zustand';
import { INITIAL_NOTIFICATIONS } from '@/data/mockData';
import type { NotificationItem } from '@/types';

interface NotificationsState {
  items: NotificationItem[];
  markRead: (id: string) => void;
  markAllRead: () => void;
}

/**
 * Notification list for this app session. Read state survives leaving and reopening the
 * screen (it used to reset every time). Still demo data until a notifications API exists.
 */
export const useNotificationsStore = create<NotificationsState>()((set) => ({
  items: INITIAL_NOTIFICATIONS,
  markRead: (id) => set((s) => ({ items: s.items.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  markAllRead: () => set((s) => ({ items: s.items.map((n) => ({ ...n, read: true })) })),
}));
