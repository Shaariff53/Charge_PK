import { runMigrations } from '../src/db/migrate';
import { TEST_MIGRATION_URL } from './env';

export default async function setup(): Promise<void> {
  await runMigrations(TEST_MIGRATION_URL);
}
