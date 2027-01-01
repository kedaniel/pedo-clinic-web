// Plans B3 and RX: the doctor's medicines list. Add, edit, duplicates, inactive, Arabic search, the CSV import
// with its reasons, the picker showing only ready medicines, and nobody else may change it.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { importResultSchema, MEDICINE_CSV_COLUMNS, medicineListSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};

before(async () => {
  await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "doctor") => call(method, path, body, tokens[who]);
const list = async (q = "", which = "active") =>
  medicineListSchema.parse(data(await send("GET", `/medicines?list=${which}&q=${encodeURIComponent(q)}`)));
const picker = async (q = "") =>
  medicineListSchema.parse(data(await send("GET", `/medicines?q=${encodeURIComponent(q)}`)));

// Invented numbers, not clinical advice.
const ibu = {
  genericName: "Ibuprofen",
  tradeName: "Demo-Ibu",
  nameAr: "ديمو إيبو",
  strength: null,
  group: "NSAIDs",
  form: "SYRUP",
  strengthMg: 100,
  strengthMl: 5,
  dropsPerMl: null,
  dosePerKgDayMg: 30,
  maxSingleDoseMg: 400,
  maxDailyDoseMg: 1200,
  fixedDose: null,
  timesPerDay: 3,
  durationDays: 3,
  usageNoteAr: "بعد الأكل",
};

test("the doctor adds a medicine with a new group, edits it, and duplicates conflict", async () => {
  const res = await send("POST", "/medicines", ibu);
  assert.equal(res.status, 201);
  const id = (data(res) as { id: number }).id;
  assert.equal((await send("POST", "/medicines", ibu)).status, 409);
  assert.ok((await list()).groups.includes("NSAIDs"));
  assert.equal((await send("PUT", `/medicines/${id}`, { ...ibu, maxDailyDoseMg: 1000 })).status, 204);
  const found = (await list("ibu")).medicines.find((m) => m.id === id)!;
  assert.deepEqual([found.maxDailyDoseMg, found.strength, found.ready], [1000, "100 mg / 5 ml", true]);
  assert.equal((await send("PUT", "/medicines/999999", ibu)).status, 404);
  assert.equal((await send("POST", "/medicines", { ...ibu, dosePerKgDayMg: -1 })).status, 400);
  assert.equal((await send("POST", "/medicines", { ...ibu, tradeName: "X", dosePerKgDayMg: null })).status, 400);
  assert.equal((await send("POST", "/medicines", { ...ibu, tradeName: "Y", strengthMl: null })).status, 400);
});

test("search by Arabic name; inactive medicines leave the picker and come back", async () => {
  const [id] = (await picker("ديمو إيبو")).medicines.map((m) => m.id);
  assert.ok(id, "found by its Arabic name");
  assert.equal((await send("PUT", `/medicines/${id}/active`, { active: false })).status, 204);
  const inPicker = async () => (await picker("Demo-Ibu")).medicines.some((m) => m.id === id);
  assert.equal(await inPicker(), false);
  assert.ok((await list("Demo-Ibu", "inactive")).medicines.some((m) => m.id === id && !m.active));
  assert.equal((await send("PUT", `/medicines/${id}/active`, { active: true })).status, 204);
  assert.equal(await inPicker(), true);
});

test("a medicine from before the new fields is listed as incomplete and stays out of the picker", async () => {
  const groupId = (await db().medicineGroup.findFirstOrThrow()).id;
  await db().medicine.create({ data: { genericName: "Old", tradeName: "Demo-Older", strength: "1 mg", groupId } });
  assert.equal((await picker("Demo-Older")).medicines.length, 0);
  const [old] = (await list("Demo-Older")).medicines;
  assert.deepEqual([old?.form, old?.ready], [null, false]);
});

test("many incomplete medicines never push a ready one off the picker (DR-88)", async () => {
  const groupId = (await db().medicineGroup.findFirstOrThrow()).id;
  const row = (n: number) => ({ genericName: "Crowd", tradeName: `Crowd-A${n}`, strength: "1 mg", groupId });
  const data = Array.from({ length: 31 }, (_, n) => ({ ...row(n), form: "SYRUP" as const }));
  await db().medicine.createMany({ data });
  assert.equal((await send("POST", "/medicines", { ...ibu, genericName: "Crowd", tradeName: "Crowd-Z" })).status, 201);
  assert.deepEqual(
    (await picker("Crowd")).medicines.map((m) => m.tradeName),
    ["Crowd-Z"],
  );
});

test("the CSV import creates, updates by trade name and strength, and names each failed row", async () => {
  const csv = [
    MEDICINE_CSV_COLUMNS.join(","),
    "Ibuprofen,Demo-Ibu,100 mg / 5 ml,NSAIDs,30,400,900,,syrup,100,5,,3,3,,",
    "Azithromycin,Demo-Azi,,Macrolides,10,500,500,,syrup,200,5,,1,3,,",
    "Broken,,1 mg,X,1,1,1,,tablet,1,,,1,,,",
    "Nodose,Demo-Nodose,,X,,,,,syrup,1,5,,1,,,",
  ].join("\n");
  const result = importResultSchema.parse(data(await send("POST", "/medicines/import", { csv })));
  assert.deepEqual([result.created, result.updated], [1, 1]);
  assert.deepEqual(
    result.errors.map((e) => [e.line, e.issue]),
    [
      [4, "MISSING_NAME"],
      [5, "MISSING_DOSE_RULE"],
    ],
  );
  const meds = (await list()).medicines;
  assert.equal(meds.find((m) => m.tradeName === "Demo-Ibu")!.maxDailyDoseMg, 900);
  assert.ok(meds.some((m) => m.tradeName === "Demo-Azi" && m.strength === "200 mg / 5 ml"));
  assert.ok(!meds.some((m) => m.tradeName === "Demo-Nodose"));
});

test("only the doctor manages medicines", async () => {
  assert.equal((await send("GET", "/medicines", undefined, "reception")).status, 403);
  assert.equal((await send("POST", "/medicines", ibu, "reception")).status, 403);
  assert.equal((await send("PUT", "/medicines/1/active", { active: false }, "reception")).status, 403);
});
