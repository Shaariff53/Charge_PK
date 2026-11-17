import { UserProfile } from '@/types';
import { IAuthRepository } from '../interfaces/AuthRepository';

export class MockAuthRepository implements IAuthRepository {
  private currentUser: UserProfile | null = {
    id: 'usr-901',
    name: 'Hamza Khan',
    email: 'hamza@charge.pk',
    phone: '+92 300 1234567',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop',
    activeRole: 'driver',
    raastId: 'hamza.khan@meezan',
    bankIban: 'PK89MEZN00012345678901',
    bankTitle: 'Hamza Khan',
    createdAt: '2026-01-15T10:00:00.000Z',
  };

  async login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }> {
    if (otp !== '1234' && otp.length < 4) {
      throw new Error('Invalid OTP code. Use 1234 in development mode.');
    }
    const user: UserProfile = {
      id: 'usr-901',
      name: phone === '+92 300 1234567' ? 'Hamza Khan' : 'EV Driver',
      email: 'driver@charge.pk',
      phone,
      activeRole: 'driver',
      createdAt: new Date().toISOString(),
    };
    this.currentUser = user;
    return {
      user,
      token: `mock-jwt-token-${Date.now()}`,
    };
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    return this.currentUser;
  }

  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    if (!this.currentUser) throw new Error('Not authenticated');
    this.currentUser = { ...this.currentUser, ...updates };
    return this.currentUser;
  }

  async logout(): Promise<void> {
    this.currentUser = null;
  }
}
