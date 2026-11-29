import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

export function useActiveSession() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const userId = user?.id || 'usr-901';

  const sessionQuery = useQuery({
    queryKey: ['activeSession', userId],
    queryFn: () => sessionRepository.getActiveSession(userId),
    refetchInterval: 3000, // Poll every 3 seconds for live telemetry
  });

  // Background ticker simulation when session is active
  useEffect(() => {
    if (!sessionQuery.data || sessionQuery.data.status !== 'charging') return;

    const interval = setInterval(async () => {
      const sessionId = sessionQuery.data?.id;
      if (!sessionId) return;
      const updated = await sessionRepository.simulateTick(sessionId);
      if (updated) {
        queryClient.setQueryData(['activeSession', userId], updated);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [sessionQuery.data?.id, sessionQuery.data?.status, queryClient, userId]);

  const startSessionMutation = useMutation({
    mutationFn: sessionRepository.startSession.bind(sessionRepository),
    onSuccess: (data) => {
      queryClient.setQueryData(['activeSession', userId], data);
    },
  });

  const stopSessionMutation = useMutation({
    mutationFn: (sessionId: string) => sessionRepository.stopSession(sessionId),
    onSuccess: () => {
      queryClient.setQueryData(['activeSession', userId], null);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  return {
    session: sessionQuery.data ?? null,
    isLoading: sessionQuery.isLoading,
    startSession: startSessionMutation.mutateAsync,
    stopSession: stopSessionMutation.mutateAsync,
    isStopping: stopSessionMutation.isPending,
  };
}
