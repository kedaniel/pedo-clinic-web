import assert from "node:assert/strict";
import { test } from "node:test";
import { MEDICINE_CSV_COLUMNS, parseMedicinesCsv } from "./medicines-csv.ts";
import { medicineInputSchema } from "./medicines.ts";

const HEADER = MEDICINE_CSV_COLUMNS.join(",");
// Invented medicines and numbers, not clinical advice.
const rows = [
  'Paracetamol,Demo-Para,"120 mg, 5 ml",Analgesics,60,500,2000,ديمو بارا,syrup,120,5,,4,3,,بعد الأكل',
  "Paracetamol,Demo-Para Drops,,Analgesics,60,500,2000,,نقط,100,1,,4,,,",
  "Oral salts,Demo-ORS,1 sachet,Rehydration,,,,,other,,,,3,,1 sachet in 200 ml water,",
  ",Nameless,1 mg,X,1,1,1,,tablet,1,,,1,,,",
  "Ibuprofen,Demo-Ibu,,NSAIDs,,,,,syrup,100,5,,3,,,",
  "Ibuprofen,Demo-Ibu2,,NSAIDs,30,400,1200,,syrup,100,,,3,,,",
  "Ibuprofen,Demo-Ibu3,,NSAIDs,30,400,1200,,spray,100,5,,3,,,",
  "Ibuprofen,Demo-Ibu4,,NSAIDs,abc,400,1200,,syrup,100,5,,3,,,",
  'Paracetamol,Demo-Para,"120 mg, 5 ml",Analgesics,60,500,2000,,syrup,120,5,,4,,,',
  "Ibuprofen,Demo-Ibu5,,NSAIDs,30,400,1200,,syrup,100,5,,,,,",
];

test("the import reads good rows, Arabic form names, defaults and labels", () => {
  const { rows: good } = parseMedicinesCsv([`\uFEFF${HEADER}`, ...rows, ""].join("\r\n"));
  assert.deepEqual(
    good.map((r) => [r.tradeName, r.strength, r.form, r.dropsPerMl]),
    [
      ["Demo-Para", "120 mg, 5 ml", "SYRUP", null],
      ["Demo-Para Drops", "100 mg / 1 ml", "DROPS", 20],
      ["Demo-ORS", "1 sachet", "OTHER", null],
    ],
  );
  assert.equal(good[0]!.nameAr, "ديمو بارا");
  assert.equal(good[0]!.durationDays, 3);
  assert.equal(good[2]!.fixedDose, "1 sachet in 200 ml water");
});

test("every bad row is named with its reason, and none of them is imported", () => {
  const { errors } = parseMedicinesCsv([HEADER, ...rows].join("\n"));
  assert.deepEqual(
    errors.map((e) => [e.line, e.issue, e.column]),
    [
      [5, "MISSING_NAME", "generic_name"],
      [6, "MISSING_DOSE_RULE", null],
      [7, "MISSING_STRENGTH", null],
      [8, "BAD_FORM", "form"],
      [9, "BAD_NUMBER", "dose_per_kg_day_mg"],
      [10, "DUPLICATE_IN_FILE", "trade_name"],
      [11, "MISSING_DOSE_RULE", "times_per_day"],
    ],
  );
});

test("a file without the expected header (or the old per-dose one) is refused at line 1", () => {
  const old = "generic_name,trade_name,strength,group,dose_per_kg_mg,max_single_dose_mg,max_daily_dose_mg";
  for (const csv of ["name,strength\nx,y", `${old}\nx,y,z,g,1,1,1`]) {
    const { rows: good, errors } = parseMedicinesCsv(csv);
    assert.equal(good.length, 0);
    assert.deepEqual(errors, [{ line: 1, issue: "HEADER", column: null }]);
  }
});

test("fields that do not belong to the form are cleared", () => {
  const tablet = medicineInputSchema.parse({
    genericName: "x",
    tradeName: "y",
    nameAr: null,
    strength: null,
    group: "g",
    form: "TABLET",
    strengthMg: 250,
    strengthMl: 5,
    dropsPerMl: 20,
    dosePerKgDayMg: 30,
    maxSingleDoseMg: 500,
    maxDailyDoseMg: 1500,
    fixedDose: "1",
    timesPerDay: 2,
    durationDays: null,
    usageNoteAr: null,
  });
  assert.deepEqual(
    [tablet.strength, tablet.strengthMl, tablet.dropsPerMl, tablet.fixedDose],
    ["250 mg", null, null, null],
  );
});
