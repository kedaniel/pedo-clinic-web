// Plan B5: the doctor's vaccine catalogue, a child's plan and timeline, overrides, a dose given at a visit, and
// reviewing guardians' reports (docs/rules/vaccinations.md 1-5). Receptionists and guardians are refused.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { childVaccinePlanSchema, vaccineCatalogueSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
let ids: Record<string, number> = {};

before(async () => {
  ids = await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.samira = await signIn(call, "+201000000301");
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "doctor") => call(method, path, body, tokens[who]);
const catalogue = async () => vaccineCatalogueSchema.parse(data(await send("GET", "/vaccine-catalogue")));
const planOf = async (child: string) =>
  childVaccinePlanSchema.parse(data(await send("GET", `/children/${ids[child]}/vaccine-plan`)));
const rule = (n: number, age: number) => ({
  doseNumber: n,
  recommendedAgeDays: age,
  minAgeDays: age - 14,
  minGapDays: n > 1 ? 28 : null,
  maxAgeDays: null,
});

test("only the doctor manages the catalogue and a child's plan", async () => {
  for (const who of ["reception", "samira"]) {
    assert.equal((await send("GET", "/vaccine-catalogue", undefined, who)).status, 403, who);
    assert.equal((await send("GET", `/children/${ids.Nour}/vaccine-plan`, undefined, who)).status, 403, who);
  }
});

test("the doctor adds a disease and a product with its rules, then edits the rules", async () => {
  const disease = await send("POST", "/diseases", { code: "MenB", nameAr: "السحائي ب", nameEn: "Meningococcal B" });
  assert.equal(disease.status, 201);
  assert.equal((await send("POST", "/diseases", { code: "menb", nameAr: "x", nameEn: "x" })).status, 409);
  const diseaseId = (data(disease) as { id: number }).id;
  const body = {
    name: "Demo MenB",
    programme: "PRIVATE",
    parentNoteAr: "ملاحظة",
    parentNoteEn: "A note for parents.",
    diseaseIds: [diseaseId],
    rules: [rule(1, 61), rule(2, 122)],
  };
  assert.equal((await send("POST", "/vaccine-products", { ...body, rules: [rule(2, 61)] })).status, 400);
  const created = await send("POST", "/vaccine-products", body);
  assert.equal(created.status, 201);
  assert.equal((await send("POST", "/vaccine-products", body)).status, 409, "names are unique");
  const id = (data(created) as { id: number }).id;
  const edited = { ...body, rules: [rule(1, 61), rule(2, 122), rule(3, 365)] };
  assert.equal((await send("PUT", `/vaccine-products/${id}`, edited)).status, 204);
  const saved = (await catalogue()).products.find((p) => p.id === id)!;
  assert.deepEqual(saved.diseaseIds, [diseaseId]);
  assert.deepEqual(
    saved.rules.map((r) => r.recommendedAgeDays),
    [61, 122, 365],
  );
  assert.equal((await send("PUT", "/vaccine-products/99999", edited)).status, 404);
});

test("ticking a product adds it to the child's timeline; unticking keeps the records", async () => {
  const before = await planOf("Nour");
  const mmr = before.products.find((p) => p.name === "Demo MMR")!;
  const hexa = before.products.find((p) => p.name === "Demo Hexa")!;
  assert.ok(mmr.planned && !hexa.planned);
  assert.equal(hexa.doses.length, 0);
  assert.equal((await send("PUT", `/children/${ids.Nour}/vaccine-plan`, { productIds: [hexa.id] })).status, 204);
  const after = await planOf("Nour");
  assert.equal(after.products.find((p) => p.id === hexa.id)!.doses.length, 3);
  const mmrAfter = after.products.find((p) => p.id === mmr.id)!;
  assert.ok(!mmrAfter.planned);
  assert.equal(mmrAfter.records.length, 2, "records stay when the plan changes");
  await send("PUT", `/children/${ids.Nour}/vaccine-plan`, { productIds: [hexa.id, mmr.id] });
});

test("an override moves one dose's date and can be cleared", async () => {
  const hexa = (await planOf("Nour")).products.find((p) => p.name === "Demo Hexa")!;
  const path = `/children/${ids.Nour}/vaccine-overrides`;
  const dueOn = hexa.doses[0]!.on === "2027-01-15" ? "2027-01-16" : "2027-01-15";
  assert.equal((await send("PUT", path, { productId: hexa.id, doseNumber: 1, dueOn })).status, 204);
  let dose = (await planOf("Nour")).products.find((p) => p.id === hexa.id)!.doses[0]!;
  assert.deepEqual([dose.on, dose.overridden], [dueOn, true]);
  assert.equal((await send("PUT", path, { productId: hexa.id, doseNumber: 9, dueOn })).status, 404);
  assert.equal((await send("PUT", path, { productId: hexa.id, doseNumber: 1, dueOn: null })).status, 204);
  dose = (await planOf("Nour")).products.find((p) => p.id === hexa.id)!.doses[0]!;
  assert.equal(dose.overridden, false);
});

test("a dose given at a visit is verified at once; a locked visit refuses it", async () => {
  const hexa = (await planOf("Nour")).products.find((p) => p.name === "Demo Hexa")!;
  const dose = { productId: hexa.id, doseNumber: 1 };
  const old = await db().visit.findFirstOrThrow({ where: { childId: ids.Nour }, orderBy: { openedAt: "desc" } });
  assert.equal((await send("POST", `/visits/${old.id}/vaccine-doses`, dose)).status, 409, "20 days old");
  const visit = await db().visit.findFirstOrThrow({ orderBy: { openedAt: "desc" } });
  await send("PUT", `/children/${visit.childId}/vaccine-plan`, { productIds: [hexa.id] });
  const path = `/visits/${visit.id}/vaccine-doses`;
  assert.equal((await send("POST", path, dose, "reception")).status, 403);
  assert.equal((await send("POST", path, dose)).status, 201);
  assert.equal((await send("POST", path, dose)).status, 409, "already recorded");
  const plan = childVaccinePlanSchema.parse(data(await send("GET", `/children/${visit.childId}/vaccine-plan`)));
  const record = plan.products.find((p) => p.id === hexa.id)!.records.find((r) => r.doseNumber === 1)!;
  assert.deepEqual([record.source, record.status], ["CLINIC", "VERIFIED"]);
});

test("the doctor verifies or rejects a guardian's report, never a clinic dose", async () => {
  const mmr = (await planOf("Nour")).products.find((p) => p.name === "Demo MMR")!;
  const reported = mmr.records.find((r) => r.status === "REPORTED")!;
  const path = `/vaccine-doses/${reported.id}`;
  assert.equal((await send("PATCH", path, { action: "VERIFY", givenOn: "2999-01-01" })).status, 400);
  assert.equal((await send("PATCH", path, { action: "REJECT" })).status, 204);
  assert.equal((await send("PATCH", path, { action: "VERIFY" })).status, 409, "already reviewed");
  const after = (await planOf("Nour")).products.find((p) => p.id === mmr.id)!;
  assert.equal(after.records.find((r) => r.id === reported.id)!.status, "REJECTED");
  assert.equal(after.doses.find((d) => d.doseNumber === 2)!.status !== "GIVEN", true, "a rejected dose is due again");
  const clinic = await db().vaccineDose.findFirstOrThrow({ where: { source: "CLINIC" } });
  assert.equal((await send("PATCH", `/vaccine-doses/${clinic.id}`, { action: "REJECT" })).status, 409);
});
