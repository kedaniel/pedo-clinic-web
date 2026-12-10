// Pure helpers for the guardian's growth screen (ui.md 4): the height ruler's marks and range, the latest
// value per measurement, and the one-line summary. The summary never shows a percentile (growth.md).
import { PERCENTILE_LINES, zScoreOf, type Growth, type GrowthIndicator } from "@pedo/shared";
import { ageInDays, pointsOf } from "./growth-models.ts";

/** One pill on the ruler: the day of the visit and the height in cm; "now" only for a recent newest one. */
export type RulerMark = { on: string; cm: number; now: boolean };

/** How long a measurement counts as "now" (Karen, 2026-12-10): older ones show their date and a nudge. */
const RECENT_DAYS = 30;

/** Whether a measurement taken `on` is at most 30 days before `today` (both YYYY-MM-DD). */
export function isRecent(on: string, today: string): boolean {
  return (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${on}T00:00:00Z`)) / 86_400_000 <= RECENT_DAYS;
}

/** The last three length or height measurements, oldest first; the newest is "now" when it is recent. */
export function rulerMarks(growth: Growth, today: string): RulerMark[] {
  const measured = growth.measurements
    .filter((m) => m.heightMm !== null)
    .sort((a, b) => a.on.localeCompare(b.on))
    .slice(-3);
  return measured.map((m, i) => ({
    on: m.on,
    cm: (m.heightMm ?? 0) / 10,
    now: i === measured.length - 1 && isRecent(m.on, today),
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
