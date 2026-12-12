// Weight-based dose suggestion (docs/rules/medicines.md 3, 5, 6, 10, 11). The app suggests; the doctor confirms.
// Over a maximum or an allergy match is a warning he acknowledges, never a block (DECISIONS.md 15).
import { daysBetween } from "./days.ts";

/** A weight older than this many days is never used for a dose. */
const WEIGHT_MAX_AGE_DAYS = 30;

export type MedicineForm = "SYRUP" | "DROPS" | "TABLET" | "SUPPOSITORY" | "OTHER";
export type DoseUnit = "ML" | "DROP" | "TABLET" | "SUPPOSITORY";

/** What the dose maths needs from a medicine. Strength is mg in `strengthMl` ml (liquids) or in one unit. */
export type DoseMedicine = {
  form: MedicineForm;
  strengthMg: number | null;
  strengthMl: number | null;
  dropsPerMl: number | null;
  dosePerKgDayMg: number | null;
  maxSingleDoseMg: number | null;
  maxDailyDoseMg: number | null;
};

type DoseInput = {
  medicine: DoseMedicine;
  /** The child's last recorded weight and the day it was taken, or null if none. */
  weight: { grams: number; on: string } | null;
  today: string;
  timesPerDay: number;
};

type DoseWarning = "OVER_MAX_SINGLE" | "OVER_MAX_DAILY";

export type DoseSuggestion =
  | { status: "NO_RULE" }
  | { status: "NEEDS_TODAY_WEIGHT" }
  | { status: "TOO_SMALL"; exactMg: number }
  | {
      status: "SUGGESTED";
      kg: number;
      /** kg × dose per kg per day, before dividing and rounding. */
      dayMg: number;
      /** The day's dose divided by the times per day, before rounding. */
      exactMg: number;
      amount: number;
      unit: DoseUnit;
      /** The rounded amount back in mg: what the child actually gets each time. */
      doseMg: number;
      dailyMg: number;
      warnings: DoseWarning[];
    };

/** Rounds to 0.1 so the doctor reads a plain number. */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

const STEP: Record<DoseUnit, number> = { ML: 0.5, DROP: 1, TABLET: 0.5, SUPPOSITORY: 1 };
const UNIT: Partial<Record<MedicineForm, DoseUnit>> = {
  SYRUP: "ML",
  DROPS: "DROP",
  TABLET: "TABLET",
  SUPPOSITORY: "SUPPOSITORY",
};

/** The unit the dose is measured in, or null for a fixed-dose ("other") medicine. */
export function doseUnitOf(form: MedicineForm): DoseUnit | null {
  return UNIT[form] ?? null;
}

/** mg in one unit (1 ml, 1 drop, 1 tablet, 1 suppository), or null when the strength is incomplete. */
function mgPerUnit(m: DoseMedicine): number | null {
  const unit = doseUnitOf(m.form);
  if (!unit || m.strengthMg === null || m.strengthMg <= 0) return null;
  if (unit === "TABLET" || unit === "SUPPOSITORY") return m.strengthMg;
  if (m.strengthMl === null || m.strengthMl <= 0) return null;
  const perMl = m.strengthMg / m.strengthMl;
  if (unit === "ML") return perMl;
  return m.dropsPerMl && m.dropsPerMl > 0 ? perMl / m.dropsPerMl : null;
}

/** mg for an amount the doctor typed in the medicine's unit, or null when it cannot be worked out. */
export function mgOfAmount(m: DoseMedicine, amount: number): number | null {
  const per = mgPerUnit(m);
  return per === null ? null : round1(amount * per);
}

/** The amount for a dose in mg, rounded to the form's step (medicines.md 11). */
export function amountOfMg(m: DoseMedicine, mg: number): number | null {
  const per = mgPerUnit(m);
  const unit = doseUnitOf(m.form);
  if (per === null || !unit) return null;
  const step = STEP[unit];
  return Math.round(mg / per / step) * step;
}

export function suggestDose(input: DoseInput): DoseSuggestion {
  const { medicine: m, weight, today, timesPerDay } = input;
  const unit = doseUnitOf(m.form);
  if (!unit || m.dosePerKgDayMg === null || mgPerUnit(m) === null) return { status: "NO_RULE" };
  if (!weight) return { status: "NEEDS_TODAY_WEIGHT" };
  const age = daysBetween(weight.on, today);
  if (age < 0 || age > WEIGHT_MAX_AGE_DAYS) return { status: "NEEDS_TODAY_WEIGHT" };
  const kg = weight.grams / 1000;
  const dayMg = round1(kg * m.dosePerKgDayMg);
  const exactMg = round1(dayMg / timesPerDay);
  const amount = amountOfMg(m, exactMg)!;
  if (amount <= 0) return { status: "TOO_SMALL", exactMg };
  const doseMg = mgOfAmount(m, amount)!;
  return { status: "SUGGESTED", kg, dayMg, exactMg, amount, unit, doseMg, ...checkDose(doseMg, { ...m, timesPerDay }) };
}

/** Checks a dose the doctor typed or accepted against the medicine's maximums. */
export function checkDose(
  doseMg: number,
  limits: { maxSingleDoseMg: number | null; maxDailyDoseMg: number | null; timesPerDay: number },
): { dailyMg: number; warnings: DoseWarning[] } {
  const dailyMg = round1(doseMg * limits.timesPerDay);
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
