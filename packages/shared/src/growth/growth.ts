// Growth curves and percentiles of the clinic's chart sheets (docs/rules/growth.md): WHO Child Growth Standards from
// birth to 24 months, then CDC 2000 from 2 to 20 years for weight and height. Head and BMI keep the WHO's tables after
// 24 months until the clinic decides. Pure maths on the LMS tables, so web and mobile draw the same lines.
// Ages are in days; weight in kg, height and head circumference in cm, BMI in kg/m².
import CDC from "./cdc-lms.json" with { type: "json" };
import WHO from "./who-lms.json" with { type: "json" };

/** `weightForLength` is the one chart read by length in cm instead of age, so its "at" below is a length. */
export type GrowthIndicator = "weight" | "height" | "head" | "bmi" | "weightForLength";
type Sex = "FEMALE" | "MALE";
type Lms = readonly [l: number, m: number, s: number];
type Row = readonly [at: number, l: number, m: number, s: number];
type Table = Record<"1" | "2", Row[]>;

const WHO_TABLES = WHO as unknown as Record<GrowthIndicator, Table>;
const CDC_TABLES = CDC as unknown as Partial<Record<GrowthIndicator, Table>>;

/** The last day on the birth-to-24-months sheets; the 2-to-20-years sheets start right after it. */
export const INFANT_LAST_DAY = 730;

type PercentileLine = { p: number; z: number };

/** The 2 and 98 lines are drawn at -2 and +2 SD, as the CDC draws them on the sheets for birth to 24 months. */
const INFANT_LINES: PercentileLine[] = [
  { p: 2, z: -2 },
  { p: 5, z: -1.645 },
  { p: 10, z: -1.282 },
  { p: 25, z: -0.674 },
  { p: 50, z: 0 },
  { p: 75, z: 0.674 },
  { p: 90, z: 1.282 },
  { p: 95, z: 1.645 },
  { p: 98, z: 2 },
];

/** The sheets for 2 to 20 years have no 2 and 98 lines. */
const CHILD_LINES = INFANT_LINES.slice(1, -1);

/** The WHO's own lines, kept for BMI and for head circumference after 24 months (not on the sheets). */
const WHO_LINES: PercentileLine[] = [
  { p: 3, z: -1.881 },
  { p: 15, z: -1.036 },
  { p: 50, z: 0 },
  { p: 85, z: 1.036 },
  { p: 97, z: 1.881 },
];

/** The CDC table for a measurement after 24 months, or undefined where the WHO's is used. */
function cdcTable(indicator: GrowthIndicator, at: number): Table | undefined {
  return at > INFANT_LAST_DAY ? CDC_TABLES[indicator] : undefined;
}

/** The percentile lines of the chart that shows this age, lowest first. */
export function linesFor(indicator: GrowthIndicator, at: number): readonly PercentileLine[] {
  if (indicator === "bmi") return WHO_LINES;
  if (indicator === "weightForLength" || at <= INFANT_LAST_DAY) return INFANT_LINES;
  return cdcTable(indicator, at) ? CHILD_LINES : WHO_LINES;
}

/** The last day of age (or length in cm) each indicator has data for. */
export function lastOf(indicator: GrowthIndicator): number {
  return (CDC_TABLES[indicator] ?? WHO_TABLES[indicator])["1"].at(-1)?.[0] ?? 0;
}

/** The LMS values at an age, interpolated between table rows; null outside the table's range. */
export function lmsAt(indicator: GrowthIndicator, sex: Sex, at: number): Lms | null {
  const table = cdcTable(indicator, at) ?? WHO_TABLES[indicator];
  const rows = table[sex === "MALE" ? "1" : "2"];
  const first = rows[0];
  if (!first || at < first[0] || at > (rows.at(-1) as Row)[0]) return null;
  let lo = 0;
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((rows[mid] as Row)[0] <= at) lo = mid;
    else hi = mid;
  }
  const a = rows[lo] as Row;
  const b = rows[hi] as Row;
  const t = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}

export function valueAtZ([l, m, s]: Lms, z: number): number {
  return l === 0 ? m * Math.exp(s * z) : m * (1 + l * s * z) ** (1 / l);
}

function rawZ([l, m, s]: Lms, value: number): number {
  return l === 0 ? Math.log(value / m) / s : ((value / m) ** l - 1) / (l * s);
}

/** The z-score, with the WHO's restricted method beyond ±3 for its weight and BMI tables (skewed tails). */
export function zScoreOf(indicator: GrowthIndicator, sex: Sex, at: number, value: number): number | null {
  const lms = lmsAt(indicator, sex, at);
  if (!lms || value <= 0) return null;
  const z = rawZ(lms, value);
  const plain = indicator === "height" || indicator === "head" || cdcTable(indicator, at);
  if (plain || Math.abs(z) <= 3) return z;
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

/** The value of a z-score line at one age, or null outside the table's range (used for demo data too). */
export function growthValueAt(indicator: GrowthIndicator, sex: Sex, ageDays: number, z: number): number | null {
  const lms = lmsAt(indicator, sex, ageDays);
  return lms ? valueAtZ(lms, z) : null;
}

/** Points of one percentile line from one age (or length) to another, for drawing. */
export function curveOf(indicator: GrowthIndicator, sex: Sex, z: number, from: number, to: number, steps = 60) {
  const points: [at: number, value: number][] = [];
  for (let i = 0; i <= steps; i++) {
    const at = from + ((to - from) * i) / steps;
    const lms = lmsAt(indicator, sex, at);
    if (lms) points.push([at, valueAtZ(lms, z)]);
  }
  return points;
}

/** BMI from the clinic's units (grams and millimetres). */
export function bmiOf(weightGrams: number, heightMm: number): number {
  return weightGrams / 1000 / (heightMm / 1000) ** 2;
}
