import {
  UserProfile,
  UserRole,
  OtpRequestResult,
  VerifyOtpResult,
  CompleteProfileInput,
} from '@/types';

export interface IAuthRepository {
  requestOtp(phone: string): Promise<OtpRequestResult>;
  verifyOtp(phone: string, otp: string): Promise<VerifyOtpResult>;
  completeProfile(userId: string, data: CompleteProfileInput): Promise<UserProfile>;
  setUserRoles(userId: string, roles: UserRole[], activeRole: UserRole): Promise<UserProfile>;
  getCurrentUser(): Promise<UserProfile | null>;
  updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile>;
  logout(): Promise<void>;
  // Legacy / convenience login
  login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }>;
}
