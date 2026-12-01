import {
  UserProfile,
  UserRole,
  OtpRequestResult,
  VerifyOtpResult,
  CompleteProfileInput,
} from '@/types';
import { IAuthRepository } from '../interfaces/AuthRepository';
import { validatePakistaniPhone } from '@/utils/phoneValidator';
import { isDevOtpAllowed } from '@/config/env';

export class MockAuthRepository implements IAuthRepository {
  private users: Map<string, UserProfile> = new Map();
  private pendingOtps: Map<string, { code: string; expiresAt: number }> = new Map();
  private currentUser: UserProfile | null = null;

  constructor() {
    // Seed default Hamza Khan user
    const defaultUser: UserProfile = {
      id: 'usr-901',
      name: 'Hamza Khan',
      email: 'hamza@charge.pk',
      phone: '+923009876543',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop',
      city: 'Lahore',
      roles: ['driver', 'host'],
      activeRole: 'driver',
      raastId: 'hamza.khan@meezan',
      bankIban: 'PK89MEZN00098765432101',
      bankTitle: 'Hamza Khan',
      createdAt: '2026-01-15T10:00:00.000Z',
    };
    this.users.set(defaultUser.phone, defaultUser);
    this.currentUser = defaultUser;
  }

  async requestOtp(rawPhone: string): Promise<OtpRequestResult> {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 600));

    const validation = validatePakistaniPhone(rawPhone);
    if (!validation.isValid) {
      throw new Error(validation.error || 'Please enter a valid Pakistani mobile number.');
    }

    const isDev = Boolean(__DEV__ && isDevOtpAllowed());
    const code = isDev ? (__DEV__ ? '123456' : '') : Math.floor(100000 + Math.random() * 900000).toString();
    const expiresInSeconds = 60;

    this.pendingOtps.set(validation.normalized, {
      code,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    });

    return {
      success: true,
      message: `6-digit verification code sent to ${validation.formattedIntl}`,
      expiresInSeconds,
      devCode: isDev && __DEV__ ? '123456' : undefined,
    };
  }

  async verifyOtp(rawPhone: string, otp: string): Promise<VerifyOtpResult> {
    await new Promise((resolve) => setTimeout(resolve, 700));

    const validation = validatePakistaniPhone(rawPhone);
    if (!validation.isValid) {
      throw new Error('Invalid phone number provided.');
    }

    const isDev = Boolean(__DEV__ && isDevOtpAllowed());
    const trimmedOtp = otp.trim();

    // Dev mode check: strictly accepts dev OTP when enabled in development
    const isMockValid = isDev && __DEV__ && (trimmedOtp === '123456' || trimmedOtp === '1234');
    const stored = this.pendingOtps.get(validation.normalized);
    const isStoredValid = stored && stored.code === trimmedOtp && Date.now() <= stored.expiresAt;

    if (!isMockValid && !isStoredValid) {
      if (isDev && __DEV__) {
        throw new Error('Invalid 6-digit code. In development mode, please enter 123456.');
      } else {
        throw new Error('The verification code you entered is incorrect or expired.');
      }
    }

    // Check if user exists in mock database
    let existingUser = this.users.get(validation.normalized);
    const isNew = !existingUser || !existingUser.name || existingUser.roles.length === 0;

    if (!existingUser) {
      existingUser = {
        id: `usr-${Date.now().toString().slice(-4)}`,
        name: '',
        phone: validation.normalized,
        roles: ['driver'],
        activeRole: 'driver',
        createdAt: new Date().toISOString(),
      };
      this.users.set(validation.normalized, existingUser);
    }

    this.currentUser = existingUser;
    const token = `chargepk-jwt-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    return {
      user: isNew ? null : existingUser,
      token,
      isNewUser: isNew,
    };
  }

  async completeProfile(userId: string, data: CompleteProfileInput): Promise<UserProfile> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    if (!data.name || data.name.trim().length < 2) {
      throw new Error('Please enter your full name (minimum 2 characters).');
    }

    let user: UserProfile | undefined;
    for (const u of this.users.values()) {
      if (u.id === userId) {
        user = u;
        break;
      }
    }

    if (!user) {
      user = this.currentUser || {
        id: userId,
        name: data.name.trim(),
        phone: '+923000000000',
        roles: ['driver'],
        activeRole: 'driver',
        createdAt: new Date().toISOString(),
      };
    }

    user.name = data.name.trim();
    user.email = data.email?.trim() || undefined;
    // No stock photo fallback: without an avatar the app shows the user's initials.
    user.avatar = data.avatar || undefined;
    user.city = data.city || 'Lahore';

    this.users.set(user.phone, user);
    this.currentUser = user;
    return user;
  }

  async setUserRoles(
    userId: string,
    roles: UserRole[],
    activeRole: UserRole
  ): Promise<UserProfile> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (roles.length === 0) {
      throw new Error('User must have at least one active role.');
    }

    let user: UserProfile | undefined;
    for (const u of this.users.values()) {
      if (u.id === userId) {
        user = u;
        break;
      }
    }

    if (!user) {
      if (!this.currentUser) throw new Error('User not found.');
      user = this.currentUser;
    }

    user.roles = roles;
    user.activeRole = activeRole;
    this.users.set(user.phone, user);
    this.currentUser = user;
    return user;
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    return this.currentUser;
  }

  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    let user: UserProfile | undefined;
    for (const u of this.users.values()) {
      if (u.id === userId) {
        user = u;
        break;
      }
    }

    if (!user) {
      if (!this.currentUser) throw new Error('Not authenticated');
      user = this.currentUser;
    }

    const updated = { ...user, ...updates };
    this.users.set(updated.phone, updated);
    this.currentUser = updated;
    return updated;
  }

  async logout(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.currentUser = null;
  }

  async login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }> {
    const res = await this.verifyOtp(phone, otp);
    if (!res.user) {
      // Create fallback profile if not completed
      const fallbackUser: UserProfile = {
        id: `usr-${Date.now().toString().slice(-4)}`,
        name: 'EV Community Member',
        phone,
        roles: ['driver'],
        activeRole: 'driver',
        createdAt: new Date().toISOString(),
      };
      this.currentUser = fallbackUser;
      return { user: fallbackUser, token: res.token };
    }
    return { user: res.user, token: res.token };
  }
}
