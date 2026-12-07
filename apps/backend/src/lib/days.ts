// Calendar days on the server. "Today" and the day of an instant are always the clinic's (docs/rules/time.md 1).
import { dayInZone } from "@pedo/shared";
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
