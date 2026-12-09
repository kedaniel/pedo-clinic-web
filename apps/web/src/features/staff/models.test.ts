import assert from "node:assert/strict";
import { test } from "node:test";
import { canSetFollowUp, feeOf, gramsOf, kgOf } from "./models.ts";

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
