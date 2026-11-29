import { MockChargerRepository } from './mock/MockChargerRepository';
import { MockBookingRepository } from './mock/MockBookingRepository';
import { MockVehicleRepository } from './mock/MockVehicleRepository';
import { MockSessionRepository } from './mock/MockSessionRepository';
import { MockAuthRepository } from './mock/MockAuthRepository';
import { MockPayoutRepository } from './mock/MockPayoutRepository';
import { MockChatRepository } from './mock/MockChatRepository';
import { MockDisputeRepository } from './mock/MockDisputeRepository';

import { IChargerRepository } from './interfaces/ChargerRepository';
import { IBookingRepository } from './interfaces/BookingRepository';
import { IVehicleRepository } from './interfaces/VehicleRepository';
import { ISessionRepository } from './interfaces/SessionRepository';
import { IAuthRepository } from './interfaces/AuthRepository';
import { IPayoutRepository } from './interfaces/PayoutRepository';
import { IChatRepository } from './interfaces/ChatRepository';
import { IDisputeRepository } from './interfaces/DisputeRepository';

export const chargerRepository: IChargerRepository = new MockChargerRepository();
export const bookingRepository: IBookingRepository = new MockBookingRepository();
export const vehicleRepository: IVehicleRepository = new MockVehicleRepository();
export const sessionRepository: ISessionRepository = new MockSessionRepository();
export const authRepository: IAuthRepository = new MockAuthRepository();
export const payoutRepository: IPayoutRepository = new MockPayoutRepository();
export const chatRepository: IChatRepository = new MockChatRepository();
export const disputeRepository: IDisputeRepository = new MockDisputeRepository();

export * from './interfaces/ChargerRepository';
export * from './interfaces/BookingRepository';
export * from './interfaces/VehicleRepository';
export * from './interfaces/SessionRepository';
export * from './interfaces/AuthRepository';
export * from './interfaces/PayoutRepository';
export * from './interfaces/ChatRepository';
export * from './interfaces/DisputeRepository';
export * from './queryClient';
