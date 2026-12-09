// WHO growth curves and percentiles (docs/rules/growth.md): WHO Child Growth Standards to 5 years, then the WHO
// Growth Reference 2007 to 19 years. Pure maths on the WHO's LMS tables, so web and mobile draw the same lines.
// Ages are in days; weight in kg, height and head circumference in cm, BMI in kg/m².
import TABLES from "./who-lms.json" with { type: "json" };

export type GrowthIndicator = "weight" | "height" | "head" | "bmi";
type Sex = "FEMALE" | "MALE";
type Lms = readonly [l: number, m: number, s: number];
type Row = readonly [day: number, l: number, m: number, s: number];

const DATA = TABLES as unknown as Record<GrowthIndicator, Record<"1" | "2", Row[]>>;

/** The WHO's chart lines: 3rd, 15th, 50th, 85th and 97th percentiles, as z-scores. */
export const PERCENTILE_LINES = [
  { p: 3, z: -1.881 },
  { p: 15, z: -1.036 },
  { p: 50, z: 0 },
  { p: 85, z: 1.036 },
  { p: 97, z: 1.881 },
] as const;

/** The last day of age each indicator has WHO data for (weight stops at 10 years, head at 5). */
export function lastDayOf(indicator: GrowthIndicator): number {
  return DATA[indicator]["1"].at(-1)?.[0] ?? 0;
}

function rowsOf(indicator: GrowthIndicator, sex: Sex): Row[] {
  return DATA[indicator][sex === "MALE" ? "1" : "2"];
}

/** The LMS values at an age, interpolated between table rows; null outside the WHO's age range. */
export function lmsAt(indicator: GrowthIndicator, sex: Sex, ageDays: number): Lms | null {
  const rows = rowsOf(indicator, sex);
  const first = rows[0];
  if (!first || ageDays < first[0] || ageDays > lastDayOf(indicator)) return null;
  let lo = 0;
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((rows[mid] as Row)[0] <= ageDays) lo = mid;
    else hi = mid;
  }
  const a = rows[lo] as Row;
  const b = rows[hi] as Row;
  const t = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (ageDays - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}

export function valueAtZ([l, m, s]: Lms, z: number): number {
  return l === 0 ? m * Math.exp(s * z) : m * (1 + l * s * z) ** (1 / l);
}

function rawZ([l, m, s]: Lms, value: number): number {
  return l === 0 ? Math.log(value / m) / s : ((value / m) ** l - 1) / (l * s);
}

/** The z-score, with the WHO's restricted method beyond ±3 for weight and BMI (skewed tails). */
export function zScoreOf(indicator: GrowthIndicator, sex: Sex, ageDays: number, value: number): number | null {
  const lms = lmsAt(indicator, sex, ageDays);
  if (!lms || value <= 0) return null;
  const z = rawZ(lms, value);
  if (indicator === "height" || indicator === "head" || Math.abs(z) <= 3) return z;
  const sd3 = valueAtZ(lms, Math.sign(z) * 3);
  const sd2 = valueAtZ(lms, Math.sign(z) * 2);
  return Math.sign(z) * 3 + (value - sd3) / Math.abs(sd3 - sd2);
}

/** Standard normal CDF as a percentile 0-100 (Abramowitz and Stegun 7.1.26, error under 1e-7). */
export function percentileOf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return 50 * (1 + Math.sign(z) * erf);
}

/** The value of a z-score line at one age, or null outside the WHO's range (used for demo data too). */
export function growthValueAt(indicator: GrowthIndicator, sex: Sex, ageDays: number, z: number): number | null {
  const lms = lmsAt(indicator, sex, ageDays);
  return lms ? valueAtZ(lms, z) : null;
}

/** Points of one percentile line from one age to another, for drawing. */
export function curveOf(indicator: GrowthIndicator, sex: Sex, z: number, fromDay: number, toDay: number, steps = 60) {
  const points: [day: number, value: number][] = [];
  for (let i = 0; i <= steps; i++) {
    const day = fromDay + ((toDay - fromDay) * i) / steps;
    const lms = lmsAt(indicator, sex, day);
    if (lms) points.push([day, valueAtZ(lms, z)]);
  }
  return points;
}

/** BMI from the clinic's units (grams and millimetres). */
export function bmiOf(weightGrams: number, heightMm: number): number {
  return weightGrams / 1000 / (heightMm / 1000) ** 2;
}
