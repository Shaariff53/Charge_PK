import { ApiAuthRepository } from './api/ApiAuthRepository';
import {
  ApiBookingRepository,
  ApiChargerRepository,
  ApiChatRepository,
  ApiDisputeRepository,
  ApiNotificationRepository,
  ApiPayoutRepository,
  ApiSessionRepository,
  ApiVehicleRepository,
} from './api/repositories';
import type { IAuthRepository } from './interfaces/AuthRepository';
import type { IBookingRepository } from './interfaces/BookingRepository';
import type { IChargerRepository } from './interfaces/ChargerRepository';
import type { IChatRepository } from './interfaces/ChatRepository';
import type { IDisputeRepository } from './interfaces/DisputeRepository';
import type { INotificationRepository } from './interfaces/NotificationRepository';
import type { IPayoutRepository } from './interfaces/PayoutRepository';
import type { ISessionRepository } from './interfaces/SessionRepository';
import type { IVehicleRepository } from './interfaces/VehicleRepository';

/** Every service talks to the Charge.pk API (EXPO_PUBLIC_API_URL). There is no demo data in the app. */
export const authRepository: IAuthRepository = new ApiAuthRepository();
export const chargerRepository: IChargerRepository = new ApiChargerRepository();
export const bookingRepository: IBookingRepository = new ApiBookingRepository();
export const sessionRepository: ISessionRepository = new ApiSessionRepository();
export const vehicleRepository: IVehicleRepository = new ApiVehicleRepository();
export const chatRepository: IChatRepository = new ApiChatRepository();
export const disputeRepository: IDisputeRepository = new ApiDisputeRepository();
export const payoutRepository: IPayoutRepository = new ApiPayoutRepository();
export const notificationRepository: INotificationRepository = new ApiNotificationRepository();

export * from './interfaces/ChargerRepository';
export * from './interfaces/BookingRepository';
export * from './interfaces/VehicleRepository';
export * from './interfaces/SessionRepository';
export * from './interfaces/AuthRepository';
export * from './interfaces/PayoutRepository';
export * from './interfaces/ChatRepository';
export * from './interfaces/DisputeRepository';
export * from './interfaces/NotificationRepository';
export * from './queryClient';
