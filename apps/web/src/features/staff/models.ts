// Pure screen models for the staff app (plan B). No React, no fetch: tested with node --test.
import { freeFollowUpUntil, isFreeFollowUp } from "@pedo/shared";

export type Fee =
  | { status: "UNMARKED" }
  | { status: "NEW" }
  | { status: "FREE_FOLLOW_UP"; paidOn: string; freeUntil: string }
  | { status: "PAID_FOLLOW_UP" };

/** What the visit costs by the follow-up rule (finance.md 1), and so whether it may set a follow-up. */
export function feeOf(kind: "NEW" | "FOLLOW_UP" | null, on: string, lastPaidVisitOn: string | null): Fee {
  if (kind === null) return { status: "UNMARKED" };
  if (kind === "NEW") return { status: "NEW" };
  if (lastPaidVisitOn && isFreeFollowUp(lastPaidVisitOn, on)) {
    return { status: "FREE_FOLLOW_UP", paidOn: lastPaidVisitOn, freeUntil: freeFollowUpUntil(lastPaidVisitOn) };
  }
  return { status: "PAID_FOLLOW_UP" };
}

/** Whether this visit may set a follow-up date: only a paid one. */
export function canSetFollowUp(fee: Fee): boolean {
  return fee.status === "NEW" || fee.status === "PAID_FOLLOW_UP";
}

/** Grams as kilograms for people ("9.4"), and back from what the doctor typed ("9,4" or "9.4"). */
export function kgOf(grams: number): string {
  return String(Math.round(grams / 10) / 100);
}

export function gramsOf(typed: string): number | null {
  const kg = Number(
    typed
      .trim()
      .replace(/[,٫]/, ".")
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))),
  );
  if (!Number.isFinite(kg) || kg < 0.5 || kg >= 200) return null;
  return Math.round(kg * 1000);
}
