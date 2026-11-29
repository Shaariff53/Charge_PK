import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/**
 * Applies pending migrations. Runs as the schema OWNER role (DATABASE_MIGRATION_URL),
 * never as the API's runtime role, which has no permission to change the schema.
 */
export async function runMigrations(url: string, migrationsFolder = defaultFolder()): Promise<void> {
  const client = new pg.Client({ connectionString: url, application_name: 'charge-pk-migrate' });
  await client.connect();
  try {
    await migrate(drizzle({ client }), { migrationsFolder });
  } finally {
    await client.end();
  }
}

function defaultFolder(): string {
  // Source layout: src/db/migrate.ts next to src/db/migrations. Built layout: dist/migrations.
  const here = path.dirname(fileURLToPath(import.meta.url));
  return process.env.MIGRATIONS_DIR ?? path.join(here, 'migrations');
}

const isEntryPoint = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isEntryPoint) {
  const url = process.env.DATABASE_MIGRATION_URL;
  if (!url) {
    console.error('DATABASE_MIGRATION_URL is not set (the schema owner connection, not the app role).');
    process.exit(1);
  }
  runMigrations(url)
    .then(() => console.log('Migrations applied.'))
    .catch((err: unknown) => {
      console.error('Migration failed:', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
