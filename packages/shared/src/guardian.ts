// Contracts for the guardian's screens (plan A). The server answers in these shapes; clients parse with them.
// Days are "YYYY-MM-DD" in the clinic time zone; "today" always comes from the server (docs/rules/time.md 1).
import { z } from "zod";
import { doseLineSchema } from "./rx-text.ts";
import { FOOD_CODES } from "./foods.ts";
import { MEDICINE_FORMS } from "./medicines.ts";

const day = z.iso.date();
const language = z.enum(["AR", "EN"]);

const branchSchema = z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string(), whatsappPhone: z.string() });

const childSummarySchema = z.object({
  id: z.number(),
  nameAr: z.string(),
  nameEn: z.string().nullable(),
  birthDate: day,
  sex: z.enum(["FEMALE", "MALE"]),
  avatar: z.string(),
  colour: z.string(),
  branch: branchSchema,
});

export const myChildrenSchema = z.object({ today: day, children: z.array(childSummarySchema) });

const allergySchema = z.object({
  id: z.number(),
  kind: z.enum(["MEDICINE", "FOOD"]),
  medicine: z.string().nullable(),
  foodCode: z.string().nullable(),
  otherFood: z.string().nullable(),
});

/** Medical fields are null for a caller who may not read them (select per caller). */
export const childProfileSchema = childSummarySchema.extend({
  today: day,
  allergies: z.array(allergySchema).nullable(),
  chronic: z.array(z.object({ id: z.number(), name: z.string() })).nullable(),
  foodsTried: z.array(z.object({ foodCode: z.string(), triedOn: day })).nullable(),
});

const documentRefSchema = z.object({
  id: z.number(),
  kind: z.enum(["PRESCRIPTION", "SCHOOL_REPORT"]),
  language,
  issuedOn: day,
});

/** A guardian's view of visits: shared comments and final documents only (visits.md 4, 6, 7). */
export const sharedVisitsSchema = z.object({
  visits: z.array(
    z.object({
      id: z.number(),
      on: day,
      branch: z.object({ nameAr: z.string(), nameEn: z.string() }),
      comments: z.array(z.object({ id: z.number(), body: z.string(), on: day })),
      documents: z.array(documentRefSchema),
    }),
  ),
});

export const printableDocumentSchema = documentRefSchema.extend({
  /** `id` prints as the file number. */
  child: z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string().nullable(), birthDate: day }),
  /** Measured at this visit; a value not recorded prints blank. */
  weightGrams: z.number().nullable(),
  heightMm: z.number().nullable(),
  /** The visit's diagnosis, corrected if it was, on a prescription only (Karen, 2026-12-30). */
  diagnosis: z.string().nullable(),
  branch: z.object({ nameAr: z.string(), nameEn: z.string(), addressAr: z.string(), addressEn: z.string() }),
  reportText: z.string().nullable(),
  notes: z.string().nullable(),
  items: z.array(
    z.object({
      position: z.number(),
      tradeName: z.string(),
      strength: z.string(),
      form: z.enum(MEDICINE_FORMS).nullable(),
      /** Written in the print language by doseLineText; null on lines from before 2026-12-12. */
      dose: doseLineSchema.nullable(),
      instructions: z.string(),
    }),
  ),
});

const plannedDoseSchema = z.discriminatedUnion("status", [
  z.object({ doseNumber: z.number(), status: z.literal("GIVEN"), on: day, verified: z.boolean() }),
  z.object({
    doseNumber: z.number(),
    status: z.enum(["DUE", "OVERDUE", "UPCOMING"]),
    on: day,
    overridden: z.boolean(),
  }),
  z.object({ doseNumber: z.number(), status: z.literal("SKIPPED"), reason: z.literal("PAST_MAX_AGE") }),
]);

export const vaccineTimelineSchema = z.object({
  today: day,
  products: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      programme: z.enum(["GOVERNMENT", "PRIVATE"]),
      parentNoteAr: z.string(),
      parentNoteEn: z.string(),
      diseases: z.array(z.object({ code: z.string(), nameAr: z.string(), nameEn: z.string() })),
      doses: z.array(plannedDoseSchema),
    }),
  ),
});

export const reportDoseRequestSchema = z.object({
  productId: z.number().int().positive(),
  doseNumber: z.number().int().min(1).max(20),
  givenOn: day,
});

export const foodTickRequestSchema = z.object({ triedOn: day });
export const foodCodeSchema = z.enum(FOOD_CODES);

export const updateMeRequestSchema = z.object({ language });

/** What is due soon for all of a guardian's children (vaccinations.md 7): vaccine doses and follow-ups. */
export const dueSoonSchema = z.object({
  today: day,
  items: z.array(
    z.object({
      childId: z.number(),
      kind: z.enum(["VACCINE", "FOLLOW_UP"]),
      on: day,
      overdue: z.boolean(),
      vaccine: z.object({ productId: z.number(), name: z.string(), doseNumber: z.number() }).nullable(),
    }),
  ),
});

/** The guardian's "due soon" window, in days ahead of today. */
export const DUE_SOON_DAYS = 7;

export type ChildSummary = z.infer<typeof childSummarySchema>;
export type ChildProfile = z.infer<typeof childProfileSchema>;
export type SharedVisits = z.infer<typeof sharedVisitsSchema>;
export type PrintableDocument = z.infer<typeof printableDocumentSchema>;
export type VaccineTimeline = z.infer<typeof vaccineTimelineSchema>;
export type DueSoon = z.infer<typeof dueSoonSchema>;
