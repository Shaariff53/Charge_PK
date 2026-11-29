import { EVVehicle } from '@/types';
import { IVehicleRepository } from '../interfaces/VehicleRepository';
import { INITIAL_VEHICLES } from '@/data/mockData';

export class MockVehicleRepository implements IVehicleRepository {
  private vehicles: EVVehicle[] = [...INITIAL_VEHICLES];

  async getVehicles(userId: string): Promise<EVVehicle[]> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return this.vehicles;
  }

  async getVehicleById(id: string): Promise<EVVehicle | null> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return this.vehicles.find((v) => v.id === id) || null;
  }

  async addVehicle(vehicle: Omit<EVVehicle, 'id' | 'createdAt'>): Promise<EVVehicle> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const isFirst = this.vehicles.length === 0;
    const newVehicle: EVVehicle = {
      ...vehicle,
      id: `veh-${Date.now()}`,
      isDefault: isFirst || vehicle.isDefault,
      createdAt: new Date().toISOString(),
    };
    if (newVehicle.isDefault) {
      this.vehicles = this.vehicles.map((v) => ({ ...v, isDefault: false }));
    }
    this.vehicles.push(newVehicle);
    return newVehicle;
  }

  async updateVehicle(id: string, updates: Partial<EVVehicle>): Promise<EVVehicle> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = this.vehicles.findIndex((v) => v.id === id);
    if (index === -1) throw new Error(`Vehicle ${id} not found`);

    if (updates.isDefault) {
      this.vehicles = this.vehicles.map((v) => ({ ...v, isDefault: false }));
    }

    const updated: EVVehicle = { ...this.vehicles[index], ...updates };
    this.vehicles[index] = updated;
    return updated;
  }

  async setDefaultVehicle(userId: string, vehicleId: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.vehicles = this.vehicles.map((v) => ({
      ...v,
      isDefault: v.id === vehicleId,
    }));
  }

  async deleteVehicle(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 250));
    this.vehicles = this.vehicles.filter((v) => v.id !== id);
    if (this.vehicles.length > 0 && !this.vehicles.some((v) => v.isDefault)) {
      this.vehicles[0].isDefault = true;
    }
  }
}
