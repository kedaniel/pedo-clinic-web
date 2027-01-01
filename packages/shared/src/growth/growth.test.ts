import assert from "node:assert/strict";
import { test } from "node:test";
import { bmiOf, curveOf, growthValueAt, lastOf, linesFor, lmsAt, percentileOf, valueAtZ, zScoreOf } from "./growth.ts";
import type { GrowthIndicator } from "./growth.ts";

const near = (a: number, b: number, eps: number, msg?: string) =>
  assert.ok(Math.abs(a - b) < eps, `${a} vs ${b} ${msg}`);

test("the median newborn is the WHO's median (boys 3.3464 kg, girls 3.2322 kg at birth)", () => {
  near(zScoreOf("weight", "MALE", 0, 3.3464) ?? 9, 0, 1e-9);
  near(lmsAt("weight", "FEMALE", 0)?.[1] ?? 0, 3.2322, 1e-4);
});

test("WHO's published 97th percentile weight for a boy at 12 months is about 11.8 kg (+2 SD is 12.0 kg)", () => {
  const lms = lmsAt("weight", "MALE", 365);
  assert.ok(lms);
  near(valueAtZ(lms, 1.881), 11.8, 0.05);
  near(valueAtZ(lms, 2), 12.0, 0.05);
  near(percentileOf(zScoreOf("weight", "MALE", 365, valueAtZ(lms, 1.881)) ?? 0), 97, 0.05);
});

test("percentiles of the normal curve", () => {
  near(percentileOf(0), 50, 1e-9);
  near(percentileOf(1.881), 97, 0.01);
  near(percentileOf(-1.036), 15, 0.02);
});

test("the restricted method keeps extreme weights finite and ordered", () => {
  const heavy = zScoreOf("weight", "MALE", 365, 20) ?? 0;
  const heavier = zScoreOf("weight", "MALE", 365, 22) ?? 0;
  assert.ok(heavy > 3 && heavier > heavy);
});

test("weight and height go on to 20 years (DR-91); head stops at 5 years and BMI at 19", () => {
  assert.ok(lmsAt("height", "FEMALE", 10 * 365));
  assert.ok(lmsAt("weight", "MALE", 12 * 365), "the weight of a 12-year-old shows");
  assert.equal(lastOf("weight"), 20 * 365.25);
  assert.equal(lmsAt("weight", "MALE", 21 * 365), null);
  assert.equal(lmsAt("head", "MALE", 6 * 365), null);
  assert.ok(lastOf("bmi") > 18 * 365);
  assert.equal(curveOf("head", "MALE", 0, 0, 3 * 365, 10).length, 11);
});

test("BMI from grams and millimetres", () => {
  near(bmiOf(20_000, 1_100), 16.53, 0.01);
});

const numbers = (...args: Parameters<typeof linesFor>) => linesFor(...args).map((l) => l.p);

test("each sheet has its own lines (DR-91); BMI and head after 24 months keep the WHO's", () => {
  const infant = [2, 5, 10, 25, 50, 75, 90, 95, 98];
  const who = [3, 15, 50, 85, 97];
  for (const i of ["weight", "height", "head", "weightForLength"] as const) assert.deepEqual(numbers(i, 110), infant);
  for (const i of ["weight", "height"] as const) assert.deepEqual(numbers(i, 731), [5, 10, 25, 50, 75, 90, 95]);
  assert.deepEqual(numbers("head", 731), who);
  assert.deepEqual(numbers("bmi", 200), who);
});

// Lowest, middle and highest line at birth, 12 and 24 months, then 5, 10 and 20 years, as finely as the printed sheets
// can be read. They were checked by drawing these curves over all six sheets Karen sent: every line falls on its own
// (2027-01-01).
const SHEETS: [GrowthIndicator, "MALE" | "FEMALE", number, [number, number, number], number][] = [
  ["height", "MALE", 0, [46, 50, 53.5], 0.5],
  ["height", "MALE", 365, [71, 75.5, 80.5], 0.5],
  ["height", "MALE", 730, [81.5, 88, 94], 0.5],
  ["height", "FEMALE", 730, [80, 86.5, 93], 0.5],
  ["weight", "MALE", 0, [2.5, 3.3, 4.4], 0.1],
  ["weight", "MALE", 365, [7.7, 9.6, 12], 0.1],
  ["weight", "MALE", 730, [9.7, 12.1, 15.3], 0.1],
  ["weight", "FEMALE", 730, [9, 11.5, 14.8], 0.1],
  ["head", "MALE", 730, [45.5, 48.2, 51], 0.2],
  ["head", "FEMALE", 730, [44.4, 47.2, 50], 0.2],
  ["height", "MALE", 731, [80.5, 86.5, 92], 0.5],
  ["height", "MALE", 1826, [101, 109, 116.5], 0.5],
  ["height", "MALE", 3652, [128, 138.5, 149.5], 0.5],
  ["height", "MALE", 7305, [165, 177, 188.5], 0.5],
  ["height", "FEMALE", 7305, [152.5, 163.5, 174], 0.5],
  ["weight", "MALE", 731, [10.5, 12.5, 15], 0.5],
  ["weight", "MALE", 1826, [15, 18.5, 23.5], 0.5],
  ["weight", "MALE", 3652, [25, 32, 46], 0.5],
  ["weight", "MALE", 7305, [55.5, 70.5, 95.5], 0.5],
  ["weight", "FEMALE", 7305, [46, 58, 83], 0.5],
];

test("values match the printed sheets at the ages DR-91 names", () => {
  for (const [indicator, sex, day, printed, eps] of SHEETS) {
    const lines = linesFor(indicator, day);
    [lines[0], lines.find((l) => l.p === 50), lines.at(-1)].forEach((line, i) => {
      const value = growthValueAt(indicator, sex, day, line?.z ?? 9) ?? 0;
      near(value, printed[i] ?? 0, eps, `${indicator} ${sex} day ${day} line ${line?.p}`);
    });
  }
});

test("weight for length reads the weight at a length, not at an age (DR-92)", () => {
  near(lmsAt("weightForLength", "MALE", 45)?.[1] ?? 0, 2.441, 1e-4);
  assert.equal(lmsAt("weightForLength", "MALE", 111), null);
});
