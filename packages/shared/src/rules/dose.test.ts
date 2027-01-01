import assert from "node:assert/strict";
import { test } from "node:test";
import { amountOfMg, checkDose, matchesAllergy, mgOfAmount, suggestDose, type DoseMedicine } from "./dose.ts";

// Invented numbers for the maths only, not clinical advice.
const syrup: DoseMedicine = {
  form: "SYRUP",
  strengthMg: 120,
  strengthMl: 5,
  dropsPerMl: null,
  dosePerKgDayMg: 60,
  maxSingleDoseMg: 500,
  maxDailyDoseMg: 2000,
};
const weightGrams = 12_300;

test("the per-kg dose is per day, divided by the times per day, rounded to 0.5 ml", () => {
  const s = suggestDose({ medicine: syrup, weightGrams, timesPerDay: 4 });
  // 12.3 kg × 60 = 738 mg a day; ÷ 4 = 184.5 mg; 24 mg/ml → 7.69 ml → 7.5 ml = 180 mg.
  assert.deepEqual(s, {
    status: "SUGGESTED",
    kg: 12.3,
    dayMg: 738,
    exactMg: 184.5,
    amount: 7.5,
    unit: "ML",
    doseMg: 180,
    dailyMg: 720,
    warnings: [],
  });
});

test("DR-76: 12 kg, 40 mg/kg/day, twice a day is 240 mg, 10 ml of a 120 mg in 5 ml syrup", () => {
  const s = suggestDose({
    medicine: { ...syrup, dosePerKgDayMg: 40 },
    weightGrams: 12_000,
    timesPerDay: 2,
  });
  assert.deepEqual(s.status === "SUGGESTED" && [s.doseMg, s.amount, s.unit], [240, 10, "ML"]);
});

test("no weight in this visit asks for it, except for a fixed dose", () => {
  const at = (medicine: DoseMedicine) => suggestDose({ medicine, weightGrams: null, timesPerDay: 3 }).status;
  assert.equal(at(syrup), "NEEDS_WEIGHT");
  assert.equal(at({ ...syrup, form: "OTHER" }), "NO_RULE");
});

test("drops round to a whole drop, tablets to a half, suppositories to a whole one", () => {
  const drops = { ...syrup, form: "DROPS" as const, strengthMg: 100, strengthMl: 1, dropsPerMl: 20 };
  // 5 mg a drop: 61.5 mg → 12.3 → 12 drops.
  assert.equal(amountOfMg(drops, 61.5), 12);
  assert.equal(mgOfAmount(drops, 12), 60);
  const tablet = { ...syrup, form: "TABLET" as const, strengthMg: 250, strengthMl: null };
  assert.equal(amountOfMg(tablet, 190), 1);
  assert.equal(amountOfMg(tablet, 160), 0.5);
  const supp = { ...syrup, form: "SUPPOSITORY" as const, strengthMg: 125, strengthMl: null };
  assert.equal(amountOfMg(supp, 180), 1);
  assert.equal(amountOfMg(supp, 190), 2);
});

test("a dose that rounds to nothing, or a medicine with no rule, is not suggested", () => {
  const supp = { ...syrup, form: "SUPPOSITORY" as const, strengthMg: 500, strengthMl: null };
  const s = suggestDose({ medicine: supp, weightGrams: 3_000, timesPerDay: 4 });
  assert.equal(s.status, "TOO_SMALL");
  const other = { ...syrup, form: "OTHER" as const };
  assert.equal(suggestDose({ medicine: other, weightGrams, timesPerDay: 1 }).status, "NO_RULE");
  const noRule = { ...syrup, dosePerKgDayMg: null };
  assert.equal(suggestDose({ medicine: noRule, weightGrams, timesPerDay: 1 }).status, "NO_RULE");
  const noMl = { ...syrup, strengthMl: null };
  assert.equal(suggestDose({ medicine: noMl, weightGrams, timesPerDay: 1 }).status, "NO_RULE");
});

test("going over a maximum warns on the rounded dose and never blocks", () => {
  const s = suggestDose({ medicine: syrup, weightGrams: 40_000, timesPerDay: 4 });
  assert.equal(s.status, "SUGGESTED");
  assert.deepEqual(s.status === "SUGGESTED" && [s.amount, s.doseMg, s.warnings], [
    25,
    600,
    ["OVER_MAX_SINGLE", "OVER_MAX_DAILY"],
  ]);
  assert.deepEqual(checkDose(100, { maxSingleDoseMg: null, maxDailyDoseMg: null, timesPerDay: 3 }).warnings, []);
  assert.deepEqual(checkDose(500, { maxSingleDoseMg: 500, maxDailyDoseMg: 1000, timesPerDay: 3 }).warnings, [
    "OVER_MAX_DAILY",
  ]);
});

test("an allergy matches the same medicine or its group", () => {
  const allergies = [{ medicineId: 7, groupId: 2 }];
  assert.equal(matchesAllergy({ id: 7, groupId: 9 }, allergies), true);
  assert.equal(matchesAllergy({ id: 8, groupId: 2 }, allergies), true);
  assert.equal(matchesAllergy({ id: 8, groupId: 3 }, allergies), false);
});
