import {
  RequestOtpResponse,
  UserProfileDto,
  VerifyOtpResponse,
  type UpdateProfileBody,
} from '@charge-pk/shared';
import type { CompleteProfileInput, OtpRequestResult, UserProfile, UserRole, VerifyOtpResult } from '@/types';
import type { IAuthRepository } from '../interfaces/AuthRepository';
import { authSession } from './authSession';
import { apiRequest } from './httpClient';

/**
 * Login and profile against the real API.
 *
 * The userId arguments in IAuthRepository are ignored on purpose: the server identifies the
 * user from the access token only, so a wrong or forged id can never act on another account.
 */

function toUserProfile(dto: UserProfileDto): UserProfile {
  return {
    id: dto.id,
    name: dto.name,
    phone: dto.phone,
    email: dto.email ?? undefined,
    city: dto.city ?? undefined,
    avatar: dto.avatarUrl ?? undefined,
    roles: dto.roles,
    activeRole: dto.activeRole,
    createdAt: dto.createdAt,
  };
}

export class ApiAuthRepository implements IAuthRepository {
  async requestOtp(phone: string): Promise<OtpRequestResult> {
    const res = RequestOtpResponse.parse(
      await apiRequest('POST', '/auth/otp/request', { auth: false, body: { phone } })
    );
    return { success: true, message: 'Code sent by SMS.', expiresInSeconds: res.expiresInSeconds };
  }

  async verifyOtp(phone: string, otp: string): Promise<VerifyOtpResult> {
    const device = await authSession.getDevice();
    const res = VerifyOtpResponse.parse(
      await apiRequest('POST', '/auth/otp/verify', { auth: false, body: { phone, code: otp, device } })
    );
    await authSession.save(res);
    const user = toUserProfile(res.user);
    // The app's onboarding flow expects a null user until the profile is complete.
    return {
      user: res.user.profileComplete ? user : null,
      // Tokens live in secure storage; the UI only needs to know a session exists.
      token: 'secure-session',
      isNewUser: res.isNewUser || !res.user.profileComplete,
    };
  }

  async login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }> {
    const res = await this.verifyOtp(phone, otp);
    const user = res.user ?? (await this.getCurrentUser());
    if (!user) throw new Error('Could not load your profile.');
    return { user, token: res.token };
  }

  async completeProfile(_userId: string, data: CompleteProfileInput): Promise<UserProfile> {
    // Avatar upload is not supported yet; avatars are added with the file-upload work.
    const body: UpdateProfileBody = { name: data.name };
    if (data.email) body.email = data.email;
    if (data.city) body.city = data.city;
    return this.patchMe(body);
  }

  async setUserRoles(_userId: string, roles: UserRole[], activeRole: UserRole): Promise<UserProfile> {
    const dto = UserProfileDto.parse(await apiRequest('PUT', '/me/roles', { body: { roles, activeRole } }));
    return toUserProfile(dto);
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    if (!(await authSession.getRefreshToken()) && !authSession.getAccessToken()) return null;
    return toUserProfile(UserProfileDto.parse(await apiRequest('GET', '/me')));
  }

  async updateProfile(_userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    // Only fields the user may change are ever sent; everything else is dropped here and
    // would be rejected by the server anyway.
    const body: UpdateProfileBody = {};
    if (updates.name !== undefined) body.name = updates.name;
    if (updates.email !== undefined) body.email = updates.email || null;
    if (updates.city !== undefined) body.city = updates.city || null;
    if (Object.keys(body).length === 0) {
      const current = await this.getCurrentUser();
      if (!current) throw new Error('Not signed in.');
      return current;
    }
    return this.patchMe(body);
  }

  async logout(): Promise<void> {
    try {
      if (authSession.getAccessToken() || (await authSession.getRefreshToken())) {
        await apiRequest('POST', '/auth/logout');
      }
    } finally {
      // Even if the server cannot be reached, this device forgets the session.
      await authSession.clear();
    }
  }

  private async patchMe(body: UpdateProfileBody): Promise<UserProfile> {
    return toUserProfile(UserProfileDto.parse(await apiRequest('PATCH', '/me', { body })));
  }
}
