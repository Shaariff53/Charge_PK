import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VehicleBody } from '@charge-pk/shared';
import { vehicleRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

export function useVehicles() {
  const userId = useAppStore((state) => state.user?.id);
  return useQuery({ queryKey: ['vehicles', userId], queryFn: () => vehicleRepository.getVehicles(), enabled: !!userId });
}

function useVehicleMutation<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }) });
}

export const useAddVehicle = () => useVehicleMutation((vehicle: VehicleBody) => vehicleRepository.addVehicle(vehicle));
export const useSetDefaultVehicle = () => useVehicleMutation((vehicleId: string) => vehicleRepository.setDefaultVehicle(vehicleId));
export const useUpdateVehicle = () =>
  useVehicleMutation(({ id, updates }: { id: string; updates: Partial<VehicleBody> }) => vehicleRepository.updateVehicle(id, updates));
export const useDeleteVehicle = () => useVehicleMutation((vehicleId: string) => vehicleRepository.deleteVehicle(vehicleId));
