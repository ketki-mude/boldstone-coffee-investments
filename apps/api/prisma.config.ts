import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// `prisma generate` doesn't need a database, so CI builds work without DATABASE_URL.
// Migrations and seeding do need it (set it in apps/api/.env).
const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(url ? { datasource: { url } } : {}),
});
