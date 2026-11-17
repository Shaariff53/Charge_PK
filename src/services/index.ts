import { MockChargerRepository } from './mock/MockChargerRepository';
import { MockBookingRepository } from './mock/MockBookingRepository';
import { MockVehicleRepository } from './mock/MockVehicleRepository';
import { MockSessionRepository } from './mock/MockSessionRepository';
import { MockAuthRepository } from './mock/MockAuthRepository';

import { IChargerRepository } from './interfaces/ChargerRepository';
import { IBookingRepository } from './interfaces/BookingRepository';
import { IVehicleRepository } from './interfaces/VehicleRepository';
import { ISessionRepository } from './interfaces/SessionRepository';
import { IAuthRepository } from './interfaces/AuthRepository';

export const chargerRepository: IChargerRepository = new MockChargerRepository();
export const bookingRepository: IBookingRepository = new MockBookingRepository();
export const vehicleRepository: IVehicleRepository = new MockVehicleRepository();
export const sessionRepository: ISessionRepository = new MockSessionRepository();
export const authRepository: IAuthRepository = new MockAuthRepository();

export * from './interfaces/ChargerRepository';
export * from './interfaces/BookingRepository';
export * from './interfaces/VehicleRepository';
export * from './interfaces/SessionRepository';
export * from './interfaces/AuthRepository';
export * from './queryClient';
