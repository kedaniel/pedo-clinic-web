import assert from "node:assert/strict";
import { test } from "node:test";
import { freeFollowUpUntil, isFreeFollowUp } from "./follow-up.ts";

test("a follow-up is free up to and including day 14 after a paid visit", () => {
  assert.equal(freeFollowUpUntil("2026-12-01"), "2026-12-15");
  assert.equal(isFreeFollowUp("2026-12-01", "2026-12-15"), true);
  assert.equal(isFreeFollowUp("2026-12-01", "2026-12-16"), false);
  assert.equal(isFreeFollowUp("2026-12-01", "2026-11-30"), false);
});

test("without a paid visit there is no free follow-up", () => {
  assert.equal(isFreeFollowUp(null, "2026-12-01"), false);
});
