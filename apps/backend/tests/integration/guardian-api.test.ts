// Plan A: the guardian's API on the demo families. Scope, select per caller, and the writes she may make.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import {
  childProfileSchema,
  dueSoonSchema,
  myChildrenSchema,
  printableDocumentSchema,
  sessionSchema,
  sharedVisitsSchema,
  vaccineTimelineSchema,
} from "@pedo/shared";
import { createCatalogue } from "../../scripts/demo/catalogue.ts";
import { createFamilies } from "../../scripts/demo/families.ts";
import { inviteGuardian } from "../../src/lib/accounts/guardians.ts";
import { acceptInvite, createInvite } from "../../src/lib/auth/invites.ts";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { resetDb, useServer } from "./helpers.ts";

const { call } = useServer();
const PASSWORD = "demo-password-123";
const tokens: Record<string, string> = {};
const ids: Record<string, number> = {};

async function signIn(login: string): Promise<string> {
  const res = await call("POST", "/auth/login", { login, password: PASSWORD });
  assert.equal(res.status, 200, login);
  return sessionSchema.parse((res.body as unknown as { data: unknown }).data).accessToken;
}

async function staff(email: string, role: "DOCTOR" | "RECEPTIONIST"): Promise<number> {
  await acceptInvite(await createInvite({ email, name: role, role }), PASSWORD);
  return (await db().user.findUniqueOrThrow({ where: { email } })).id;
}

before(async () => {
  await resetDb();
  const s = {
    doctorId: await staff("d@example.test", "DOCTOR"),
    receptionistId: await staff("r@example.test", "RECEPTIONIST"),
  };
  const guardians = await db().$transaction(async (tx) =>
    createFamilies(tx, await createCatalogue(tx), s, clinicToday()),
  );
  for (const g of guardians) {
    const { code } = await inviteGuardian(g);
    if (code && g.active) await acceptInvite(code, PASSWORD);
  }
  for (const c of await db().child.findMany()) ids[c.nameEn!.split(" ")[0]!] = c.id;
  tokens.mona = await signIn("+201000000101");
  tokens.karim = await signIn("+201000000202");
  tokens.samira = await signIn("+201000000301");
  tokens.reception = await signIn("r@example.test");
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const get = (path: string, who: string) => call("GET", path, undefined, tokens[who]);

test("a guardian lists only her own children", async () => {
  const mine = myChildrenSchema.parse(data(await get("/children", "mona")));
  assert.deepEqual(mine.children.map((c) => c.nameEn).sort(), ["Ali Mina", "Salma Mina"]);
  assert.equal((await get(`/children/${ids.Nour}`, "mona")).status, 404);
});

test("medical details go to the guardian, not to the receptionist", async () => {
  const forSamira = childProfileSchema.parse(data(await get(`/children/${ids.Nour}`, "samira")));
  assert.equal(forSamira.allergies?.length, 2);
  assert.equal(forSamira.chronic?.[0]?.name, "Bronchial asthma");
  const forReception = childProfileSchema.parse(data(await get(`/children/${ids.Nour}`, "reception")));
  assert.equal(forReception.allergies, null);
});

test("visits show shared comments and final documents only", async () => {
  const visits = sharedVisitsSchema.parse(data(await get(`/children/${ids.Salma}/shared-visits`, "mona")));
  const bodies = visits.visits.flatMap((v) => v.comments.map((c) => c.body));
  assert.ok(bodies.some((b) => b.startsWith("Ear infection")));
  assert.ok(!bodies.some((b) => b.startsWith("Demo note: right ear")), "doctor-only comment leaked");
  const docId = visits.visits[0]!.documents[0]!.id;
  const doc = printableDocumentSchema.parse(data(await get(`/documents/${docId}`, "mona")));
  assert.equal(doc.items[0]?.tradeName, "Demo-Amox");
  assert.ok(!JSON.stringify(doc).includes("355"), "a dose leaked into the guardian's document");
  assert.equal((await get(`/documents/${docId}`, "karim")).status, 404);
  assert.equal((await get(`/children/${ids.Salma}/shared-visits`, "reception")).status, 403);
});

test("the vaccine timeline and the due-soon list", async () => {
  const ali = vaccineTimelineSchema.parse(data(await get(`/children/${ids.Ali}/vaccines`, "mona")));
  const hexa = ali.products.find((p) => p.name === "Demo Hexa")!;
  assert.deepEqual(
    hexa.doses.map((d) => d.status),
    ["GIVEN", "GIVEN", "GIVEN"],
  );
  const due = dueSoonSchema.parse(data(await get("/me/due-soon", "karim")));
  assert.deepEqual(due.items.map((i) => i.vaccine?.name).sort(), ["Demo Hexa", "Demo Rota"]);
  const monas = dueSoonSchema.parse(data(await get("/me/due-soon", "mona")));
  assert.ok(monas.items.some((i) => i.kind === "FOLLOW_UP" && i.childId === ids.Salma));
});

test("a guardian reports a dose given elsewhere, once", async () => {
  const product = await db().vaccineProduct.findUniqueOrThrow({ where: { name: "Demo Hexa" } });
  const body = { productId: product.id, doseNumber: 1, givenOn: clinicToday() };
  const path = `/children/${ids.Youssef}/vaccine-reports`;
  assert.equal((await call("POST", path, { ...body, givenOn: "2099-01-01" }, tokens.karim)).status, 400);
  assert.equal((await call("POST", path, body, tokens.karim)).status, 201);
  assert.equal((await call("POST", path, body, tokens.karim)).status, 409);
  assert.equal((await call("POST", path, body, tokens.mona)).status, 404);
  const t = vaccineTimelineSchema.parse(data(await get(`/children/${ids.Youssef}/vaccines`, "karim")));
  const first = t.products.find((p) => p.id === product.id)!.doses[0]!;
  assert.deepEqual(first, { doseNumber: 1, status: "GIVEN", on: body.givenOn, verified: false });
});

test("first foods are ticked and unticked; language is saved", async () => {
  const path = `/children/${ids.Youssef}/foods/egg`;
  assert.equal((await call("PUT", path, { triedOn: clinicToday() }, tokens.karim)).status, 204);
  let p = childProfileSchema.parse(data(await get(`/children/${ids.Youssef}`, "karim")));
  assert.deepEqual(p.foodsTried, [{ foodCode: "egg", triedOn: clinicToday() }]);
  assert.equal((await call("DELETE", path, undefined, tokens.karim)).status, 204);
  p = childProfileSchema.parse(data(await get(`/children/${ids.Youssef}`, "karim")));
  assert.deepEqual(p.foodsTried, []);
  assert.equal(
    (await call("PUT", `/children/${ids.Youssef}/foods/caviar`, { triedOn: clinicToday() }, tokens.karim)).status,
    400,
  );
  const me = await call("PATCH", "/me", { language: "EN" }, tokens.karim);
  assert.equal((data(me) as { language: string }).language, "EN");
});
