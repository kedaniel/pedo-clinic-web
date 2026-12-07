// Weight-based dose suggestion (docs/rules/medicines.md 3, 5 and 6). The app suggests; the doctor confirms.
// Over a maximum or an allergy match is a warning he acknowledges, never a block (DECISIONS.md 15).
import { daysBetween } from "./days.ts";

/** A weight older than this many days is never used for a dose. */
const WEIGHT_MAX_AGE_DAYS = 30;

type DoseInput = {
  /** The child's last recorded weight and the day it was taken, or null if none. */
  weight: { grams: number; on: string } | null;
  today: string;
  dosePerKgMg: number;
  maxSingleDoseMg: number | null;
  maxDailyDoseMg: number | null;
  dosesPerDay: number;
};

type DoseWarning = "OVER_MAX_SINGLE" | "OVER_MAX_DAILY";

type DoseSuggestion =
  { status: "NEEDS_TODAY_WEIGHT" } | { status: "SUGGESTED"; doseMg: number; dailyMg: number; warnings: DoseWarning[] };

/** Rounds to 0.1 mg so the doctor reads a plain number. */
function round(mg: number): number {
  return Math.round(mg * 10) / 10;
}

export function suggestDose(input: DoseInput): DoseSuggestion {
  const { weight, today } = input;
  if (!weight) return { status: "NEEDS_TODAY_WEIGHT" };
  const age = daysBetween(weight.on, today);
  if (age < 0 || age > WEIGHT_MAX_AGE_DAYS) return { status: "NEEDS_TODAY_WEIGHT" };
  const doseMg = round((weight.grams / 1000) * input.dosePerKgMg);
  return { status: "SUGGESTED", doseMg, ...checkDose(doseMg, input) };
}

/** Checks a dose the doctor typed or accepted against the medicine's maximums. */
export function checkDose(
  doseMg: number,
  limits: Pick<DoseInput, "maxSingleDoseMg" | "maxDailyDoseMg" | "dosesPerDay">,
): { dailyMg: number; warnings: DoseWarning[] } {
  const dailyMg = round(doseMg * limits.dosesPerDay);
  const warnings: DoseWarning[] = [];
  if (limits.maxSingleDoseMg !== null && doseMg > limits.maxSingleDoseMg) warnings.push("OVER_MAX_SINGLE");
  if (limits.maxDailyDoseMg !== null && dailyMg > limits.maxDailyDoseMg) warnings.push("OVER_MAX_DAILY");
  return { dailyMg, warnings };
}

/**
 * Whether prescribing a medicine matches one of the child's medicine allergies: the same medicine, or any
 * medicine of the same group (docs/rules/medicines.md 6).
 */
export function matchesAllergy(
  medicine: { id: number; groupId: number },
  allergies: { medicineId: number; groupId: number }[],
): boolean {
  return allergies.some((a) => a.medicineId === medicine.id || a.groupId === medicine.groupId);
}
