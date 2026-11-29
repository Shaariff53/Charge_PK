import type { UserProfileDto } from '@charge-pk/shared';
import type { User } from '../../db/schema';

/** The only shape a user record ever leaves the server in. Add fields here deliberately. */
export function toUserProfileDto(user: User): UserProfileDto {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    email: user.email,
    city: user.city,
    avatarUrl: user.avatarUrl,
    language: user.language,
    roles: user.roles,
    activeRole: user.activeRole,
    profileComplete: user.name.trim().length >= 2,
    createdAt: user.createdAt.toISOString(),
  };
}
