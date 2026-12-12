// The doctor's own medicines list (docs/rules/medicines.md 2, 9-13): contracts and the one rule that says when a
// medicine is complete enough to prescribe. The spreadsheet import lives in medicines-csv.ts.
import { z } from "zod";
import { doseUnitOf } from "./rules/dose.ts";

const amount = z.number().positive().max(100_000).nullable();
const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable();

export const MEDICINE_FORMS = ["SYRUP", "DROPS", "TABLET", "SUPPOSITORY", "OTHER"] as const;
const form = z.enum(MEDICINE_FORMS);

/** Why a medicine cannot be saved or imported, shown in the app's language (medicines.md 12). */
export const MEDICINE_ISSUES = [
  "HEADER",
  "MISSING_NAME",
  "MISSING_GROUP",
  "BAD_FORM",
  "MISSING_STRENGTH",
  "MISSING_DOSE_RULE",
  "BAD_NUMBER",
  "TOO_LONG",
  "DUPLICATE_IN_FILE",
] as const;
export type MedicineIssue = (typeof MEDICINE_ISSUES)[number];

const medicineSchema = z.object({
  id: z.number(),
  genericName: z.string(),
  tradeName: z.string(),
  nameAr: z.string().nullable(),
  strength: z.string(),
  group: z.string(),
  /** Null on a medicine saved before 2026-12-12: "incomplete" until the doctor fills it in (medicines.md 13). */
  form: form.nullable(),
  strengthMg: z.number().nullable(),
  strengthMl: z.number().nullable(),
  dropsPerMl: z.number().nullable(),
  dosePerKgDayMg: z.number().nullable(),
  maxSingleDoseMg: z.number().nullable(),
  maxDailyDoseMg: z.number().nullable(),
  fixedDose: z.string().nullable(),
  timesPerDay: z.number().nullable(),
  durationDays: z.number().nullable(),
  usageNoteAr: z.string().nullable(),
  active: z.boolean(),
  /** Complete and active: offered in the prescription picker. */
  ready: z.boolean(),
});

export const medicineListSchema = z.object({ medicines: z.array(medicineSchema), groups: z.array(z.string()) });

const baseInput = z.object({
  genericName: text(100),
  /** As written on the box; never translated (visits.md 9). */
  tradeName: text(100),
  /** For searching in Arabic letters (medicines.md 9). */
  nameAr: optionalText(100),
  /** The label printed beside the trade name; written from the numbers when left empty. */
  strength: optionalText(60),
  group: text(60),
  form,
  strengthMg: amount,
  strengthMl: amount,
  dropsPerMl: z.number().int().min(1).max(100).nullable(),
  /** Per kg per DAY, divided by the times per day (medicines.md 10). */
  dosePerKgDayMg: amount,
  maxSingleDoseMg: amount,
  maxDailyDoseMg: amount,
  /** For form OTHER only, for example "1 sachet". */
  fixedDose: optionalText(80),
  timesPerDay: z.number().int().min(1).max(12),
  durationDays: z.number().int().min(1).max(365).nullable(),
  usageNoteAr: optionalText(200),
});

type BaseInput = z.infer<typeof baseInput>;

/** The first reason the medicine is not complete for its form, or null (medicines.md 10, 12). */
export function medicineIssue(m: BaseInput): MedicineIssue | null {
  const unit = doseUnitOf(m.form);
  if (unit === null) return m.fixedDose ? null : "MISSING_DOSE_RULE";
  if (m.strengthMg === null) return "MISSING_STRENGTH";
  if ((unit === "ML" || unit === "DROP") && m.strengthMl === null) return "MISSING_STRENGTH";
  if (unit === "DROP" && m.dropsPerMl === null) return "MISSING_STRENGTH";
  if (m.dosePerKgDayMg === null || m.maxSingleDoseMg === null || m.maxDailyDoseMg === null) {
    return "MISSING_DOSE_RULE";
  }
  return null;
}

/** "120 mg / 5 ml" or "500 mg" from the numbers, when the doctor left the label empty. */
function strengthLabel(m: BaseInput): string | null {
  if (m.strength) return m.strength;
  if (m.strengthMg === null) return null;
  const liquid = m.form === "SYRUP" || m.form === "DROPS";
  return liquid && m.strengthMl !== null ? `${m.strengthMg} mg / ${m.strengthMl} ml` : `${m.strengthMg} mg`;
}

/** Drops default to 20 a ml; fields that do not apply to the form are cleared so they are never stored unused. */
function tidy(m: BaseInput) {
  const unit = doseUnitOf(m.form);
  const other = unit === null;
  return {
    ...m,
    strength: strengthLabel(m) ?? "",
    strengthMl: unit === "ML" || unit === "DROP" ? m.strengthMl : null,
    dropsPerMl: unit === "DROP" ? (m.dropsPerMl ?? 20) : null,
    dosePerKgDayMg: other ? null : m.dosePerKgDayMg,
    maxSingleDoseMg: other ? null : m.maxSingleDoseMg,
    maxDailyDoseMg: other ? null : m.maxDailyDoseMg,
    fixedDose: other ? m.fixedDose : null,
  };
}

export const medicineInputSchema = baseInput.transform(tidy).superRefine((m, ctx) => {
  const issue = medicineIssue(m) ?? (m.strength ? null : "MISSING_STRENGTH");
  if (issue) ctx.addIssue({ code: "custom", message: issue });
});

export const medicineActiveRequestSchema = z.object({ active: z.boolean() });

export const importRequestSchema = z.object({ csv: z.string().min(1).max(200_000) });

export const importResultSchema = z.object({
  created: z.number(),
  updated: z.number(),
  errors: z.array(z.object({ line: z.number(), issue: z.enum(MEDICINE_ISSUES), column: z.string().nullable() })),
});

export type Medicine = z.infer<typeof medicineSchema>;
export type MedicineInput = z.infer<typeof medicineInputSchema>;
export type MedicineInputDraft = z.input<typeof medicineInputSchema>;
export type MedicineList = z.infer<typeof medicineListSchema>;
export type ImportResult = z.infer<typeof importResultSchema>;
export type MedicineFormKind = z.infer<typeof form>;
