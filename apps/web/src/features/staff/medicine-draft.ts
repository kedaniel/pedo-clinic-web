// The medicine form as typed text, and the request it becomes (docs/rules/medicines.md 9-13). Pure, so the
// rules per form are tested apart from the screen; the shared schema gives the reason a draft is not ready.
import {
  doseUnitOf,
  medicineInputSchema,
  type Medicine,
  type MedicineFormKind,
  type MedicineInput,
  type MedicineIssue,
} from "@pedo/shared";
import type { z } from "zod";
import { numberOf } from "./rx-models.ts";

const TEXTS = ["genericName", "tradeName", "nameAr", "strength", "group", "fixedDose", "usageNoteAr"] as const;
const NUMBERS = [
  "strengthMg",
  "strengthMl",
  "dropsPerMl",
  "dosePerKgDayMg",
  "maxSingleDoseMg",
  "maxDailyDoseMg",
  "timesPerDay",
  "durationDays",
] as const;

export type DraftKey = (typeof TEXTS)[number] | (typeof NUMBERS)[number];
export type Draft = Record<DraftKey, string> & { form: MedicineFormKind };

export function draftOf(m: Medicine | null): Draft {
  const text = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));
  const out = { form: m?.form ?? "SYRUP" } as Draft;
  for (const k of [...TEXTS, ...NUMBERS]) out[k] = text(m?.[k]);
  if (!m) out.timesPerDay = "3";
  return out;
}

/** The fields the form shows for the chosen form: a fixed dose for "other", strength and dose rule otherwise. */
export function fieldsFor(form: MedicineFormKind): DraftKey[] {
  const unit = doseUnitOf(form);
  const names: DraftKey[] = ["tradeName", "nameAr", "genericName", "group"];
  const strength: DraftKey[] = unit === "ML" || unit === "DROP" ? ["strengthMg", "strengthMl"] : ["strengthMg"];
  const rule: DraftKey[] = ["dosePerKgDayMg", "maxSingleDoseMg", "maxDailyDoseMg"];
  const body: DraftKey[] =
    unit === null
      ? ["strength", "fixedDose"]
      : [...strength, ...(unit === "DROP" ? ["dropsPerMl" as const] : []), "strength", ...rule];
  return [...names, ...body, "timesPerDay", "durationDays", "usageNoteAr"];
}

export const isNumberField = (k: DraftKey) => (NUMBERS as readonly string[]).includes(k);

/** The draft as a request, or the first reason it cannot be saved yet. */
export function inputOf(d: Draft): { input: MedicineInput } | { issue: MedicineIssue } {
  const raw: Record<string, unknown> = { form: d.form };
  for (const k of TEXTS) raw[k] = d[k].trim() || null;
  for (const k of NUMBERS) {
    const n = numberOf(d[k]);
    if (d[k].trim() && n === null) return { issue: "BAD_NUMBER" };
    raw[k] = n;
  }
  const parsed = medicineInputSchema.safeParse(raw);
  return parsed.success ? { input: parsed.data } : { issue: issueOf(parsed.error.issues[0]!, raw) };
}

/** The schema's first complaint as a reason the doctor can read. */
function issueOf(issue: z.core.$ZodIssue, raw: Record<string, unknown>): MedicineIssue {
  if (issue.code === "custom") return issue.message as MedicineIssue;
  const field = String(issue.path[0] ?? "");
  if (field === "genericName" || field === "tradeName") return "MISSING_NAME";
  if (field === "group") return "MISSING_GROUP";
  if (field === "timesPerDay" && raw.timesPerDay === null) return "MISSING_DOSE_RULE";
  return issue.code === "too_big" && issue.origin === "string" ? "TOO_LONG" : "BAD_NUMBER";
}
