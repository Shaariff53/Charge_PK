import { HostCharger } from '@/types';

export interface ChargerFilter {
  city?: string;
  connectorType?: string;
  isSolar?: boolean;
  availableOnly?: boolean;
  isM2Corridor?: boolean;
  search?: string;
}

export interface IChargerRepository {
  getChargers(filters?: ChargerFilter): Promise<HostCharger[]>;
  getChargerById(id: string): Promise<HostCharger | null>;
  createCharger(charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>): Promise<HostCharger>;
  updateCharger(id: string, updates: Partial<HostCharger>): Promise<HostCharger>;
  getHostChargers(hostId: string): Promise<HostCharger[]>;
}
