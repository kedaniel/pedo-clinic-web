import assert from "node:assert/strict";
import { test } from "node:test";
import { ageOn } from "./age.ts";
import { addDays, dayInZone, daysBetween } from "./days.ts";

test("day arithmetic crosses months, leap days and years", () => {
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
  assert.equal(addDays("2025-12-31", 1), "2026-01-01");
  assert.equal(daysBetween("2025-01-01", "2026-01-01"), 365);
  assert.throws(() => addDays("2025-02-30", 1), RangeError);
});

test("the clinic's today follows Cairo, not UTC", () => {
  assert.equal(dayInZone(new Date("2026-12-07T22:30:00Z"), "Africa/Cairo"), "2026-12-08");
  assert.equal(dayInZone(new Date("2026-12-07T21:30:00Z"), "Africa/Cairo"), "2026-12-07");
});

test("age in completed years, months and days", () => {
  assert.deepEqual(ageOn("2025-01-15", "2025-01-15"), { years: 0, months: 0, days: 0, totalDays: 0 });
  assert.deepEqual(ageOn("2025-01-15", "2025-03-14"), { years: 0, months: 1, days: 27, totalDays: 58 });
  assert.deepEqual(ageOn("2025-01-15", "2026-03-20"), { years: 1, months: 2, days: 5, totalDays: 429 });
});

test("a child born on the 31st turns one month on the last day of a short month", () => {
  assert.deepEqual(ageOn("2025-01-31", "2025-02-28"), { years: 0, months: 1, days: 0, totalDays: 28 });
  assert.deepEqual(ageOn("2025-01-31", "2025-02-27"), { years: 0, months: 0, days: 27, totalDays: 27 });
});

test("a date before birth is refused", () => {
  assert.throws(() => ageOn("2025-01-15", "2025-01-14"), RangeError);
});
