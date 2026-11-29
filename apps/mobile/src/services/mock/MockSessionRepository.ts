import { ChargingSession } from '@/types';
import { ISessionRepository } from '../interfaces/SessionRepository';
import { INITIAL_ACTIVE_SESSION } from '@/data/mockData';

export class MockSessionRepository implements ISessionRepository {
  private activeSession: ChargingSession | null = { ...INITIAL_ACTIVE_SESSION };

  async getActiveSession(userId: string): Promise<ChargingSession | null> {
    if (!this.activeSession) return null;
    if (this.activeSession.driverId === userId || userId === 'usr-901') {
      return this.activeSession;
    }
    return null;
  }

  async startSession(params: {
    bookingId?: string;
    chargerId: string;
    chargerName: string;
    hostName: string;
    driverId: string;
    vehicleName: string;
    ratePerKwhPaisa: number;
    solarPercentage?: number;
    powerKw: number;
  }): Promise<ChargingSession> {
    const session: ChargingSession = {
      id: `sess-${Date.now()}`,
      bookingId: params.bookingId,
      chargerId: params.chargerId,
      chargerName: params.chargerName,
      hostName: params.hostName,
      driverId: params.driverId,
      vehicleName: params.vehicleName,
      startedAt: new Date().toISOString(),
      durationSeconds: 0,
      energyKwh: 0,
      targetKwh: 35.0,
      currentPowerKw: params.powerKw,
      batteryPercentage: 20,
      currentCostPaisa: 0,
      ratePerKwhPaisa: params.ratePerKwhPaisa,
      solarPercentage: params.solarPercentage ?? 50,
      powerGrid: 'LESCO Net-Metered',
      voltageVolts: 400,
      amperageAmps: 32,
      status: 'charging',
    };
    this.activeSession = session;
    return session;
  }

  async stopSession(sessionId: string): Promise<{ session: ChargingSession; invoicePaisa: number }> {
    if (!this.activeSession || this.activeSession.id !== sessionId) {
      throw new Error(`Session ${sessionId} not active`);
    }
    const completedSession: ChargingSession = {
      ...this.activeSession,
      status: 'completed',
    };
    const invoicePaisa = completedSession.currentCostPaisa;
    this.activeSession = null;
    return { session: completedSession, invoicePaisa };
  }

  async simulateTick(sessionId: string): Promise<ChargingSession | null> {
    if (!this.activeSession || this.activeSession.id !== sessionId || this.activeSession.status !== 'charging') {
      return null;
    }
    const newKwh = +(this.activeSession.energyKwh + 0.05).toFixed(2);
    const newSeconds = this.activeSession.durationSeconds + 1;
    const newBattery = Math.min(100, +(this.activeSession.batteryPercentage + 0.04).toFixed(1));
    const newCostPaisa = Math.round(newKwh * this.activeSession.ratePerKwhPaisa);

    this.activeSession = {
      ...this.activeSession,
      energyKwh: newKwh,
      durationSeconds: newSeconds,
      batteryPercentage: newBattery,
      currentCostPaisa: newCostPaisa,
    };
    return this.activeSession;
  }
}
