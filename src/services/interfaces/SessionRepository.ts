import { ChargingSession } from '@/types';

export interface ISessionRepository {
  getActiveSession(userId: string): Promise<ChargingSession | null>;
  startSession(params: {
    bookingId?: string;
    chargerId: string;
    chargerName: string;
    hostName: string;
    driverId: string;
    vehicleName: string;
    ratePerKwhPaisa: number;
    solarPercentage?: number;
    powerKw: number;
  }): Promise<ChargingSession>;
  stopSession(sessionId: string): Promise<{ session: ChargingSession; invoicePaisa: number }>;
  simulateTick(sessionId: string): Promise<ChargingSession | null>;
}
