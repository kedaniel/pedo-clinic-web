import assert from "node:assert/strict";
import { test } from "node:test";
import { canSetFollowUp, feeOf, gramsOf, isWeightStale, kgOf, lineWarnings, mmOf, suggestedKind } from "./models.ts";

test("the follow-up rule decides the fee and whether a follow-up can be set", () => {
  assert.deepEqual(feeOf(null, "2026-01-10", "2026-01-01"), { status: "UNMARKED" });
  assert.equal(canSetFollowUp(feeOf("NEW", "2026-01-10", null)), true);
  const free = feeOf("FOLLOW_UP", "2026-01-15", "2026-01-01");
  assert.deepEqual(free, { status: "FREE_FOLLOW_UP", paidOn: "2026-01-01", freeUntil: "2026-01-15" });
  assert.equal(canSetFollowUp(free), false, "follow-ups never chain");
  assert.equal(feeOf("FOLLOW_UP", "2026-01-16", "2026-01-01").status, "PAID_FOLLOW_UP");
  assert.equal(feeOf("FOLLOW_UP", "2026-01-16", null).status, "PAID_FOLLOW_UP");
});

test("weights move between grams and what the doctor types, Arabic digits too", () => {
  assert.equal(kgOf(9400), "9.4");
  assert.equal(gramsOf("9,4"), 9400);
  assert.equal(gramsOf("٩٫٥"), 9500);
  assert.equal(gramsOf("abc"), null);
  assert.equal(gramsOf("0.2"), null);
});

test("a prescription line warns on an allergy by medicine or group and on each maximum", () => {
  const amox = { id: 1, group: "Penicillins", maxSingleDoseMg: 500, maxDailyDoseMg: 1500 };
  assert.deepEqual(lineWarnings(amox, 250, 3, []), []);
  assert.deepEqual(lineWarnings(amox, null, 3, [{ medicineId: 9, group: "Penicillins" }]), [{ kind: "ALLERGY" }]);
  assert.deepEqual(lineWarnings(amox, 600, 3, []), [
    { kind: "OVER_MAX_SINGLE", max: 500 },
    { kind: "OVER_MAX_DAILY", max: 1500 },
  ]);
  assert.deepEqual(lineWarnings({ ...amox, maxSingleDoseMg: null, maxDailyDoseMg: null }, 9000, 3, []), []);
});

test("centimetres to millimetres, in either digit set, inside the allowed range", () => {
  assert.equal(mmOf("74.2", 30, 220), 742);
  assert.equal(mmOf("٤٥٫٥", 25, 65), 455);
  assert.equal(mmOf("12", 30, 220), null);
  assert.equal(mmOf("", 30, 220), null);
});

test("the visit kind is suggested from the free follow-up window", () => {
  assert.equal(suggestedKind("2026-12-11", "2026-12-01"), "FOLLOW_UP");
  assert.equal(suggestedKind("2026-12-11", "2026-11-01"), "NEW");
  assert.equal(suggestedKind("2026-12-11", null), "NEW");
});

test("an old or missing weight asks for today's weight", () => {
  assert.equal(isWeightStale(null, { grams: 9000, on: "2026-12-01" }, "2026-12-11"), false);
  assert.equal(isWeightStale(null, { grams: 9000, on: "2026-10-01" }, "2026-12-11"), true);
  assert.equal(isWeightStale(null, null, "2026-12-11"), true);
  assert.equal(isWeightStale(9100, null, "2026-12-11"), false);
});
