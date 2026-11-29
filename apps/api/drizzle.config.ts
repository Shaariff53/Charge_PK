import { defineConfig } from 'drizzle-kit';

// `drizzle-kit generate` only reads the schema file; it does not connect to a database.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  strict: true,
  verbose: true,
});
