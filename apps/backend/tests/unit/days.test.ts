import assert from "node:assert/strict";
import { test } from "node:test";
import { clinicDayRange } from "../../src/lib/days.ts";

test("a clinic day covers Cairo midnight to midnight, summer and winter", () => {
  // Africa/Cairo is UTC+2 in winter and UTC+3 in summer (daylight saving since 2023).
  assert.deepEqual(clinicDayRange("2026-12-08"), {
    from: new Date("2026-12-07T22:00:00Z"),
    to: new Date("2026-12-08T22:00:00Z"),
  });
  assert.equal(clinicDayRange("2026-07-01").from.toISOString(), "2026-06-30T21:00:00.000Z");
});
