import assert from "node:assert/strict";
import { test } from "node:test";
import type { Growth } from "@pedo/shared";
import { ageInDays, ageTicks, pointsOf, valueTicks, windowFor } from "./growth-models.ts";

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
    [30, 4.3],
    [181, 7.9],
  ]);
  assert.deepEqual(pointsOf(growth, "height"), [[30, 54.5]]);
  assert.equal(pointsOf(growth, "bmi").length, 1);
});

test("the window follows the child's age and the WHO's range", () => {
  assert.deepEqual(windowFor("weight", 200), [0, 730]);
  assert.deepEqual(windowFor("height", 1000), [0, 1826]);
  assert.deepEqual(windowFor("head", 3000), [0, 1826], "head stops at 5 years");
  assert.equal(windowFor("height", 3000)[0], 1826);
  assert.equal(ageInDays("2026-01-01", "2026-01-31"), 30);
});

test("ticks", () => {
  assert.deepEqual(
    ageTicks([0, 730]).map((t) => t.months),
    [0, 3, 6, 9, 12, 15, 18, 21, 24],
  );
  assert.deepEqual(valueTicks(2, 12), [2, 4, 6, 8, 10, 12]);
});
