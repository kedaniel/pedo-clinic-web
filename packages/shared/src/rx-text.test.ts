import assert from "node:assert/strict";
import { test } from "node:test";
import { doseLineParts, doseLineText, type DoseLine } from "./rx-text.ts";

const base: DoseLine = {
  amount: 5,
  unit: "ML",
  fixedDose: null,
  timesPerDay: 3,
  durationKind: "DAYS",
  durationDays: 5,
};

test("the dose line reads naturally in Arabic and English", () => {
  assert.equal(doseLineText("ar", base), "5 مل 3 مرات يوميًا لمدة 5 أيام");
  assert.equal(doseLineText("en", base), "5 ml 3 times a day for 5 days");
  const half = { ...base, amount: 1.5, unit: "TABLET" as const, timesPerDay: 2, durationDays: 14 };
  assert.equal(doseLineText("ar", half), "1½ قرص مرتين يوميًا لمدة 14 يومًا");
  assert.equal(doseLineText("en", { ...half, amount: 0.5 }), "½ tablet twice a day for 14 days");
  const drops = { ...base, amount: 2, unit: "DROP" as const, timesPerDay: 1, durationDays: 1 };
  assert.equal(doseLineText("ar", drops), "نقطتين مرة واحدة يوميًا لمدة يوم واحد");
  assert.equal(doseLineText("en", drops), "2 drops once a day for 1 day");
});

test("when needed, until finished, and a fixed dose", () => {
  const prn = {
    ...base,
    unit: "SUPPOSITORY" as const,
    amount: 1,
    timesPerDay: 4,
    durationKind: "WHEN_NEEDED" as const,
  };
  assert.equal(doseLineText("ar", prn), "1 لبوسة عند اللزوم، بحد أقصى 4 مرات يوميًا");
  assert.equal(doseLineText("en", prn), "1 suppository when needed, up to 4 times a day");
  const fixed = { ...base, amount: null, unit: null, fixedDose: "1 sachet", durationKind: "UNTIL_FINISHED" as const };
  assert.equal(doseLineText("ar", fixed), "\u20681 sachet\u2069، 3 مرات يوميًا حتى نهاية العبوة");
  assert.equal(doseLineText("en", fixed), "\u20681 sachet\u2069 3 times a day until the pack is finished");
});

test("the duration comes apart so the print can underline it", () => {
  assert.deepEqual(doseLineParts("en", base), { dose: "5 ml 3 times a day", duration: "for 5 days" });
  assert.equal(doseLineParts("ar", { ...base, durationKind: "WHEN_NEEDED", durationDays: null }).duration, null);
});
