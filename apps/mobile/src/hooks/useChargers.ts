import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateChargerBody, UpdateChargerBody } from '@charge-pk/shared';
import { chargerRepository, type ChargerFilter } from '@/services';
import { useAppStore } from '@/store/appStore';

/** Live chargers drivers can book. */
export function useChargers(filter?: ChargerFilter) {
  return useQuery({ queryKey: ['chargers', filter], queryFn: () => chargerRepository.getChargers(filter) });
}

export function useCharger(id: string | undefined) {
  return useQuery({ queryKey: ['charger', id], queryFn: () => (id ? chargerRepository.getChargerById(id) : null), enabled: !!id });
}

/** The signed-in host's own listings, including ones in review. */
export function useHostChargers() {
  const userId = useAppStore((state) => state.user?.id);
  const isHost = useAppStore((state) => state.user?.roles.includes('host') ?? false);
  return useQuery({ queryKey: ['hostChargers', userId], queryFn: () => chargerRepository.getHostChargers(), enabled: !!userId && isHost });
}

export function useHostCharger(id: string | undefined) {
  return useQuery({ queryKey: ['hostCharger', id], queryFn: () => (id ? chargerRepository.getHostCharger(id) : null), enabled: !!id });
}

function useChargerMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const key of ['chargers', 'charger', 'hostChargers', 'hostCharger', 'availability']) queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

export const useCreateCharger = () => useChargerMutation((listing: CreateChargerBody) => chargerRepository.createCharger(listing));
export const useUpdateCharger = () =>
  useChargerMutation(({ id, updates }: { id: string; updates: UpdateChargerBody }) => chargerRepository.updateCharger(id, updates));
export const useSetChargerPaused = () => useChargerMutation(({ id, paused }: { id: string; paused: boolean }) => chargerRepository.setPaused(id, paused));
export const useSetDateBlocked = () =>
  useChargerMutation(({ chargerId, date, blocked }: { chargerId: string; date: string; blocked: boolean }) => chargerRepository.setDateBlocked(chargerId, date, blocked));
export const useResubmitCharger = () => useChargerMutation((id: string) => chargerRepository.resubmit(id));
export const useArchiveCharger = () => useChargerMutation((id: string) => chargerRepository.archive(id));
export const useReplyToReview = () => useChargerMutation(({ reviewId, reply }: { reviewId: string; reply: string }) => chargerRepository.replyToReview(reviewId, reply));
