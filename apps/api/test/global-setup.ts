import pg from 'pg';
import { runMigrations } from '../src/db/migrate';
import { TEST_MIGRATION_URL } from './env';

export default async function setup(): Promise<void> {
  await runMigrations(TEST_MIGRATION_URL);
  // Start every run with no marketplace data, so searches and totals only see what the tests create.
  // (Users and the append-only audit log are kept; every test makes its own users.)
  const client = new pg.Client({ connectionString: TEST_MIGRATION_URL });
  await client.connect();
  try {
    await client.query('truncate table notifications, support_requests, listing_reports, disputes, booking_messages, reviews, bookings, charger_blocked_dates, chargers, vehicles, payouts, payout_accounts, files');
  } finally {
    await client.end();
  }
}
