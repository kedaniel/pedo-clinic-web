// Age is always calculated from the birth date, never typed (docs/rules/medicines.md 4).
import { daysBetween } from "./days.ts";

type Age = { years: number; months: number; days: number; totalDays: number };

function parts(day: string): [number, number, number] {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return [y, m, d];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Completed years, months and days on `on`. A child born on the 31st turns one month old on the last day of a
 * shorter month. Throws when `on` is before the birth date.
 */
export function ageOn(birthDate: string, on: string): Age {
  const totalDays = daysBetween(birthDate, on);
  if (totalDays < 0) throw new RangeError("The date is before the birth date.");
  const [by, bm, bd] = parts(birthDate);
  const [y, m, d] = parts(on);
  let months = (y - by) * 12 + (m - bm);
  const anniversaryDay = Math.min(bd, daysInMonth(y, m));
  if (d < anniversaryDay) months -= 1;
  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  const lastAnniversary =
    d >= anniversaryDay
      ? `${y}-${String(m).padStart(2, "0")}-${String(anniversaryDay).padStart(2, "0")}`
      : `${prevYear}-${String(prevMonth).padStart(2, "0")}-${String(Math.min(bd, daysInMonth(prevYear, prevMonth))).padStart(2, "0")}`;
  return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(lastAnniversary, on), totalDays };
}
