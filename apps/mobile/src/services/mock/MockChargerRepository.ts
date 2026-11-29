import { HostCharger } from '@/types';
import { ChargerFilter, IChargerRepository } from '../interfaces/ChargerRepository';
import { INITIAL_CHARGERS } from '@/data/mockData';

export class MockChargerRepository implements IChargerRepository {
  private chargers: HostCharger[] = [...INITIAL_CHARGERS];

  async getChargers(filters?: ChargerFilter): Promise<HostCharger[]> {
    let result = [...this.chargers];

    if (!filters) return result;

    if (filters.city && filters.city !== 'All Cities' && filters.city !== 'All') {
      const targetCity = filters.city.toLowerCase();
      result = result.filter(
        (c) =>
          c.city.toLowerCase() === targetCity ||
          (filters.city === 'M-2 Motorway' && c.isM2MotorwayCorridor)
      );
    }

    if (filters.connectorType && filters.connectorType !== 'All') {
      result = result.filter((c) => c.connectorType === filters.connectorType);
    }

    if (filters.compatibleConnector) {
      result = result.filter(
        (c) =>
          c.connectorType === filters.compatibleConnector ||
          (filters.compatibleConnector === 'CCS 2' && c.connectorType === 'Type 2')
      );
    }

    if (typeof filters.minPowerKw === 'number') {
      const minPower = filters.minPowerKw;
      result = result.filter((c) => c.powerKw >= minPower);
    }

    if (typeof filters.maxPricePaisa === 'number') {
      const maxPrice = filters.maxPricePaisa;
      result = result.filter((c) => c.ratePerKwhPaisa <= maxPrice);
    }

    if (filters.verifiedOnly) {
      result = result.filter((c) => c.isVerified);
    }

    if (filters.isSolar) {
      result = result.filter((c) => c.isSolarNetMetered);
    }

    if (filters.availableOnly) {
      result = result.filter((c) => c.available);
    }

    if (filters.isM2Corridor) {
      result = result.filter((c) => c.isM2MotorwayCorridor);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.hostName.toLowerCase().includes(q)
      );
    }

    return result;
  }

  async getChargerById(id: string): Promise<HostCharger | null> {
    const found = this.chargers.find((c) => c.id === id);
    return found || null;
  }

  async createCharger(charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>): Promise<HostCharger> {
    const now = new Date().toISOString();
    const newCharger: HostCharger = {
      ...charger,
      id: `charger-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.chargers.unshift(newCharger);
    return newCharger;
  }

  async updateCharger(id: string, updates: Partial<HostCharger>): Promise<HostCharger> {
    const index = this.chargers.findIndex((c) => c.id === id);
    if (index === -1) {
      throw new Error(`Charger ${id} not found`);
    }
    const updated: HostCharger = {
      ...this.chargers[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.chargers[index] = updated;
    return updated;
  }

  async getHostChargers(hostId: string): Promise<HostCharger[]> {
    return this.chargers.filter(
      (c) => c.hostId === hostId || c.hostId === 'host-101'
    );
  }

  async toggleChargerAvailability(id: string): Promise<HostCharger> {
    const charger = await this.getChargerById(id);
    if (!charger) throw new Error(`Charger ${id} not found`);
    return this.updateCharger(id, { available: !charger.available });
  }

  async toggleBlockDate(chargerId: string, date: string): Promise<string[]> {
    const charger = await this.getChargerById(chargerId);
    if (!charger) throw new Error(`Charger ${chargerId} not found`);
    const current = charger.blockedDates || [];
    const isBlocked = current.includes(date);
    const updated = isBlocked ? current.filter((d) => d !== date) : [...current, date];
    await this.updateCharger(chargerId, { blockedDates: updated });
    return updated;
  }

  async addReviewReply(chargerId: string, reviewId: string, replyText: string): Promise<HostCharger> {
    const charger = await this.getChargerById(chargerId);
    if (!charger) throw new Error(`Charger ${chargerId} not found`);
    const reviews = charger.reviewsList || [];
    const updatedReviews = reviews.map((r) => {
      if (r.id === reviewId) {
        return {
          ...r,
          hostReply: {
            replyText,
            repliedAt: new Date().toISOString(),
          },
        };
      }
      return r;
    });
    return this.updateCharger(chargerId, { reviewsList: updatedReviews });
  }
}
