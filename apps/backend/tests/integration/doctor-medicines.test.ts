// Plan B3: the doctor's medicines list. Add, edit, duplicates, the CSV import, and nobody else may change it.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { importResultSchema, medicineListSchema } from "@pedo/shared";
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
const list = async (q = "") => medicineListSchema.parse(data(await send("GET", `/medicines?all=1&q=${q}`)));

const ibu = {
  genericName: "Ibuprofen",
  tradeName: "Demo-Ibu",
  strength: "100 mg / 5 ml",
  group: "NSAIDs",
  dosePerKgMg: 10,
  maxSingleDoseMg: 400,
  maxDailyDoseMg: 1200,
};

test("the doctor adds a medicine with a new group, edits it, and duplicates conflict", async () => {
  const res = await send("POST", "/medicines", ibu);
  assert.equal(res.status, 201);
  const id = (data(res) as { id: number }).id;
  assert.equal((await send("POST", "/medicines", ibu)).status, 409);
  assert.ok((await list()).groups.includes("NSAIDs"));
  assert.equal((await send("PUT", `/medicines/${id}`, { ...ibu, maxDailyDoseMg: 1000 })).status, 204);
  const found = (await list("ibu")).medicines.find((m) => m.id === id)!;
  assert.equal(found.maxDailyDoseMg, 1000);
  assert.equal((await send("PUT", "/medicines/999999", ibu)).status, 404);
  assert.equal((await send("POST", "/medicines", { ...ibu, dosePerKgMg: -1 })).status, 400);
});

test("the CSV import creates, updates by trade name and strength, and reports bad lines", async () => {
  const csv = [
    "generic_name,trade_name,strength,group,dose_per_kg_mg,max_single_dose_mg,max_daily_dose_mg",
    "Ibuprofen,Demo-Ibu,100 mg / 5 ml,NSAIDs,10,400,900",
    "Azithromycin,Demo-Azi,200 mg / 5 ml,Macrolides,10,500,500",
    "Broken,,1 mg,X,1,1,1",
  ].join("\n");
  const result = importResultSchema.parse(data(await send("POST", "/medicines/import", { csv })));
  assert.deepEqual([result.created, result.updated], [1, 1]);
  assert.deepEqual(
    result.errors.map((e) => e.line),
    [4],
  );
  const meds = (await list()).medicines;
  assert.equal(meds.find((m) => m.tradeName === "Demo-Ibu")!.maxDailyDoseMg, 900);
  assert.ok(meds.some((m) => m.tradeName === "Demo-Azi" && m.group === "Macrolides"));
});

test("only the doctor manages medicines", async () => {
  assert.equal((await send("GET", "/medicines", undefined, "reception")).status, 403);
  assert.equal((await send("POST", "/medicines", ibu, "reception")).status, 403);
});
