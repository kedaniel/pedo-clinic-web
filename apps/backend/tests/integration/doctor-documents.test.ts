// Plan B4: prescriptions and school reports. Acknowledged warnings (maximum dose, allergy group), the 24-hour
// edit window, replacement after it, and guardians seeing only final documents without doses.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { printableDocumentSchema, visitDocumentsSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
let visitId = 0;
const meds: Record<string, number> = {};

before(async () => {
  const ids = await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.samira = await signIn(call, "+201000000301");
  visitId = (await db().visit.findFirstOrThrow({ where: { childId: ids.Nour }, orderBy: { openedAt: "desc" } })).id;
  for (const m of await db().medicine.findMany()) meds[m.tradeName] = m.id;
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "doctor") => call(method, path, body, tokens[who]);
const docs = async () => visitDocumentsSchema.parse(data(await send("GET", `/visits/${visitId}/documents`)));
const line = (medicine: string, doseMg: number | null, extra = {}) => ({
  medicineId: meds[medicine],
  doseMg,
  suggestedDoseMg: doseMg,
  dosesPerDay: 3,
  instructions: "5 ml every 8 hours for 5 days",
  ...extra,
});
const rx = (items: unknown[], extra = {}) => ({
  kind: "PRESCRIPTION",
  language: "AR",
  notes: "Diagnosis: demo",
  items,
  ...extra,
});

test("an allergy-group match and an over-maximum dose need the doctor's acknowledgement", async () => {
  const path = `/visits/${visitId}/documents`;
  assert.equal((await send("POST", path, rx([line("Demo-Amox", 100)]))).status, 409, "Nour is allergic to amoxicillin");
  assert.equal((await send("POST", path, rx([line("Demo-Para", 900)]))).status, 409, "over the single maximum");
  const ok = await send(
    "POST",
    path,
    rx([line("Demo-Amox", 100, { acknowledgeAllergy: true }), line("Demo-Para", 900, { acknowledgeMaxDose: true })]),
  );
  assert.equal(ok.status, 201);
  const doc = (await docs()).documents.find((d) => d.id === (data(ok) as { id: number }).id)!;
  assert.deepEqual(
    doc.items.map((i) => [i.allergyAcknowledged, i.maxDoseAcknowledged]),
    [
      [true, false],
      [false, true],
    ],
  );
  const listing = await docs();
  assert.ok(listing.medicineAllergies.length > 0);
  assert.equal((await send("GET", path, undefined, "reception")).status, 403);
});

test("edit for 24 hours, then only a replacement; guardians see the final one without doses", async () => {
  const created = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 2)]));
  const id = (data(created) as { id: number }).id;
  assert.equal((await send("PUT", `/documents/${id}`, rx([line("Demo-Cetri", 2.5)]))).status, 204);
  const early = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 3)], { replacesId: id }));
  assert.equal(early.status, 409, "still editable: edit it instead");

  await db().document.update({ where: { id }, data: { createdAt: new Date(Date.now() - 25 * 3_600_000) } });
  assert.equal((await send("PUT", `/documents/${id}`, rx([line("Demo-Cetri", 3)]))).status, 409, "locked");
  const repl = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 3)], { replacesId: id }));
  assert.equal(repl.status, 201);
  const newId = (data(repl) as { id: number }).id;
  const again = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 3)], { replacesId: id }));
  assert.equal(again.status, 409, "replaced once");
  const old = (await docs()).documents.find((d) => d.id === id)!;
  assert.equal(old.replacedById, newId);
  assert.equal(old.editable, false);

  assert.equal((await send("GET", `/documents/${id}`, undefined, "samira")).status, 404, "replaced stays doctor-only");
  const printable = await send("GET", `/documents/${newId}`, undefined, "samira");
  assert.equal(printable.status, 200);
  assert.ok(!JSON.stringify(data(printable)).includes("doseMg"), "no dose calculation for guardians");
  printableDocumentSchema.parse(data(await send("GET", `/documents/${newId}`)));
});

test("a school report needs its text; the receptionist cannot write documents", async () => {
  const path = `/visits/${visitId}/documents`;
  const report = { kind: "SCHOOL_REPORT", language: "EN", notes: null };
  assert.equal((await send("POST", path, report)).status, 400);
  assert.equal((await send("POST", path, { ...report, reportText: "Fit for school." })).status, 201);
  assert.equal((await send("POST", path, { ...report, reportText: "x" }, "reception")).status, 403);
});
