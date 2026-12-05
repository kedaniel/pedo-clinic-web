// Used only by the Prisma CLI (generate, migrate deploy). Runtime config is src/lib/config.ts.
// DATABASE_URL is the direct (non-pooled) URL here: migrations need it.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL ?? "postgresql://unset@localhost/unset",
  },
});
