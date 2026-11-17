import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chargerRepository, ChargerFilter } from '@/services';
import { HostCharger } from '@/types';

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

export function useCreateCharger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>) =>
      chargerRepository.createCharger(charger),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chargers'] });
    },
  });
}
