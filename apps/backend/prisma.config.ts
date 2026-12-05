// Used only by the Prisma CLI (generate, migrate deploy). Runtime config is src/lib/config.ts.
// Migrations need the direct (non-pooled) URL: DIRECT_DATABASE_URL, or DATABASE_URL_UNPOOLED as the
// Vercel-Neon integration names it, else DATABASE_URL.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url:
      process.env.DIRECT_DATABASE_URL ??
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      "postgresql://unset@localhost/unset",
  },
});
