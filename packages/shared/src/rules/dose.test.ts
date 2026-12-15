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
const today = "2026-12-07";
const recent = { grams: 12_300, on: "2026-11-20" };

test("the per-kg dose is per day, divided by the times per day, rounded to 0.5 ml", () => {
  const s = suggestDose({ medicine: syrup, weight: recent, today, timesPerDay: 4 });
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

test("no weight, or one older than 30 days, asks for today's weight", () => {
  const at = (weight: { grams: number; on: string } | null) =>
    suggestDose({ medicine: syrup, weight, today, timesPerDay: 3 }).status;
  assert.equal(at(null), "NEEDS_TODAY_WEIGHT");
  assert.equal(at({ grams: 12_300, on: "2026-11-06" }), "NEEDS_TODAY_WEIGHT");
  assert.equal(at({ grams: 12_300, on: "2026-11-07" }), "SUGGESTED");
  assert.equal(at({ grams: 12_300, on: "2026-12-08" }), "NEEDS_TODAY_WEIGHT");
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
  const s = suggestDose({ medicine: supp, weight: { grams: 3_000, on: today }, today, timesPerDay: 4 });
  assert.equal(s.status, "TOO_SMALL");
  const other = { ...syrup, form: "OTHER" as const };
  assert.equal(suggestDose({ medicine: other, weight: recent, today, timesPerDay: 1 }).status, "NO_RULE");
  const noRule = { ...syrup, dosePerKgDayMg: null };
  assert.equal(suggestDose({ medicine: noRule, weight: recent, today, timesPerDay: 1 }).status, "NO_RULE");
  const noMl = { ...syrup, strengthMl: null };
  assert.equal(suggestDose({ medicine: noMl, weight: recent, today, timesPerDay: 1 }).status, "NO_RULE");
});

test("going over a maximum warns on the rounded dose and never blocks", () => {
  const s = suggestDose({ medicine: syrup, weight: { grams: 40_000, on: today }, today, timesPerDay: 4 });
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
