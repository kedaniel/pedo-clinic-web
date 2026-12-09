import assert from "node:assert/strict";
import { test } from "node:test";
import { freeFollowUpUntil, isFreeFollowUp, lastPaidVisitDay } from "./follow-up.ts";

test("a follow-up is free up to and including day 14 after a paid visit", () => {
  assert.equal(freeFollowUpUntil("2026-12-01"), "2026-12-15");
  assert.equal(isFreeFollowUp("2026-12-01", "2026-12-15"), true);
  assert.equal(isFreeFollowUp("2026-12-01", "2026-12-16"), false);
  assert.equal(isFreeFollowUp("2026-12-01", "2026-11-30"), false);
});

test("without a paid visit there is no free follow-up", () => {
  assert.equal(isFreeFollowUp(null, "2026-12-01"), false);
});

test("only paid visits open a free window, so follow-ups never chain", () => {
  assert.equal(lastPaidVisitDay([]), null);
  assert.equal(
    lastPaidVisitDay([
      { day: "2026-01-01", kind: "NEW" },
      { day: "2026-01-10", kind: "FOLLOW_UP" },
    ]),
    "2026-01-01",
    "a free follow-up is not a paid visit",
  );
  assert.equal(
    lastPaidVisitDay([
      { day: "2026-01-01", kind: "NEW" },
      { day: "2026-01-20", kind: "FOLLOW_UP" },
    ]),
    "2026-01-20",
    "a follow-up after the window costs a full fee",
  );
  assert.equal(lastPaidVisitDay([{ day: "2026-01-05", kind: null }]), null, "unmarked visits do not count");
  assert.equal(lastPaidVisitDay([{ day: "2026-01-05", kind: "FOLLOW_UP" }]), "2026-01-05", "no paid visit before");
});
