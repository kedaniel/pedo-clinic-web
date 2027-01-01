// Pure helpers for the growth chart (growth.md): which sheet to draw, the child's points, axis ticks.
import { bmiOf, INFANT_LAST_DAY, lastOf, type Growth, type GrowthIndicator } from "@pedo/shared";

const DAY = 86_400_000;
const DAYS_PER_MONTH = 30.4375;
const FIVE_YEARS = 1826;

export function ageInDays(birthDate: string, on: string): number {
  return Math.round((Date.parse(`${on}T00:00:00Z`) - Date.parse(`${birthDate}T00:00:00Z`)) / DAY);
}

/** One measurement on a chart: `at` is the age in days, or the length in cm on the weight-for-length chart. */
export type Point = { on: string; at: number; value: number };

function valueOf(m: Growth["measurements"][number], indicator: GrowthIndicator): number | null {
  if (indicator === "height") return m.heightMm && m.heightMm / 10;
  if (indicator === "head") return m.headMm && m.headMm / 10;
  if (indicator === "bmi") return m.weightGrams && m.heightMm && bmiOf(m.weightGrams, m.heightMm);
  return m.weightGrams && m.weightGrams / 1000;
}

/** The child's points for one chart; a visit that did not measure it (or its length, DR-92) adds none. */
export function pointsOf(growth: Growth, indicator: GrowthIndicator): Point[] {
  return growth.measurements.flatMap((m) => {
    const value = valueOf(m, indicator);
    const age = ageInDays(growth.birthDate, m.on);
    if (!value) return [];
    if (indicator !== "weightForLength") return age <= lastOf(indicator) ? [{ on: m.on, at: age, value }] : [];
    return m.heightMm && age <= INFANT_LAST_DAY ? [{ on: m.on, at: m.heightMm / 10, value }] : [];
  });
}

/** One chart sheet: its part of the age (or length) axis, and the key of its name in the messages. */
export type Sheet = { id: "infant" | "child" | "underFive" | "school" | "length"; from: number; to: number };

const INFANT: Sheet = { id: "infant", from: 0, to: INFANT_LAST_DAY };
const UNDER_FIVE: Sheet = { id: "underFive", from: 0, to: FIVE_YEARS };

/** The sheets a child of this age has had, the one for today first, so no earlier point is out of reach (DR-75). */
export function sheetsFor(indicator: GrowthIndicator, ageDays: number): Sheet[] {
  if (indicator === "weightForLength") return [{ id: "length", from: 45, to: lastOf(indicator) }];
  if (ageDays <= INFANT_LAST_DAY) return [INFANT];
  if (indicator === "weight" || indicator === "height") {
    return [{ id: "child", from: 24 * DAYS_PER_MONTH, to: lastOf(indicator) }, INFANT];
  }
  if (ageDays <= FIVE_YEARS || indicator === "head") return [UNDER_FIVE];
  return [{ id: "school", from: FIVE_YEARS, to: lastOf(indicator) }, UNDER_FIVE];
}

type Tick = { at: number; unit: "cm" | "months" | "years"; n: number };

/** Ticks along the bottom: every 10 cm of length, 3 months under 2 years, a year, or 2 years on a long sheet. */
export function bottomTicks({ id, from, to }: Sheet): Tick[] {
  const step = id === "length" ? 10 : id === "infant" ? 3 : id === "underFive" ? 12 : 24;
  const scale = id === "length" ? 1 : DAYS_PER_MONTH;
  const ticks: Tick[] = [];
  for (let n = Math.ceil(from / scale / step) * step; n * scale <= to + 1; n += step) {
    if (id === "length") ticks.push({ at: n, unit: "cm", n });
    else if (id === "infant") ticks.push({ at: n * scale, unit: "months", n });
    else ticks.push({ at: n * scale, unit: "years", n: n / 12 });
  }
  return ticks;
}

/** Round value ticks between two bounds, about five to seven of them. */
export function valueTicks(min: number, max: number): number[] {
  const raw = (max - min) / 7;
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => s >= raw) ?? 50;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(Number(v.toFixed(1)));
  return ticks;
}
