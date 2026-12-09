// A follow-up within 2 weeks of a paid visit is free; after that it is a full fee. Only paid visits open a
// window, so follow-ups never chain (docs/rules/finance.md 1).
import { addDays, daysBetween } from "./days.ts";

const FREE_FOLLOW_UP_DAYS = 14;

/** The last day a follow-up is free: day 14 after the paid visit is still free (docs/rules/finance.md 1). */
export function freeFollowUpUntil(paidVisitDay: string): string {
  return addDays(paidVisitDay, FREE_FOLLOW_UP_DAYS);
}

/**
 * Whether a follow-up on `day` is free, given the day of the child's last paid visit (null if none).
 * The caller passes only paid visits; a free follow-up never counts as one.
 */
export function isFreeFollowUp(lastPaidVisitDay: string | null, day: string): boolean {
  if (!lastPaidVisitDay) return false;
  const gap = daysBetween(lastPaidVisitDay, day);
  return gap >= 0 && gap <= FREE_FOLLOW_UP_DAYS;
}

/**
 * The day of the last paid visit among a child's visits (oldest first). A new visit is paid; a follow-up is paid
 * only outside the free window of the paid visit before it. Unmarked visits are skipped.
 */
export function lastPaidVisitDay(visits: { day: string; kind: "NEW" | "FOLLOW_UP" | null }[]): string | null {
  let lastPaid: string | null = null;
  for (const v of visits) {
    if (v.kind === null) continue;
    if (v.kind === "NEW" || !isFreeFollowUp(lastPaid, v.day)) lastPaid = v.day;
  }
  return lastPaid;
}
