// Contracts for the doctor's prescriptions and school reports (plan B4, docs/rules/visits.md 6-9,
// medicines.md 3-6). Warnings over a maximum or on an allergy are acknowledged, never blocking (DECISIONS.md 15).
import { z } from "zod";

const day = z.iso.date();
const instant = z.iso.datetime();
const language = z.enum(["AR", "EN"]);
const kind = z.enum(["PRESCRIPTION", "SCHOOL_REPORT"]);
const mg = z.number().positive().max(100_000);

const itemSchema = z.object({
  position: z.number(),
  medicineId: z.number(),
  tradeName: z.string(),
  strength: z.string(),
  doseMg: z.number().nullable(),
  suggestedDoseMg: z.number().nullable(),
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
      reportText: z.string().nullable(),
      notes: z.string().nullable(),
      items: z.array(itemSchema),
    }),
  ),
});

const itemRequest = z.object({
  medicineId: z.number().int().positive(),
  doseMg: mg.nullable(),
  suggestedDoseMg: mg.nullable(),
  /** How many doses a day, to check the daily maximum. */
  dosesPerDay: z.number().int().min(1).max(12),
  instructions: z.string().trim().min(1).max(300),
  /** The doctor saw the warning and keeps the dose (medicines.md 3) or the medicine (medicines.md 6). */
  acknowledgeMaxDose: z.boolean().default(false),
  acknowledgeAllergy: z.boolean().default(false),
});

const notes = z.string().trim().max(2000).nullable();

export const documentRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("PRESCRIPTION"),
    language,
    notes,
    items: z.array(itemRequest).min(1).max(20),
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
