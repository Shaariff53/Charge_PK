import { EVVehicle } from '@/types';

export interface IVehicleRepository {
  getVehicles(userId: string): Promise<EVVehicle[]>;
  addVehicle(vehicle: Omit<EVVehicle, 'id' | 'createdAt'>): Promise<EVVehicle>;
  setDefaultVehicle(userId: string, vehicleId: string): Promise<void>;
  deleteVehicle(id: string): Promise<void>;
}
