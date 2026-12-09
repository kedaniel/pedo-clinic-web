import assert from "node:assert/strict";
import { test } from "node:test";
import { daysOrNull, ruleRowsOf, rulesOf } from "./vaccine-models.ts";

test("days are whole numbers, Arabic digits included", () => {
  assert.equal(daysOrNull(" 61 "), 61);
  assert.equal(daysOrNull("٦١"), 61);
  assert.equal(daysOrNull("6.5"), null);
  assert.equal(daysOrNull(""), null);
});

test("rules are numbered in order and the minimum age defaults to the recommended one", () => {
  assert.deepEqual(rulesOf([{ recommended: "61", min: "", gap: "", max: "" }]), [
    { doseNumber: 1, recommendedAgeDays: 61, minAgeDays: 61, minGapDays: null, maxAgeDays: null },
  ]);
  const two = rulesOf([
    { recommended: "61", min: "42", gap: "", max: "730" },
    { recommended: "122", min: "70", gap: "28", max: "" },
  ]);
  assert.deepEqual(
    two?.map((r) => [r.doseNumber, r.minGapDays, r.maxAgeDays]),
    [
      [1, null, 730],
      [2, 28, null],
    ],
  );
});

test("an incomplete or out-of-order row blocks saving", () => {
  assert.equal(rulesOf([{ recommended: "", min: "", gap: "", max: "" }]), null);
  assert.equal(rulesOf([{ recommended: "61", min: "70", gap: "", max: "" }]), null, "minimum above recommended");
  assert.equal(rulesOf([{ recommended: "61", min: "", gap: "", max: "30" }]), null, "maximum below recommended");
  assert.equal(rulesOf([{ recommended: "61", min: "", gap: "x", max: "" }]), null);
});

test("saved rules come back as text rows, with one empty row for a new product", () => {
  assert.deepEqual(ruleRowsOf([]), [{ recommended: "", min: "", gap: "", max: "" }]);
  assert.deepEqual(
    ruleRowsOf([{ doseNumber: 1, recommendedAgeDays: 61, minAgeDays: 42, minGapDays: null, maxAgeDays: null }]),
    [{ recommended: "61", min: "42", gap: "", max: "" }],
  );
});
