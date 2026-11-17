import { UserProfile } from '@/types';

export interface IAuthRepository {
  login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }>;
  getCurrentUser(): Promise<UserProfile | null>;
  updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile>;
  logout(): Promise<void>;
}
