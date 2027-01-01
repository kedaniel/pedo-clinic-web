// A prescription line as it prints: the medicine and the written dose, never the mg or the calculation. Shared by
// the printed document and the doctor's visit history, so both always read the same.
import type { DoseLine } from "@pedo/shared";

export const prescriptionLineSelect = {
  position: true,
  instructions: true,
  doseAmount: true,
  doseUnit: true,
  dosesPerDay: true,
  durationKind: true,
  durationDays: true,
  medicine: { select: { tradeName: true, strength: true, form: true, fixedDose: true } },
} as const;

type ItemRow = {
  doseAmount: { toNumber(): number } | null;
  doseUnit: DoseLine["unit"];
  dosesPerDay: number | null;
  durationKind: DoseLine["durationKind"] | null;
  durationDays: number | null;
  medicine: { fixedDose: string | null };
};

/** The printed dose line; null on lines written before 2026-12-12, whose instructions are the whole line. */
export function doseLineOf(i: ItemRow): DoseLine | null {
  if (i.dosesPerDay === null || i.durationKind === null) return null;
  return {
    amount: i.doseAmount === null ? null : i.doseAmount.toNumber(),
    unit: i.doseUnit,
    fixedDose: i.doseAmount === null ? i.medicine.fixedDose : null,
    timesPerDay: i.dosesPerDay,
    durationKind: i.durationKind,
    durationDays: i.durationDays,
  };
}
