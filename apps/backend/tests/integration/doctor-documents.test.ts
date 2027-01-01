// Plan B4: prescriptions and school reports. Acknowledged warnings (maximum dose, allergy group), the 24-hour
// edit window, replacement after it, and guardians seeing only final documents without doses.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import {
  letterheadResponseSchema,
  printableDocumentSchema,
  sharedVisitsSchema,
  visitDocumentsSchema,
} from "@pedo/shared";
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
/** A line by amount in the medicine's unit (ml for the demo syrups); the server works out the mg. */
const line = (medicine: string, doseAmount: number | null, extra = {}) => ({
  medicineId: meds[medicine],
  doseAmount,
  suggestedDoseMg: null,
  dosesPerDay: 3,
  durationKind: "DAYS",
  durationDays: 5,
  instructions: "",
  ...extra,
});
const rx = (items: unknown[], extra = {}) => ({
  kind: "PRESCRIPTION",
  language: "AR",
  notes: "Diagnosis: demo",
  items,
  ...extra,
});

test("the dose weight is the one entered in this visit, never an earlier one (DR-76)", async () => {
  const { childId, branchId, visitTypeId, weightGrams } = await db().visit.findUniqueOrThrow({
    where: { id: visitId },
  });
  assert.ok(weightGrams, "the child was weighed at the visit before");
  const { id } = await db().visit.create({ data: { childId, branchId, visitTypeId } });
  const weight = async () => visitDocumentsSchema.parse(data(await send("GET", `/visits/${id}/documents`))).weightGrams;
  assert.equal(await weight(), null);
  assert.equal((await send("PATCH", `/visits/${id}`, { weightGrams: 21_000 })).status, 204);
  assert.equal(await weight(), 21_000);
  await db().visit.delete({ where: { id } });
});

test("an allergy-group match and an over-maximum dose need the doctor's acknowledgement", async () => {
  const path = `/visits/${visitId}/documents`;
  assert.equal((await send("POST", path, rx([line("Demo-Amox", 2)]))).status, 409, "Nour is allergic to amoxicillin");
  assert.equal(
    (await send("POST", path, rx([line("Demo-Para", 37.5)]))).status,
    409,
    "900 mg: over the single maximum",
  );
  const ok = await send(
    "POST",
    path,
    rx([line("Demo-Amox", 2, { acknowledgeAllergy: true }), line("Demo-Para", 37.5, { acknowledgeMaxDose: true })]),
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
  assert.deepEqual(
    doc.items.map((i) => [i.doseAmount, i.doseUnit, i.doseMg]),
    [
      [2, "ML", 100],
      [37.5, "ML", 900],
    ],
    "the server works out the mg from the strength",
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
  assert.equal((await send("GET", `/documents/${newId}`, undefined, "samira")).status, 404, "not sent yet");
  assert.equal((await send("POST", `/documents/${id}/send`, {})).status, 409, "a replaced one is never sent");
  assert.equal((await send("POST", `/documents/${newId}/send`, {})).status, 204);
  const printable = await send("GET", `/documents/${newId}`, undefined, "samira");
  assert.equal(printable.status, 200);
  assert.ok(!JSON.stringify(data(printable)).includes("doseMg"), "no dose calculation for guardians");
  printableDocumentSchema.parse(data(await send("GET", `/documents/${newId}`)));
});

test("fixed doses, missing amounts, durations and incomplete medicines", async () => {
  const path = `/visits/${visitId}/documents`;
  const ors = line("Demo-ORS", null, { durationKind: "UNTIL_FINISHED", durationDays: null });
  assert.equal((await send("POST", path, rx([ors]))).status, 201, "a fixed-dose medicine takes no amount");
  assert.equal((await send("POST", path, rx([{ ...ors, doseAmount: 1 }]))).status, 409);
  assert.equal((await send("POST", path, rx([line("Demo-Cetri", null)]))).status, 409, "a syrup needs its amount");
  const prn = line("Demo-Para Supp", 1, { durationKind: "WHEN_NEEDED" });
  assert.equal((await send("POST", path, rx([prn]))).status, 400, "days go with DAYS only");
  const created = await send("POST", path, rx([{ ...prn, durationDays: null }]));
  assert.equal(created.status, 201);
  const printable = printableDocumentSchema.parse(
    data(await send("GET", `/documents/${(data(created) as { id: number }).id}`)),
  );
  assert.deepEqual(printable.items[0]!.dose, {
    amount: 1,
    unit: "SUPPOSITORY",
    fixedDose: null,
    timesPerDay: 3,
    durationKind: "WHEN_NEEDED",
    durationDays: null,
  });
  const old = await db().medicine.create({
    data: {
      genericName: "Old",
      tradeName: "Demo-Old",
      strength: "1 mg",
      groupId: (await db().medicineGroup.findFirstOrThrow()).id,
    },
  });
  const incomplete = { ...line("Demo-Cetri", 1), medicineId: old.id };
  assert.equal((await send("POST", path, rx([incomplete]))).status, 409, "complete it on the Medicines page first");
});

test("a school report needs its text; the receptionist cannot write documents", async () => {
  const path = `/visits/${visitId}/documents`;
  const report = { kind: "SCHOOL_REPORT", language: "EN", notes: null };
  assert.equal((await send("POST", path, report)).status, 400);
  assert.equal((await send("POST", path, { ...report, reportText: "Fit for school." })).status, 201);
  assert.equal((await send("POST", path, { ...report, reportText: "x" }, "reception")).status, 403);
});

test("a document reaches the family only after Send, and a corrected one at once", async () => {
  const child = (await db().visit.findUniqueOrThrow({ where: { id: visitId }, select: { childId: true } })).childId;
  const shared = async () =>
    sharedVisitsSchema
      .parse(data(await send("GET", `/children/${child}/shared-visits`, undefined, "samira")))
      .visits.flatMap((v) => v.documents.map((d) => d.id));
  const sentAt = async (id: number) => (await docs()).documents.find((d) => d.id === id)!.sentAt;
  const created = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 2)]));
  const id = (data(created) as { id: number }).id;
  assert.equal(await sentAt(id), null);
  assert.ok(!(await shared()).includes(id), "not sent: not in her list");
  assert.equal((await send("POST", `/documents/${id}/send`, {}, "reception")).status, 403);
  assert.equal((await send("POST", `/documents/${id}/send`, {}, "samira")).status, 403);

  assert.equal((await send("POST", `/documents/${id}/send`, {})).status, 204);
  const first = await sentAt(id);
  assert.ok(first);
  assert.equal((await send("POST", `/documents/${id}/send`, {})).status, 204);
  assert.equal(await sentAt(id), first, "the first time is kept");
  assert.ok((await shared()).includes(id));

  await db().document.update({ where: { id }, data: { createdAt: new Date(Date.now() - 25 * 3_600_000) } });
  const repl = await send("POST", `/visits/${visitId}/documents`, rx([line("Demo-Cetri", 3)], { replacesId: id }));
  const newId = (data(repl) as { id: number }).id;
  const ids = await shared();
  assert.ok(ids.includes(newId) && !ids.includes(id), "the replacement of a sent one is there at once");
});

