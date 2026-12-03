import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

/** In-app notifications from the server (bookings, sessions, payments, listing reviews). */
export function useNotifications() {
  const userId = useAppStore((state) => state.user?.id);
  return useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => notificationRepository.list(),
    enabled: !!userId,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => notificationRepository.markRead(ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
