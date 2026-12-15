// The demo clinic for staff-side tests: staff accounts, catalogue, families and today's queue.
import assert from "node:assert/strict";
import { sessionSchema } from "@pedo/shared";
import { createCatalogue } from "../../scripts/demo/catalogue.ts";
import { createFamilies } from "../../scripts/demo/families.ts";
import { openTodaysQueue } from "../../scripts/demo/queue.ts";
import { inviteGuardian } from "../../src/lib/accounts/guardians.ts";
import { acceptInvite, createInvite } from "../../src/lib/auth/invites.ts";
import { db } from "../../src/lib/db.ts";
import { clinicDayRange, clinicToday } from "../../src/lib/days.ts";
import { resetDb, type useServer } from "./helpers.ts";

const PASSWORD = "demo-password-123";
type Call = ReturnType<typeof useServer>["call"];

async function staff(email: string, role: "DOCTOR" | "RECEPTIONIST"): Promise<number> {
  await acceptInvite(await createInvite({ email, name: role, role }), PASSWORD);
  return (await db().user.findUniqueOrThrow({ where: { email } })).id;
}

export async function signIn(call: Call, login: string): Promise<string> {
  const res = await call("POST", "/auth/login", { login, password: PASSWORD });
  assert.equal(res.status, 200, login);
  return sessionSchema.parse((res.body as unknown as { data: unknown }).data).accessToken;
}

/** Seeds the clinic; returns child ids by English name. */
export async function seedClinic(): Promise<Record<string, number>> {
  await resetDb();
  const s = {
    doctorId: await staff("d@example.test", "DOCTOR"),
    receptionistId: await staff("r@example.test", "RECEPTIONIST"),
  };
  const today = clinicToday();
  const guardians = await db().$transaction(async (tx) => {
    const families = await createFamilies(tx, await createCatalogue(tx), s, today);
    await openTodaysQueue(tx, clinicDayRange(today).from, new Date());
    return families;
  });
  for (const g of guardians) {
    const { code } = await inviteGuardian(g);
    if (code && g.active) await acceptInvite(code, PASSWORD);
  }
  const ids: Record<string, number> = {};
  // Keyed by first name ("Ali"), so the tests read the same since names carry the father's name.
  for (const c of await db().child.findMany()) ids[c.nameEn!.split(" ")[0]!] = c.id;
  return ids;
}
