import { EVVehicle } from '@/types';
import { IVehicleRepository } from '../interfaces/VehicleRepository';
import { INITIAL_VEHICLES } from '@/data/mockData';

export class MockVehicleRepository implements IVehicleRepository {
  private vehicles: EVVehicle[] = [...INITIAL_VEHICLES];

  async getVehicles(userId: string): Promise<EVVehicle[]> {
    return this.vehicles.filter((v) => v.userId === userId || userId === 'usr-901');
  }

  async addVehicle(vehicle: Omit<EVVehicle, 'id' | 'createdAt'>): Promise<EVVehicle> {
    const newVehicle: EVVehicle = {
      ...vehicle,
      id: `veh-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    if (newVehicle.isDefault) {
      this.vehicles = this.vehicles.map((v) => ({ ...v, isDefault: false }));
    }
    this.vehicles.push(newVehicle);
    return newVehicle;
  }

  async setDefaultVehicle(userId: string, vehicleId: string): Promise<void> {
    this.vehicles = this.vehicles.map((v) => ({
      ...v,
      isDefault: v.id === vehicleId,
    }));
  }

  async deleteVehicle(id: string): Promise<void> {
    this.vehicles = this.vehicles.filter((v) => v.id !== id);
  }
}
