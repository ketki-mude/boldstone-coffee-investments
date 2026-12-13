import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// `prisma generate` doesn't need a database, so CI builds work without DATABASE_URL.
// Migrations and seeding do need it (set it in apps/api/.env).
// On the server, MIGRATE_DATABASE_URL can hold a separate connection string for the Prisma CLI,
// because the CLI and the app (node-postgres) read SSL settings differently. See deploy/README.md.
const url = process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(url ? { datasource: { url } } : {}),
});
