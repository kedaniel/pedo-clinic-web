import assert from "node:assert/strict";
import { test } from "node:test";
import { vaccineTimeline, type DoseRuleInput } from "./vaccines.ts";

// A fake three-dose product: 2, 4 and 6 months, at least 6 weeks old, 4 weeks apart, dose 1 not after 1 year.
const rules: DoseRuleInput[] = [
  { doseNumber: 1, recommendedAgeDays: 61, minAgeDays: 42, minGapDays: null, maxAgeDays: 365 },
  { doseNumber: 2, recommendedAgeDays: 122, minAgeDays: 70, minGapDays: 28, maxAgeDays: null },
  { doseNumber: 3, recommendedAgeDays: 183, minAgeDays: 98, minGapDays: 28, maxAgeDays: null },
];
const birthDate = "2026-01-01";
const base = { birthDate, rules, overrides: {}, dueWithinDays: 3 };

test("on schedule: given, due soon and upcoming", () => {
  const t = vaccineTimeline({
    ...base,
    today: "2026-04-30",
    given: [{ doseNumber: 1, givenOn: "2026-03-03", status: "VERIFIED" }],
  });
  assert.deepEqual(t, [
    { doseNumber: 1, status: "GIVEN", on: "2026-03-03", verified: true },
    { doseNumber: 2, status: "DUE", on: "2026-05-03", overridden: false },
    { doseNumber: 3, status: "UPCOMING", on: "2026-07-03", overridden: false },
  ]);
});

test("a late dose pushes the next one so the minimum gap holds", () => {
  const t = vaccineTimeline({
    ...base,
    today: "2026-06-01",
    given: [{ doseNumber: 1, givenOn: "2026-05-20", status: "REPORTED" }],
  });
  assert.deepEqual(t[0], { doseNumber: 1, status: "GIVEN", on: "2026-05-20", verified: false });
  assert.deepEqual(t[1], { doseNumber: 2, status: "UPCOMING", on: "2026-06-17", overridden: false });
  assert.deepEqual(t[2], { doseNumber: 3, status: "UPCOMING", on: "2026-07-15", overridden: false });
});

test("a missed dose is overdue and the next counts its gap from today", () => {
  const t = vaccineTimeline({ ...base, today: "2026-05-10", given: [] });
  assert.deepEqual(t[0], { doseNumber: 1, status: "OVERDUE", on: "2026-03-03", overridden: false });
  assert.deepEqual(t[1], { doseNumber: 2, status: "UPCOMING", on: "2026-06-07", overridden: false });
});

test("a dose past its maximum age is skipped", () => {
  const t = vaccineTimeline({ ...base, today: "2027-01-05", given: [] });
  assert.deepEqual(t[0], { doseNumber: 1, status: "SKIPPED", reason: "PAST_MAX_AGE" });
});

test("the doctor's override replaces one date and later doses follow it", () => {
  const t = vaccineTimeline({ ...base, today: "2026-02-01", given: [], overrides: { 1: "2026-03-20" } });
  assert.deepEqual(t[0], { doseNumber: 1, status: "UPCOMING", on: "2026-03-20", overridden: true });
  assert.deepEqual(t[1], { doseNumber: 2, status: "UPCOMING", on: "2026-05-03", overridden: false });
});
