import assert from "node:assert/strict";
import { test } from "node:test";
import type { Growth, GrowthIndicator } from "@pedo/shared";
import { ageInDays, bottomTicks, pointsOf, sheetsFor, valueTicks } from "./growth-models.ts";

const growth: Growth = {
  sex: "MALE",
  birthDate: "2026-01-01",
  measurements: [
    { on: "2026-01-31", weightGrams: 4300, heightMm: 545, headMm: 372 },
    { on: "2026-07-01", weightGrams: 7900, heightMm: null, headMm: 432 },
  ],
};

test("points per indicator skip visits that did not measure it; BMI needs both", () => {
  assert.deepEqual(pointsOf(growth, "weight"), [
    { on: "2026-01-31", at: 30, value: 4.3 },
    { on: "2026-07-01", at: 181, value: 7.9 },
  ]);
  assert.deepEqual(pointsOf(growth, "height"), [{ on: "2026-01-31", at: 30, value: 54.5 }]);
  assert.equal(pointsOf(growth, "bmi").length, 1);
});

test("weight for length is placed by length and needs both values, up to 24 months (DR-92)", () => {
  assert.deepEqual(pointsOf(growth, "weightForLength"), [{ on: "2026-01-31", at: 54.5, value: 4.3 }]);
  const older = { ...growth, birthDate: "2023-01-01" };
  assert.deepEqual(pointsOf(older, "weightForLength"), []);
});

test("the sheets follow the child's age, and the earlier one stays in reach", () => {
  const ids = (i: GrowthIndicator, age: number) => sheetsFor(i, age).map((s) => s.id);
  assert.deepEqual(ids("weight", 730), ["infant"]);
  assert.deepEqual(ids("height", 731), ["child", "infant"]);
  assert.deepEqual(ids("weight", 12 * 365), ["child", "infant"]);
  assert.deepEqual(ids("head", 3000), ["underFive"], "head stops at 5 years");
  assert.deepEqual(ids("bmi", 1000), ["underFive"]);
  assert.deepEqual(ids("bmi", 3000), ["school", "underFive"]);
  assert.equal(ageInDays("2026-01-01", "2026-01-31"), 30);
});

test("ticks", () => {
  const ticks = (i: GrowthIndicator, age: number) => bottomTicks(sheetsFor(i, age)[0]!).map((t) => `${t.n} ${t.unit}`);
  assert.deepEqual(ticks("weight", 100).slice(0, 3), ["0 months", "3 months", "6 months"]);
  assert.equal(ticks("weight", 100).at(-1), "24 months");
  assert.deepEqual([ticks("weight", 1000)[0], ticks("weight", 1000).at(-1)], ["2 years", "20 years"]);
  assert.deepEqual([ticks("weightForLength", 100)[0], ticks("weightForLength", 100).at(-1)], ["50 cm", "110 cm"]);
  assert.deepEqual(valueTicks(2, 12), [2, 4, 6, 8, 10, 12]);
});
