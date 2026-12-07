import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDose, matchesAllergy, suggestDose } from "./dose.ts";

const paracetamolLike = { dosePerKgMg: 15, maxSingleDoseMg: 500, maxDailyDoseMg: 2000, dosesPerDay: 4 };
const today = "2026-12-07";

test("a dose is suggested from a recent weight", () => {
  const s = suggestDose({ ...paracetamolLike, weight: { grams: 12_300, on: "2026-11-20" }, today });
  assert.deepEqual(s, { status: "SUGGESTED", doseMg: 184.5, dailyMg: 738, warnings: [] });
});

test("no weight, or one older than 30 days, asks for today's weight", () => {
  assert.equal(suggestDose({ ...paracetamolLike, weight: null, today }).status, "NEEDS_TODAY_WEIGHT");
  const old = { grams: 12_300, on: "2026-11-06" };
  assert.equal(suggestDose({ ...paracetamolLike, weight: old, today }).status, "NEEDS_TODAY_WEIGHT");
  const edge = { grams: 12_300, on: "2026-11-07" };
  assert.equal(suggestDose({ ...paracetamolLike, weight: edge, today }).status, "SUGGESTED");
});

test("going over a maximum warns and never blocks", () => {
  const s = suggestDose({ ...paracetamolLike, weight: { grams: 40_000, on: today }, today });
  assert.deepEqual(s, {
    status: "SUGGESTED",
    doseMg: 600,
    dailyMg: 2400,
    warnings: ["OVER_MAX_SINGLE", "OVER_MAX_DAILY"],
  });
  assert.deepEqual(checkDose(100, { maxSingleDoseMg: null, maxDailyDoseMg: null, dosesPerDay: 3 }).warnings, []);
});

test("an allergy matches the same medicine or its group", () => {
  const allergies = [{ medicineId: 7, groupId: 2 }];
  assert.equal(matchesAllergy({ id: 7, groupId: 9 }, allergies), true);
  assert.equal(matchesAllergy({ id: 8, groupId: 2 }, allergies), true);
  assert.equal(matchesAllergy({ id: 8, groupId: 3 }, allergies), false);
});
