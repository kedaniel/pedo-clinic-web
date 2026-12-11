// Pure screen models for the staff app (plan B). No React, no fetch: tested with node --test.
import { addDays, checkDose, freeFollowUpUntil, isFreeFollowUp } from "@pedo/shared";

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

/** Centimetres typed in either digit set (comma or Arabic decimal sign) to whole millimetres, or null. */
export function mmOf(typed: string, minCm: number, maxCm: number): number | null {
  const cm = Number(
    typed
      .trim()
      .replace(/[,٫]/, ".")
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))),
  );
  if (!typed.trim() || !Number.isFinite(cm) || cm < minCm || cm > maxCm) return null;
  return Math.round(cm * 10);
}

type LineMedicine = { id: number; group: string; maxSingleDoseMg: number | null; maxDailyDoseMg: number | null };
export type LineWarning = { kind: "ALLERGY" } | { kind: "OVER_MAX_SINGLE" | "OVER_MAX_DAILY"; max: number };

/** What a prescription line must be acknowledged for (medicines.md 3, 6): same medicine or group, or a maximum. */
export function lineWarnings(
  medicine: LineMedicine,
  doseMg: number | null,
  dosesPerDay: number,
  allergies: { medicineId: number; group: string }[],
): LineWarning[] {
  const out: LineWarning[] = [];
  if (allergies.some((a) => a.medicineId === medicine.id || a.group === medicine.group)) out.push({ kind: "ALLERGY" });
  if (doseMg === null) return out;
  const { warnings } = checkDose(doseMg, { ...medicine, dosesPerDay });
  if (warnings.includes("OVER_MAX_SINGLE")) out.push({ kind: "OVER_MAX_SINGLE", max: medicine.maxSingleDoseMg! });
  if (warnings.includes("OVER_MAX_DAILY")) out.push({ kind: "OVER_MAX_DAILY", max: medicine.maxDailyDoseMg! });
  return out;
}

/** The kind to suggest on a new visit: follow-up inside the free window after a paid visit, else new (Karen, 2026-12-11). */
export function suggestedKind(on: string, lastPaidVisitOn: string | null): "NEW" | "FOLLOW_UP" {
  return lastPaidVisitOn && isFreeFollowUp(lastPaidVisitOn, on) ? "FOLLOW_UP" : "NEW";
}

/** The last weight is too old to dose from when no weight was taken today and it is over 30 days old (medicines.md 5). */
export function isWeightStale(
  weightToday: number | null,
  last: { grams: number; on: string } | null,
  on: string,
): boolean {
  if (weightToday !== null) return false;
  return last === null || addDays(last.on, 30) < on;
}
