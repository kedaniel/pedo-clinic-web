// Loads FAKE demo data: staff, branches, prices, medicines, a fake vaccine schedule and three families.
// Local throwaway databases, a preview database through .github/workflows/demo-data-preview.yml (DECISIONS.md
// 17), or production before launch through .github/workflows/demo-data-production.yml while it holds no real
// account (DECISIONS.md 32). Public repo: invented people only; the shared demo password is not a secret.
import { dayInZone, formatCode } from "@pedo/shared";
import { inviteGuardian } from "../src/lib/accounts/guardians.ts";
import { acceptInvite, createInvite } from "../src/lib/auth/invites.ts";
import { config } from "../src/lib/config.ts";
import { db, disconnectDb } from "../src/lib/db.ts";
import { clinicDayRange } from "../src/lib/days.ts";
import { completeDemoMedicines, createCatalogue } from "./demo/catalogue.ts";
import { createFamilies, DEMO_CHILD_RENAMES, measuresOf } from "./demo/families.ts";
import { openTodaysQueue } from "./demo/queue.ts";
import { assertDemoTarget } from "./demo/guard.ts";

const DEMO_PASSWORD = "demo-password-123";

async function staffAccount(email: string, name: string, role: "DOCTOR" | "RECEPTIONIST"): Promise<number> {
  await acceptInvite(await createInvite({ email, name, role }), DEMO_PASSWORD);
  return (await db().user.findUniqueOrThrow({ where: { email }, select: { id: true } })).id;
}

/** Before launch, production may hold only demo accounts; one real account stops the loader (DECISIONS.md 32). */
async function assertNoRealAccounts(): Promise<void> {
  const real = await db().user.count({
    where: {
      OR: [
        { role: { not: "GUARDIAN" }, NOT: { email: { endsWith: "@demo.pedo.test" } } },
        { role: "GUARDIAN", NOT: { name: { startsWith: "Demo " } } },
      ],
    },
  });
  if (real > 0)
    throw new Error(`Refusing: this database has ${real} real account(s). Demo data is for before launch only.`);
}

/**
 * Demo data loaded before the growth chart (PR 12) has weights but no length or head: fill them in on the
 * weighed demo visits that lack both, so re-running the loader makes the growth screens show points.
 */
async function backfillMeasures(): Promise<number> {
  const visits = await db().visit.findMany({
    where: { weightGrams: { not: null }, heightMm: null, headMm: null },
    select: { id: true, childId: true, openedAt: true },
  });
  for (const v of visits) {
    const on = dayInZone(v.openedAt, config().clinicTimeZone);
    await db().$transaction(async (tx) =>
      tx.visit.update({ where: { id: v.id }, data: await measuresOf(tx, v.childId, on) }),
    );
  }
  return visits.length;
}

/**
 * Salaries are an expense category (Karen, 2026-12-10). Databases loaded before that get the category and one
 * demo salary, so the Finances screen shows it.
 */
async function ensureSalaries(): Promise<boolean> {
  const { id: categoryId } = await db().expenseCategory.upsert({
    where: { name: "Salaries" },
    create: { name: "Salaries" },
    update: {},
  });
  if ((await db().expense.count({ where: { categoryId } })) > 0) return false;
  const doctor = await db().user.findUniqueOrThrow({ where: { email: "doctor@demo.pedo.test" }, select: { id: true } });
  const branch = await db().branch.findFirstOrThrow({ orderBy: { id: "asc" }, select: { id: true } });
  await db().expense.create({
    data: {
      spentOn: new Date(`${today()}T00:00:00Z`),
      branchId: branch.id,
      categoryId,
      amountPiastres: 1200000,
      note: "Demo nurse salary",
      createdById: doctor.id,
    },
  });
  return true;
}

/**
 * The demo staff carry the clinic's real doctor's and receptionist's names (Karen chose to have them in the
 * public code, 2026-12-12); their demo emails stay, so they are still recognised as demo accounts.
 */
const STAFF_NAMES = {
  doctor: { email: "doctor@demo.pedo.test", name: "Dr. Samuel" },
  receptionist: { email: "reception@demo.pedo.test", name: "Eman" },
} as const;

/** Renames staff and children in a database loaded before the names changed. Returns how many rows changed. */
async function ensureDemoNames(): Promise<number> {
  let changed = 0;
  for (const s of Object.values(STAFF_NAMES)) {
    changed += (
      await db().user.updateMany({ where: { email: s.email, NOT: { name: s.name } }, data: { name: s.name } })
    ).count;
  }
  for (const c of DEMO_CHILD_RENAMES) {
    changed += (
      await db().child.updateMany({
        where: { nameEn: c.from, guardians: { some: { guardian: { name: { startsWith: "Demo " } } } } },
        data: { nameAr: c.nameAr, nameEn: c.nameEn },
      })
    ).count;
  }
  return changed;
}

const today = () => dayInZone(new Date(), config().clinicTimeZone);

async function main(): Promise<void> {
  const url = assertDemoTarget(process.env);
  console.log(`Loading demo data into ${url.hostname}${url.pathname}`);
  if (process.env.DEMO_TARGET === "production-prelaunch") await assertNoRealAccounts();
  if ((await db().branch.count()) > 0) {
    const opened = await db().$transaction((tx) => openTodaysQueue(tx, clinicDayRange(today()).from, new Date()));
    const measured = await backfillMeasures();
    console.log(`This database already has clinic data. Opened ${opened} visits in today's queue.`);
    console.log(`Added demo length and head to ${measured} weighed visits.`);
    if (await ensureSalaries()) console.log("Added the Salaries expense category with one demo salary.");
    console.log(`Completed ${await db().$transaction(completeDemoMedicines)} demo medicines.`);
    console.log(`Renamed ${await ensureDemoNames()} demo staff and children.`);
    return;
  }
  const staff = {
    doctorId: await staffAccount(STAFF_NAMES.doctor.email, STAFF_NAMES.doctor.name, "DOCTOR"),
    receptionistId: await staffAccount(STAFF_NAMES.receptionist.email, STAFF_NAMES.receptionist.name, "RECEPTIONIST"),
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
