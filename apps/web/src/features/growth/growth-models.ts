// Pure helpers for the growth chart (growth.md): which age window to draw, the child's points, axis ticks.
import { bmiOf, lastDayOf, type Growth, type GrowthIndicator } from "@pedo/shared";

const DAY = 86_400_000;
const TWO_YEARS = 730;
const FIVE_YEARS = 1826;

export function ageInDays(birthDate: string, on: string): number {
  return Math.round((Date.parse(`${on}T00:00:00Z`) - Date.parse(`${birthDate}T00:00:00Z`)) / DAY);
}

/** The child's measurements for one indicator as [age in days, value in kg, cm or kg/m²]. */
export function pointsOf(growth: Growth, indicator: GrowthIndicator): [number, number][] {
  const points: [number, number][] = [];
  for (const m of growth.measurements) {
    const value =
      indicator === "weight"
        ? m.weightGrams && m.weightGrams / 1000
        : indicator === "height"
          ? m.heightMm && m.heightMm / 10
          : indicator === "head"
            ? m.headMm && m.headMm / 10
            : m.weightGrams && m.heightMm && bmiOf(m.weightGrams, m.heightMm);
    const age = ageInDays(growth.birthDate, m.on);
    if (value && age <= lastDayOf(indicator)) points.push([age, value]);
  }
  return points;
}

/** The chart's age window: birth to 2 years, birth to 5, or 5 years to the WHO's last age, around today's age. */
export function windowFor(indicator: GrowthIndicator, ageDays: number): [number, number] {
  const last = lastDayOf(indicator);
  if (ageDays <= TWO_YEARS) return [0, TWO_YEARS];
  if (ageDays <= FIVE_YEARS || last <= FIVE_YEARS) return [0, Math.min(FIVE_YEARS, last)];
  return [FIVE_YEARS, last];
}

/** Age ticks: every 3 months under 2 years, then every year. Labels are months under 2 years, else years. */
export function ageTicks([from, to]: [number, number]): { day: number; months: number }[] {
  const stepMonths = to <= TWO_YEARS ? 3 : 12;
  const ticks: { day: number; months: number }[] = [];
  for (
    let months = Math.ceil(from / 30.4375 / stepMonths) * stepMonths;
    months * 30.4375 <= to + 1;
    months += stepMonths
  ) {
    ticks.push({ day: months * 30.4375, months });
  }
  return ticks;
}

/** Round value ticks between two bounds, about five of them. */
export function valueTicks(min: number, max: number): number[] {
  const raw = (max - min) / 5;
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => s >= raw) ?? 50;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(Number(v.toFixed(1)));
  return ticks;
}
