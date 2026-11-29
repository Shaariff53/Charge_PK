import { HostCharger } from '@/types';

export interface ChargerFilter {
  city?: string;
  connectorType?: string;
  compatibleConnector?: string;
  minPowerKw?: number;
  maxPricePaisa?: number;
  isSolar?: boolean;
  availableOnly?: boolean;
  verifiedOnly?: boolean;
  access24_7?: boolean;
  isM2Corridor?: boolean;
  search?: string;
}

export interface IChargerRepository {
  getChargers(filters?: ChargerFilter): Promise<HostCharger[]>;
  getChargerById(id: string): Promise<HostCharger | null>;
  createCharger(charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>): Promise<HostCharger>;
  updateCharger(id: string, updates: Partial<HostCharger>): Promise<HostCharger>;
  getHostChargers(hostId: string): Promise<HostCharger[]>;
  toggleChargerAvailability(id: string): Promise<HostCharger>;
  toggleBlockDate(chargerId: string, date: string): Promise<string[]>;
  addReviewReply(chargerId: string, reviewId: string, replyText: string): Promise<HostCharger>;
}
