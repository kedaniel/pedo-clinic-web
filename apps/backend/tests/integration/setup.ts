// Integration tests run only on a throwaway local Postgres, never a shared or hosted one.
import { execSync } from "node:child_process";
import { assertLocalDatabase } from "../../scripts/local-db-guard.ts";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET ??= "integration-secret-integration-secret-0123456789";
assertLocalDatabase(process.env.DATABASE_URL);
execSync("npx prisma migrate deploy", { stdio: "ignore" });
