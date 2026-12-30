import assert from "node:assert/strict";
import { test } from "node:test";
import type { Medicine, VisitDocuments } from "@pedo/shared";
import {
  blankLine,
  doseLineOf,
  isUntouched,
  itemRequestOf,
  lineFor,
  missingOf,
  moveLine,
  numberOf,
  needsConfirm,
  suggestionOf,
  withAmount,
  withTimes,
} from "./rx-models.ts";

// Invented numbers, not clinical advice.
const syrup: Medicine = {
  id: 1,
  genericName: "Paracetamol",
  tradeName: "Demo-Para",
  nameAr: null,
  strength: "120 mg / 5 ml",
  group: "Analgesics",
  form: "SYRUP",
  strengthMg: 120,
  strengthMl: 5,
  dropsPerMl: null,
  dosePerKgDayMg: 60,
  maxSingleDoseMg: 500,
  maxDailyDoseMg: 2000,
  fixedDose: null,
  timesPerDay: 4,
  durationDays: 3,
  usageNoteAr: "بعد الأكل",
  active: true,
  ready: true,
};
const ors: Medicine = { ...syrup, id: 2, form: "OTHER", strengthMg: null, strengthMl: null, fixedDose: "1 sachet" };
const ctx: VisitDocuments = {
  defaultLanguage: "AR",
  medicineAllergies: [],
  weight: { grams: 12_300, on: "2026-12-01" },
  today: "2026-12-07",
  documents: [],
};

test("picking a medicine fills times, duration and the usage note from its defaults", () => {
  const line = lineFor(syrup, ctx);
  assert.deepEqual(
    [line.timesPerDay, line.durationKind, line.durationDays, line.amount, line.instructions],
    [4, "DAYS", "3", "7.5", "بعد الأكل"],
  );
});

test("the suggestion follows the times per day; the request carries the amount, never the mg", () => {
  const line = lineFor(syrup, ctx);
  const s = suggestionOf(line, ctx);
  assert.equal(s?.status === "SUGGESTED" && s.amount, 7.5);
  assert.equal(itemRequestOf(line, ctx), null, "not confirmed yet");
  const filled = withAmount(line, "٧٫٥");
  assert.deepEqual(itemRequestOf(filled, ctx), {
    medicineId: 1,
    doseAmount: 7.5,
    suggestedDoseMg: 180,
    dosesPerDay: 4,
    durationKind: "DAYS",
    durationDays: 3,
    instructions: "بعد الأكل",
    acknowledgeMaxDose: false,
    acknowledgeAllergy: false,
  });
  assert.equal(itemRequestOf({ ...filled, amount: "30" }, ctx), null, "over the maximum: acknowledge first");
  assert.ok(itemRequestOf({ ...filled, amount: "30", ackMax: true }, ctx));
});

test("durations and fixed doses", () => {
  const line = withAmount(lineFor(syrup, ctx), "5");
  assert.equal(doseLineOf({ ...line, durationDays: "" }), null);
  assert.equal(doseLineOf({ ...line, durationDays: "2.5" }), null);
  assert.equal(doseLineOf({ ...line, durationKind: "WHEN_NEEDED", durationDays: "" })?.durationDays, null);
  const fixed = doseLineOf({ ...lineFor(ors, ctx), durationKind: "UNTIL_FINISHED" });
  assert.deepEqual([fixed?.amount, fixed?.unit, fixed?.fixedDose], [null, null, "1 sachet"]);
});

test("lines move up and down, and typed numbers read Arabic digits", () => {
  const [a, b, c] = [blankLine(), blankLine(), blankLine()];
  assert.deepEqual(
    moveLine([a, b, c], 2, -1).map((l) => l.key),
    [a.key, c.key, b.key],
  );
  assert.deepEqual(moveLine([a, b], 0, -1), [a, b]);
  assert.equal(numberOf("١٢,٥"), 12.5);
  assert.equal(numberOf(""), null);
  assert.equal(numberOf("abc"), null);
});

test("a line that cannot be saved names every missing item (DR-88)", () => {
  assert.deepEqual(missingOf(blankLine(), ctx), ["MEDICINE"]);
  assert.deepEqual(missingOf({ ...lineFor(syrup, ctx), durationDays: "" }, ctx), ["CONFIRM", "DAYS"]);
  assert.deepEqual(missingOf(withAmount(lineFor(syrup, ctx), "2000"), ctx), ["AMOUNT", "ACK_MAX"]);
  assert.deepEqual(missingOf(withAmount(lineFor(syrup, ctx), "30"), ctx), ["ACK_MAX"]);
  assert.deepEqual(missingOf(withAmount(lineFor(syrup, ctx), "5"), ctx), []);
  assert.deepEqual(missingOf(lineFor(ors, ctx), ctx), [], "a fixed dose has no amount");
  assert.deepEqual(missingOf(lineFor({ ...syrup, form: null }, ctx), ctx), ["MEDICINE_DETAILS"]);
  assert.deepEqual(missingOf({ ...lineFor({ ...syrup, strengthMg: null }, ctx), amount: "5" }, ctx), [
    "MEDICINE_DETAILS",
  ]);
  const allergic = { ...ctx, medicineAllergies: [{ medicineId: 9, group: "Analgesics" }] };
  assert.deepEqual(missingOf(withAmount(lineFor(syrup, ctx), "5"), allergic), ["ACK_ALLERGY"]);
});

test("only a line nobody touched is left out of a prescription", () => {
  assert.equal(isUntouched(blankLine()), true);
  assert.equal(isUntouched({ ...blankLine(), instructions: "بعد الأكل" }), false, "an old line whose medicine is gone");
  assert.equal(isUntouched(lineFor(syrup, ctx)), false);
});

test("the calculated dose waits for the doctor to confirm or change it (DR-77)", () => {
  const picked = lineFor(syrup, ctx);
  assert.equal(needsConfirm(picked), true);
  assert.deepEqual(missingOf(picked, ctx), ["CONFIRM"]);
  assert.ok(itemRequestOf({ ...picked, confirmed: true }, ctx));
  assert.deepEqual(missingOf(withAmount(picked, "6"), ctx), [], "typing his own amount confirms it");
  assert.deepEqual(missingOf(withAmount(picked, ""), ctx), ["AMOUNT"]);

  const thrice = withTimes({ ...picked, confirmed: true }, 3, ctx);
  assert.deepEqual([thrice.amount, needsConfirm(thrice)], ["10.5", true], "other times, a new amount to confirm");
  const own = withTimes(withAmount(picked, "6"), 3, ctx);
  assert.deepEqual([own.amount, needsConfirm(own)], ["6", false], "his own amount stays");

  const oldWeight = { ...ctx, weight: { grams: 12_300, on: "2026-10-01" } };
  assert.equal(lineFor(syrup, oldWeight).amount, "", "never calculated from an old weight");
  assert.equal(needsConfirm(lineFor(ors, ctx)), false, "a fixed dose has nothing to confirm");
});
