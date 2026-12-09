// Loads FAKE demo data: staff, branches, prices, medicines, a fake vaccine schedule and three families.
// Local throwaway databases, or a preview database through .github/workflows/demo-data-preview.yml (DECISIONS.md
// 17). Never production. Public repo: invented people only; the shared demo password is not a secret.
import { dayInZone, formatCode } from "@pedo/shared";
import { inviteGuardian } from "../src/lib/accounts/guardians.ts";
import { acceptInvite, createInvite } from "../src/lib/auth/invites.ts";
import { config } from "../src/lib/config.ts";
import { db, disconnectDb } from "../src/lib/db.ts";
import { clinicDayRange } from "../src/lib/days.ts";
import { createCatalogue } from "./demo/catalogue.ts";
import { createFamilies } from "./demo/families.ts";
import { openTodaysQueue } from "./demo/queue.ts";
import { assertDemoTarget } from "./demo/guard.ts";

const DEMO_PASSWORD = "demo-password-123";

async function staffAccount(email: string, name: string, role: "DOCTOR" | "RECEPTIONIST"): Promise<number> {
  await acceptInvite(await createInvite({ email, name, role }), DEMO_PASSWORD);
  return (await db().user.findUniqueOrThrow({ where: { email }, select: { id: true } })).id;
}

const today = () => dayInZone(new Date(), config().clinicTimeZone);

async function main(): Promise<void> {
  const url = assertDemoTarget(process.env);
  console.log(`Loading demo data into ${url.hostname}${url.pathname}`);
  if ((await db().branch.count()) > 0) {
    const opened = await db().$transaction((tx) => openTodaysQueue(tx, clinicDayRange(today()).from, new Date()));
    console.log(`This database already has clinic data. Opened ${opened} visits in today's queue.`);
    return;
  }
  const staff = {
    doctorId: await staffAccount("doctor@demo.pedo.test", "Demo Doctor", "DOCTOR"),
    receptionistId: await staffAccount("reception@demo.pedo.test", "Demo Receptionist", "RECEPTIONIST"),
  };
  const guardians = await db().$transaction(
    async (tx) => {
      const families = await createFamilies(tx, await createCatalogue(tx), staff, today());
      await openTodaysQueue(tx, clinicDayRange(today()).from, new Date());
      return families;
    },
    { timeout: 120_000 },
  );
  const pending: string[] = [];
  for (const g of guardians) {
    const { code } = await inviteGuardian(g);
    if (code && g.active) await acceptInvite(code, DEMO_PASSWORD);
    else if (code) pending.push(`${g.name} (${g.phone}): invitation code ${formatCode(code)}`);
  }
  console.log(`Done. Password for every active demo account: ${DEMO_PASSWORD}`);
  console.log("Staff: doctor@demo.pedo.test, reception@demo.pedo.test");
  const active = [...new Set(guardians.filter((g) => g.active).map((g) => `${g.name} ${g.phone}`))];
  console.log(`Guardians (sign in with the mobile number): ${active.join(", ")}`);
  for (const line of pending) console.log(`Not joined yet: ${line}`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
