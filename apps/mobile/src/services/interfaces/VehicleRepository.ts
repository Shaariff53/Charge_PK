import type { VehicleBody } from '@charge-pk/shared';
import type { EVVehicle } from '@/types';

export interface IVehicleRepository {
  getVehicles(): Promise<EVVehicle[]>;
  addVehicle(vehicle: VehicleBody): Promise<EVVehicle>;
  updateVehicle(id: string, updates: Partial<VehicleBody>): Promise<EVVehicle>;
  setDefaultVehicle(id: string): Promise<void>;
  deleteVehicle(id: string): Promise<void>;
}
