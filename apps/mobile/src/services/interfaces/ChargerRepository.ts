import type { CreateChargerBody, UpdateChargerBody } from '@charge-pk/shared';
import type { HostCharger } from '@/types';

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
  /** Search around this point (nearest first, with distances). */
  near?: { lat: number; lng: number; radiusKm?: number };
}

export interface IChargerRepository {
  /** Live listings drivers can book. */
  getChargers(filters?: ChargerFilter): Promise<HostCharger[]>;
  getChargerById(id: string): Promise<HostCharger | null>;
  /** The signed-in host's own listings, with private details and review status. */
  getHostChargers(): Promise<HostCharger[]>;
  getHostCharger(id: string): Promise<HostCharger | null>;
  createCharger(listing: CreateChargerBody): Promise<HostCharger>;
  updateCharger(id: string, updates: UpdateChargerBody): Promise<HostCharger>;
  setPaused(id: string, paused: boolean): Promise<HostCharger>;
  /** Close (blocked = true) or reopen a date. Returns the closed dates from today on. */
  setDateBlocked(chargerId: string, date: string, blocked: boolean): Promise<string[]>;
  /** Send a listing back for review after making the requested changes. */
  resubmit(id: string): Promise<HostCharger>;
  archive(id: string): Promise<void>;
  replyToReview(reviewId: string, reply: string): Promise<void>;
}
