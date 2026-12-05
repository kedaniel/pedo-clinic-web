// Seeds a throwaway LOCAL database with fake users. The repo is public: fake data only, ever.
// Refuses any non-local host. Usage: DATABASE_URL=postgresql://...@localhost:.../db pnpm db:seed
import { createInvite, acceptInvite } from "../src/lib/auth/invites.ts";
import { db, disconnectDb } from "../src/lib/db.ts";
import { assertLocalDatabase } from "./local-db-guard.ts";

/** Shared by every seeded account that has a password. Fake, local only. */
const SEED_PASSWORD = "seed-password-local-only";

// One account per role once roles exist (<role>@seed.pedo.test). Until then: one active account, one pending invite.
const ACTIVE = [{ email: "staff@seed.pedo.test", name: "Seed Staff" }];
const PENDING = [{ email: "invited@seed.pedo.test", name: "Seed Invitee" }];

async function main(): Promise<void> {
  const url = assertLocalDatabase(process.env.DATABASE_URL);
  console.log(`Seeding ${url.hostname}:${url.port || 5432}${url.pathname}`);
  for (const person of ACTIVE) {
    const existing = await db().user.findUnique({ where: { email: person.email }, select: { passwordHash: true } });
    if (existing?.passwordHash) continue;
    await acceptInvite(await createInvite(person), SEED_PASSWORD);
  }
  for (const person of PENDING) {
    const token = await createInvite(person);
    console.log(`Pending invite for ${person.email}: ${token}`);
  }
  console.log(`Done. Sign in with any active seed account and the password "${SEED_PASSWORD}".`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