test("a prescription prints this visit's measurements and corrected diagnosis; a report has no diagnosis", async () => {
  await db().visit.update({
    where: { id: visitId },
    data: { weightGrams: 21_000, heightMm: null, diagnosis: "First thought" },
  });
  await db().diagnosisCorrection.create({ data: { visitId, body: "Corrected" } });
  const print = async (body: unknown) => {
    const made = data(await send("POST", `/visits/${visitId}/documents`, body)) as { id: number };
    return printableDocumentSchema.parse(data(await send("GET", `/documents/${made.id}`)));
  };
  const sheet = await print(rx([line("Demo-Cetri", 2)]));
  assert.deepEqual([sheet.weightGrams, sheet.heightMm, sheet.diagnosis], [21_000, null, "Corrected"]);
  assert.equal(sheet.items[0]!.form, "SYRUP");
  const report = await print({ kind: "SCHOOL_REPORT", language: "EN", notes: null, reportText: "Fit." });
  assert.equal(report.diagnosis, null);
});

test("only the doctor edits the letterhead; a guardian reads it for her prints", async () => {
  const head = {
    nameAr: "طبيب تجريبي",
    nameEn: "Demo Doctor",
    titles: "",
    contacts: "",
    whatsappPhone: "+201000000009",
    doctorLogo: "data:image/png;base64,AAAA",
    clinicLogo: null,
  };
  assert.equal((await send("PUT", "/letterhead", head, "reception")).status, 403);
  assert.equal((await send("PUT", "/letterhead", head, "samira")).status, 403);
  assert.equal((await send("PUT", "/letterhead", { ...head, doctorLogo: "https://example.test/x.png" })).status, 400);
  assert.equal((await send("PUT", "/letterhead", head)).status, 204);
  const read = letterheadResponseSchema.parse(data(await send("GET", "/letterhead", undefined, "samira")));
  assert.deepEqual(read.letterhead, head);
  assert.equal((await send("GET", "/letterhead", undefined, "reception")).status, 403);
});
