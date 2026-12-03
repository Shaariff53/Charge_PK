import { z } from 'zod';

/**
 * Request and response shapes for login and the signed-in user.
 * Request bodies are strict: an unknown field is a 400, never silently ignored,
 * so a client cannot slip in fields such as roles or verification status.
 */

export const USER_ROLES = ['driver', 'host'] as const;
export const UserRole = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRole>;

export const LANGUAGES = ['en', 'ur'] as const;
export const Language = z.enum(LANGUAGES);
export type Language = z.infer<typeof Language>;

export const DEVICE_PLATFORMS = ['ios', 'android', 'web'] as const;

export const DeviceInfo = z.strictObject({
  /** A random id the app generates once per install and keeps in secure storage. */
  id: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/, 'Invalid device id'),
  name: z.string().trim().min(1).max(100),
  platform: z.enum(DEVICE_PLATFORMS),
});
export type DeviceInfo = z.infer<typeof DeviceInfo>;

export const RequestOtpBody = z.strictObject({
  phone: z.string().max(32),
});
export type RequestOtpBody = z.infer<typeof RequestOtpBody>;

export const RequestOtpResponse = z.object({
  sent: z.literal(true),
  expiresInSeconds: z.number().int(),
  resendAfterSeconds: z.number().int(),
});
export type RequestOtpResponse = z.infer<typeof RequestOtpResponse>;

export const VerifyOtpBody = z.strictObject({
  phone: z.string().max(32),
  code: z.string().regex(/^\d{6}$/, 'The code is 6 digits'),
  device: DeviceInfo,
});
export type VerifyOtpBody = z.infer<typeof VerifyOtpBody>;

export const RefreshBody = z.strictObject({
  refreshToken: z.string().min(32).max(256),
});
export type RefreshBody = z.infer<typeof RefreshBody>;

export const UserProfileDto = z.object({
  id: z.uuid(),
  phone: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  city: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  language: Language,
  roles: z.array(UserRole),
  activeRole: UserRole,
  /** False until the user has entered their name after first login. */
  profileComplete: z.boolean(),
  createdAt: z.string(),
});
export type UserProfileDto = z.infer<typeof UserProfileDto>;

export const AuthTokens = z.object({
  accessToken: z.string(),
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: z.number().int(),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof AuthTokens>;

export const VerifyOtpResponse = AuthTokens.extend({
  user: UserProfileDto,
  isNewUser: z.boolean(),
});
export type VerifyOtpResponse = z.infer<typeof VerifyOtpResponse>;

/** Only these profile fields can ever be changed by the user themselves. */
export const UpdateProfileBody = z
  .strictObject({
    name: z.string().trim().min(2).max(80),
    email: z.email().max(254).nullable(),
    city: z.string().trim().min(2).max(60).nullable(),
    language: Language,
    /** An uploaded file (purpose avatar), or null to remove the photo. */
    avatarFileId: z.uuid().nullable(),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Nothing to update');
export type UpdateProfileBody = z.infer<typeof UpdateProfileBody>;

export const SetRolesBody = z
  .strictObject({
    roles: z.array(UserRole).min(1).max(2),
    activeRole: UserRole,
  })
  .refine((body) => new Set(body.roles).size === body.roles.length, 'Roles must be unique')
  .refine((body) => body.roles.includes(body.activeRole), 'activeRole must be one of roles');
export type SetRolesBody = z.infer<typeof SetRolesBody>;

/** Every error response from the API has this shape. */
export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
