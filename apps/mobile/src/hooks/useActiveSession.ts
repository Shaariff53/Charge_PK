import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

/**
 * The driver's charging session in progress (a booking with a start meter reading),
 * and the actions to start one and to finish it with the end reading.
 */
export function useActiveSession() {
  const queryClient = useQueryClient();
  const userId = useAppStore((state) => state.user?.id);
  const isDriver = useAppStore((state) => state.activeRole === 'driver');

  const sessionQuery = useQuery({
    queryKey: ['activeSession', userId],
    queryFn: () => sessionRepository.getActiveSession(),
    enabled: !!userId && isDriver,
    // The host may enter the end reading: notice when the session finishes.
    refetchInterval: 20_000,
  });

  const refresh = () => {
    for (const key of ['activeSession', 'bookings', 'booking', 'notifications', 'earnings']) queryClient.invalidateQueries({ queryKey: [key] });
  };

  const start = useMutation({
    mutationFn: ({ bookingId, meterKwh }: { bookingId: string; meterKwh: number }) => sessionRepository.startSession(bookingId, meterKwh),
    onSuccess: refresh,
  });
  const finish = useMutation({
    mutationFn: ({ bookingId, meterKwh }: { bookingId: string; meterKwh: number }) => sessionRepository.finishSession(bookingId, meterKwh),
    onSuccess: refresh,
  });

  return {
    session: sessionQuery.data ?? null,
    isLoading: sessionQuery.isLoading,
    startSession: start.mutateAsync,
    finishSession: finish.mutateAsync,
    isStarting: start.isPending,
    isFinishing: finish.isPending,
  };
}
