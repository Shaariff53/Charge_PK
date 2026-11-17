import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleRepository } from '@/services';
import { EVVehicle } from '@/types';
import { useAppStore } from '@/store/appStore';

export function useVehicles() {
  const user = useAppStore((state) => state.user);
  const userId = user?.id || 'usr-901';

  return useQuery({
    queryKey: ['vehicles', userId],
    queryFn: () => vehicleRepository.getVehicles(userId),
  });
}

export function useAddVehicle() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const userId = user?.id || 'usr-901';

  return useMutation({
    mutationFn: (vehicle: Omit<EVVehicle, 'id' | 'createdAt' | 'userId'>) =>
      vehicleRepository.addVehicle({ ...vehicle, userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles', userId] });
    },
  });
}

export function useSetDefaultVehicle() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const userId = user?.id || 'usr-901';

  return useMutation({
    mutationFn: (vehicleId: string) => vehicleRepository.setDefaultVehicle(userId, vehicleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles', userId] });
    },
  });
}
