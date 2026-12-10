// Pure helpers for the guardian's growth screen (ui.md 4): the height ruler's marks and range, the latest
// value per measurement, and the one-line summary. The summary never shows a percentile (growth.md).
import { PERCENTILE_LINES, zScoreOf, type Growth, type GrowthIndicator } from "@pedo/shared";
import { ageInDays, pointsOf } from "./growth-models.ts";

/** One pill on the ruler: the age at the visit (nearest month under 2 years, else years), the height in cm. */
export type RulerMark = { months: number; cm: number; now: boolean };

/** The last three length or height measurements, oldest first; the newest is "now". */
export function rulerMarks(growth: Growth): RulerMark[] {
  const points = pointsOf(growth, "height").slice(-3);
  return points.map(([age, cm], i) => ({
    months: Math.round(age / 30.4375),
    cm: Math.round(cm * 10) / 10,
    now: i === points.length - 1,
  }));
}

/** The ruler's span in whole tens of cm around the marks, at least 40 cm tall. */
export function rulerRange(marks: RulerMark[]): [number, number] {
  if (marks.length === 0) return [40, 80];
  const cms = marks.map((m) => m.cm);
  const low = Math.floor((Math.min(...cms) - 5) / 10) * 10;
  const high = Math.max(Math.ceil((Math.max(...cms) + 5) / 10) * 10, low + 40);
  return [low, high];
}

/** The newest value of one measurement and the day it was taken, or null. */
export function latestOf(growth: Growth, indicator: GrowthIndicator): { value: number; on: string } | null {
  const last = pointsOf(growth, indicator).at(-1);
  if (!last) return null;
  const on = growth.measurements.find((m) => ageInDays(growth.birthDate, m.on) === last[0])?.on;
  return on ? { value: last[1], on } : null;
}

type GrowthSummary = "none" | "typical" | "ask";

const TYPICAL = PERCENTILE_LINES.at(-1)?.z ?? 1.881;

/**
 * "typical" when the newest weight and height are inside the green band (3rd to 97th percentile), "ask" when
 * one is outside it, "none" before any measurement. Plain words only; the doctor reads the numbers.
 */
export function growthSummary(growth: Growth): GrowthSummary {
  const checks = (["weight", "height"] as const).flatMap((indicator) => {
    const last = pointsOf(growth, indicator).at(-1);
    if (!last) return [];
    const z = zScoreOf(indicator, growth.sex, last[0], last[1]);
    return z === null ? [] : [Math.abs(z) <= TYPICAL];
  });
  if (checks.length === 0) return "none";
  return checks.every(Boolean) ? "typical" : "ask";
}

/** Label positions on the ruler, moved apart so pills `gap` px tall never overlap; each keeps its order. */
export function spreadLabels(ys: number[], gap: number): number[] {
  const order = ys.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0]);
  const out = [...ys];
  let last = -Infinity;
  for (const [y, i] of order) {
    last = Math.max(y, last + gap);
    out[i] = last;
  }
  return out;
}
