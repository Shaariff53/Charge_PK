import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { users, type User } from '../../db/schema';
import { AppError, Errors } from '../../lib/errors';

/**
 * Permission checks read the user from the database on every request (not from the token),
 * so suspending an account or removing a permission takes effect immediately.
 */

export async function loadActiveUser(db: Database, userId: string): Promise<User> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || user.status !== 'active') throw Errors.unauthorized();
  return user;
}

/** A user who has turned on hosting and completed their profile. */
export async function requireHost(db: Database, userId: string): Promise<User> {
  const user = await loadActiveUser(db, userId);
  if (!user.roles.includes('host')) throw new AppError(403, 'host_role_required', 'Turn on hosting in your profile first.');
  if (user.name.trim().length < 2) throw new AppError(403, 'profile_incomplete', 'Add your name to your profile first.');
  return user;
}

/** Charge.pk staff. The permission is granted outside the API (scripts/grant-staff.ts). */
export async function requireStaff(db: Database, userId: string): Promise<User & { staffRole: NonNullable<User['staffRole']> }> {
  const user = await loadActiveUser(db, userId);
  // Same answer as a route that does not exist, so the admin API does not advertise itself.
  if (!user.staffRole) throw Errors.notFound();
  return user as User & { staffRole: NonNullable<User['staffRole']> };
}
