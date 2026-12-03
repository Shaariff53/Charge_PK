/**
 * Gives or removes Charge.pk staff permission. Staff can review charger listings
 * (/v1/admin/...). This is deliberately not possible through the API.
 *
 *   npm run staff:grant -w apps/api -- 0300 1234567 reviewer
 *   npm run staff:grant -w apps/api -- 0300 1234567 none
 *
 * The person must have signed in to the app once. Every change is written to the audit log.
 */
import { and, eq, ne } from 'drizzle-orm';
import { normalizePakistaniMobile } from '@charge-pk/shared';
import { createDatabase } from '../src/db/client';
import { users } from '../src/db/schema';
import { writeAudit } from '../src/modules/audit/audit';

const ROLES = ['reviewer', 'admin', 'none'] as const;

async function main() {
  const args = process.argv.slice(2);
  const role = args.pop() as (typeof ROLES)[number] | undefined;
  const phoneInput = args.join(' ');
  if (!role || !ROLES.includes(role) || !phoneInput) {
    console.error('Usage: npm run staff:grant -w apps/api -- <phone> <reviewer|admin|none>');
    process.exit(1);
  }
  const phone = normalizePakistaniMobile(phoneInput);
  if (!phone.ok) {
    console.error('That is not a valid Pakistani mobile number.');
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set.');
    process.exit(1);
  }

  const { db, pool } = createDatabase(url, 1);
  try {
    const [user] = await db
      .update(users)
      .set({ staffRole: role === 'none' ? null : role })
      .where(and(eq(users.phone, phone.e164), ne(users.status, 'deleted')))
      .returning({ id: users.id });
    if (!user) {
      console.error('No account with that number. They need to sign in to the app once first.');
      process.exit(1);
    }
    await writeAudit(db, { actor: { type: 'system' }, action: role === 'none' ? 'staff.revoked' : 'staff.granted', target: { type: 'user', id: user.id }, metadata: { role } });
    console.log(role === 'none' ? 'Staff permission removed.' : `Granted: ${role}.`);
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
