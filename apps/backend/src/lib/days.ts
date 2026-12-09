// Calendar days on the server. "Today" and the day of an instant are always the clinic's (docs/rules/time.md 1).
import { addDays, dayInZone } from "@pedo/shared";
import { config } from "./config.ts";

/** A @db.Date value (UTC midnight) as "YYYY-MM-DD". */
export function dayOf(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" as a @db.Date value. */
export function dateOf(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/** The clinic's calendar day of an instant. */
export function clinicDay(instant: Date): string {
  return dayInZone(instant, config().clinicTimeZone);
}

export function clinicToday(now = new Date()): string {
  return clinicDay(now);
}

/** The zone's offset from UTC at an instant, in ms (positive east of Greenwich). */
function offsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instants a clinic day covers, [from, to), for querying timestamps by calendar day. */
export function clinicDayRange(day: string): { from: Date; to: Date } {
  const tz = config().clinicTimeZone;
  const startOf = (d: string) => {
    const midnight = dateOf(d).getTime();
    const guess = midnight - offsetMs(new Date(midnight), tz);
    return new Date(midnight - offsetMs(new Date(guess), tz));
  };
  return { from: startOf(day), to: startOf(addDays(day, 1)) };
}
