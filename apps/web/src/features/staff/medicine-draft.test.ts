import assert from "node:assert/strict";
import { test } from "node:test";
import { draftOf, fieldsFor, inputOf } from "./medicine-draft.ts";

const syrup = {
  ...draftOf(null),
  genericName: "Paracetamol",
  tradeName: "Demo-Para",
  group: "Analgesics",
  strengthMg: "120",
  strengthMl: "5",
  dosePerKgDayMg: "60",
  maxSingleDoseMg: "500",
  maxDailyDoseMg: "2000",
};

test("each form shows its own fields", () => {
  assert.ok(fieldsFor("SYRUP").includes("strengthMl"));
  assert.ok(!fieldsFor("TABLET").includes("strengthMl"));
  assert.ok(fieldsFor("DROPS").includes("dropsPerMl"));
  assert.ok(fieldsFor("OTHER").includes("fixedDose"));
  assert.ok(!fieldsFor("OTHER").includes("dosePerKgDayMg"));
});

test("a complete syrup becomes a request; each gap names its reason", () => {
  const ok = inputOf(syrup);
  assert.ok("input" in ok && ok.input.strength === "120 mg / 5 ml" && ok.input.timesPerDay === 3);
  assert.deepEqual(inputOf({ ...syrup, strengthMl: "" }), { issue: "MISSING_STRENGTH" });
  assert.deepEqual(inputOf({ ...syrup, maxDailyDoseMg: "" }), { issue: "MISSING_DOSE_RULE" });
  assert.deepEqual(inputOf({ ...syrup, timesPerDay: "" }), { issue: "MISSING_DOSE_RULE" });
  assert.deepEqual(inputOf({ ...syrup, dosePerKgDayMg: "x" }), { issue: "BAD_NUMBER" });
  assert.deepEqual(inputOf({ ...syrup, tradeName: " " }), { issue: "MISSING_NAME" });
  assert.deepEqual(inputOf({ ...syrup, form: "OTHER" }), { issue: "MISSING_DOSE_RULE" });
  assert.ok("input" in inputOf({ ...syrup, form: "OTHER", strength: "1 sachet", fixedDose: "1 sachet" }));
});
