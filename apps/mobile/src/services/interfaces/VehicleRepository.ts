import { EVVehicle } from '@/types';

export interface IVehicleRepository {
  getVehicles(userId: string): Promise<EVVehicle[]>;
  getVehicleById(id: string): Promise<EVVehicle | null>;
  addVehicle(vehicle: Omit<EVVehicle, 'id' | 'createdAt'>): Promise<EVVehicle>;
  updateVehicle(id: string, updates: Partial<EVVehicle>): Promise<EVVehicle>;
  setDefaultVehicle(userId: string, vehicleId: string): Promise<void>;
  deleteVehicle(id: string): Promise<void>;
}
