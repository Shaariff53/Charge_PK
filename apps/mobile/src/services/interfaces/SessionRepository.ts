import type { Booking, ChargingSession } from '@/types';

/** Charging sessions measured with the charger's energy meter: a reading at the start and at the end. */
export interface ISessionRepository {
  getActiveSession(): Promise<ChargingSession | null>;
  startSession(bookingId: string, meterKwh: number): Promise<Booking>;
  /** Ends the session; the returned booking carries the final bill. */
  finishSession(bookingId: string, meterKwh: number): Promise<Booking>;
}
