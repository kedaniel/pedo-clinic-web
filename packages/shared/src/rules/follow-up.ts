// A follow-up within 2 weeks of a paid visit is free; after that it is a full fee. Only paid visits open a
// window, so follow-ups never chain (docs/rules/finance.md 1).
import { addDays, daysBetween } from "./days.ts";

const FREE_FOLLOW_UP_DAYS = 14;

/** The last day a follow-up is free. Day 14 after the paid visit is still free (assumption, see plan F5). */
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
