// Contracts for the doctor's prescriptions and school reports (plan B4, docs/rules/visits.md 6-9,
// medicines.md 3-6). Warnings over a maximum or on an allergy are acknowledged, never blocking (DECISIONS.md 15).
import { z } from "zod";
import { DURATION_KINDS } from "./rx-text.ts";

const day = z.iso.date();
const instant = z.iso.datetime();
const language = z.enum(["AR", "EN"]);
const kind = z.enum(["PRESCRIPTION", "SCHOOL_REPORT"]);
const mg = z.number().positive().max(100_000);
const durationKind = z.enum(DURATION_KINDS);
const doseUnit = z.enum(["ML", "DROP", "TABLET", "SUPPOSITORY"]);

const itemSchema = z.object({
  position: z.number(),
  medicineId: z.number(),
  tradeName: z.string(),
  strength: z.string(),
  doseMg: z.number().nullable(),
  suggestedDoseMg: z.number().nullable(),
  /** The amount in its unit; null on a fixed-dose line and on lines written before 2026-12-12. */
  doseAmount: z.number().nullable(),
  doseUnit: doseUnit.nullable(),
  /** The medicine's fixed dose ("1 sachet") for a form "other" line. */
  fixedDose: z.string().nullable(),
  /** Null on lines written before 2026-12-12, whose instructions are the whole line. */
  dosesPerDay: z.number().nullable(),
  durationKind: durationKind.nullable(),
  durationDays: z.number().nullable(),
  /** The doctor's extra instructions, printed under the dose line the app writes. */
  instructions: z.string(),
  maxDoseAcknowledged: z.boolean(),
  allergyAcknowledged: z.boolean(),
});

export const visitDocumentsSchema = z.object({
  /** The print language when the doctor does not switch it: the family's app language (visits.md 9). */
  defaultLanguage: language,
  /** The child's medicine allergies, so the prescription form warns on the same medicine or group. */
  medicineAllergies: z.array(z.object({ medicineId: z.number(), group: z.string() })),
  /** Today's weight on this visit, or the last one before it, for the dose suggestion (medicines.md 5). */
  weight: z.object({ grams: z.number(), on: day }).nullable(),
  today: day,
  documents: z.array(
    z.object({
      id: z.number(),
      kind,
      language,
      issuedOn: day,
      createdAt: instant,
      editable: z.boolean(),
      replacesId: z.number().nullable(),
      replacedById: z.number().nullable(),
      /** Null until the doctor taps Send; the family sees only sent documents (visits.md 15). */
      sentAt: instant.nullable(),
      reportText: z.string().nullable(),
      notes: z.string().nullable(),
      items: z.array(itemSchema),
    }),
  ),
});

const itemRequest = z.object({
  medicineId: z.number().int().positive(),
  /** In the medicine's unit (ml, drops, tablets, suppositories); null for a fixed-dose medicine. The server works out the mg. */
  doseAmount: z.number().positive().max(1000).nullable(),
  suggestedDoseMg: mg.nullable(),
  /** How many doses a day, to check the daily maximum. */
  dosesPerDay: z.number().int().min(1).max(12),
  durationKind,
  durationDays: z.number().int().min(1).max(365).nullable(),
  instructions: z.string().trim().max(300),
  /** The doctor saw the warning and keeps the dose (medicines.md 3) or the medicine (medicines.md 6). */
  acknowledgeMaxDose: z.boolean().default(false),
  acknowledgeAllergy: z.boolean().default(false),
});

const notes = z.string().trim().max(2000).nullable();

/** A number of days goes with "DAYS" only. */
const lineDuration = (i: z.infer<typeof itemRequest>) => (i.durationKind === "DAYS") === (i.durationDays !== null);

export const documentRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("PRESCRIPTION"),
    language,
    notes,
    items: z
      .array(itemRequest.refine(lineDuration, { message: "durationDays goes with DAYS only", path: ["durationDays"] }))
      .min(1)
      .max(20),
    replacesId: z.number().int().positive().optional(),
  }),
  z.object({
    kind: z.literal("SCHOOL_REPORT"),
    language,
    notes,
    reportText: z.string().trim().min(1).max(4000),
    replacesId: z.number().int().positive().optional(),
  }),
]);

export type VisitDocuments = z.infer<typeof visitDocumentsSchema>;
export type DocumentRequest = z.infer<typeof documentRequestSchema>;
