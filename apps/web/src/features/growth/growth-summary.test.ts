import assert from "node:assert/strict";
import { test } from "node:test";
import type { Growth } from "@pedo/shared";
import { growthSummary, latestOf, rulerMarks, rulerRange, spreadLabels } from "./growth-summary.ts";

const boy = (measurements: Growth["measurements"]): Growth => ({ sex: "MALE", birthDate: "2026-01-01", measurements });

test("the ruler shows the last three heights with their days, the newest as now when recent", () => {
  const marks = rulerMarks(
    boy([
      { on: "2026-01-31", weightGrams: 4300, heightMm: 545, headMm: null },
      { on: "2026-04-02", weightGrams: 6400, heightMm: 612, headMm: null },
      { on: "2026-07-02", weightGrams: 7900, heightMm: 672, headMm: null },
      { on: "2026-08-15", weightGrams: 8200, heightMm: null, headMm: null },
      { on: "2026-10-01", weightGrams: 8900, heightMm: 712, headMm: null },
    ]),
    "2026-10-31",
  );
  assert.deepEqual(marks, [
    { on: "2026-04-02", cm: 61.2, now: false },
    { on: "2026-07-02", cm: 67.2, now: false },
    { on: "2026-10-01", cm: 71.2, now: true },
  ]);
  const old = rulerMarks(boy([{ on: "2026-10-01", weightGrams: 8900, heightMm: 712, headMm: null }]), "2026-11-01");
  assert.equal(old[0]?.now, false);
  assert.deepEqual(rulerRange(marks), [50, 90]);
  assert.deepEqual(rulerRange([]), [40, 80]);
});

test("latest value skips visits that did not measure it", () => {
  const g = boy([
    { on: "2026-04-02", weightGrams: 6400, heightMm: 612, headMm: 410 },
    { on: "2026-07-02", weightGrams: 7900, heightMm: null, headMm: null },
  ]);
  assert.deepEqual(latestOf(g, "weight"), { value: 7.9, on: "2026-07-02" });
  assert.deepEqual(latestOf(g, "head"), { value: 41, on: "2026-04-02" });
  assert.equal(latestOf(boy([]), "height"), null);
});

test("summary is typical inside the band, ask outside it, none without measurements", () => {
  assert.equal(growthSummary(boy([])), "none");
  assert.equal(growthSummary(boy([{ on: "2026-10-01", weightGrams: 8900, heightMm: 712, headMm: null }])), "typical");
  assert.equal(growthSummary(boy([{ on: "2026-10-01", weightGrams: 6000, heightMm: 712, headMm: null }])), "ask");
});

test("ruler labels move apart only when they would overlap", () => {
  assert.deepEqual(spreadLabels([200, 180, 100], 32), [212, 180, 100]);
  assert.deepEqual(spreadLabels([300, 200], 32), [300, 200]);
});
