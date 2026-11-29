import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chargerRepository, ChargerFilter } from '@/services';
import { HostCharger } from '@/types';
import { useAppStore } from '@/store/appStore';

export function useChargers(filter?: ChargerFilter) {
  return useQuery({
    queryKey: ['chargers', filter],
    queryFn: () => chargerRepository.getChargers(filter),
  });
}

export function useCharger(id: string | undefined) {
  return useQuery({
    queryKey: ['charger', id],
    queryFn: () => (id ? chargerRepository.getChargerById(id) : null),
    enabled: !!id,
  });
}

export function useHostChargers(hostId?: string) {
  const user = useAppStore((state) => state.user);
  const targetHostId = hostId || user?.id || 'host-101';

  return useQuery({
    queryKey: ['hostChargers', targetHostId],
    queryFn: () => chargerRepository.getHostChargers(targetHostId),
  });
}

export function useCreateCharger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>) =>
      chargerRepository.createCharger(charger),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
      queryClient.invalidateQueries({ queryKey: ['hostChargers'] });
    },
  });
}

export function useUpdateCharger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<HostCharger> }) =>
      chargerRepository.updateCharger(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
      queryClient.invalidateQueries({ queryKey: ['charger', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['hostChargers'] });
    },
  });
}

export function useToggleChargerAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => chargerRepository.toggleChargerAvailability(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
      queryClient.invalidateQueries({ queryKey: ['charger', id] });
      queryClient.invalidateQueries({ queryKey: ['hostChargers'] });
    },
  });
}

export function useToggleBlockDate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chargerId, date }: { chargerId: string; date: string }) =>
      chargerRepository.toggleBlockDate(chargerId, date),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
      queryClient.invalidateQueries({ queryKey: ['charger', variables.chargerId] });
      queryClient.invalidateQueries({ queryKey: ['hostChargers'] });
    },
  });
}

export function useAddReviewReply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      chargerId,
      reviewId,
      replyText,
    }: {
      chargerId: string;
      reviewId: string;
      replyText: string;
    }) => chargerRepository.addReviewReply(chargerId, reviewId, replyText),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
      queryClient.invalidateQueries({ queryKey: ['charger', variables.chargerId] });
      queryClient.invalidateQueries({ queryKey: ['hostChargers'] });
    },
  });
}
