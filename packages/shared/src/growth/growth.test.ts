import assert from "node:assert/strict";
import { test } from "node:test";
import { bmiOf, curveOf, lastDayOf, lmsAt, percentileOf, valueAtZ, zScoreOf } from "./growth.ts";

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

test("the 5-19 reference continues after 5 years; head and weight stop where WHO stops", () => {
  assert.ok(lmsAt("height", "FEMALE", 10 * 365));
  assert.equal(lmsAt("head", "MALE", 6 * 365), null);
  assert.equal(lmsAt("weight", "MALE", 11 * 365), null);
  assert.ok(lastDayOf("bmi") > 18 * 365);
  assert.equal(curveOf("head", "MALE", 0, 0, 3 * 365, 10).length, 11);
});

test("BMI from grams and millimetres", () => {
  near(bmiOf(20_000, 1_100), 16.53, 0.01);
});
