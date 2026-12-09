// Contracts for the doctor's vaccine screens (plan B5, docs/rules/vaccinations.md 1-5). Ages and gaps in days.
import { z } from "zod";

const day = z.iso.date();
const programme = z.enum(["GOVERNMENT", "PRIVATE"]);
const days = z.number().int().min(0).max(36_500);

const diseaseSchema = z.object({ id: z.number(), code: z.string(), nameAr: z.string(), nameEn: z.string() });

const ruleSchema = z.object({
  doseNumber: z.number().int().min(1).max(20),
  recommendedAgeDays: days,
  minAgeDays: days,
  minGapDays: days.nullable(),
  maxAgeDays: days.nullable(),
});

export const vaccineCatalogueSchema = z.object({
  diseases: z.array(diseaseSchema),
  products: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      programme,
      parentNoteAr: z.string(),
      parentNoteEn: z.string(),
      diseaseIds: z.array(z.number()),
      rules: z.array(ruleSchema),
    }),
  ),
});

const text = (max: number) => z.string().trim().min(1).max(max);

export const diseaseRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/),
  nameAr: text(80),
  nameEn: text(80),
});

/** A product with its diseases and dose rules, replaced as a whole on save. Rules check min <= recommended <= max. */
export const productRequestSchema = z.object({
  name: text(80),
  programme,
  parentNoteAr: text(1000),
  parentNoteEn: text(1000),
  diseaseIds: z.array(z.number().int().positive()).min(1).max(10),
  rules: z
    .array(ruleSchema)
    .min(1)
    .max(20)
    .refine((rules) => rules.every((r, i) => r.doseNumber === i + 1), "Doses are numbered 1, 2, 3 in order.")
    .refine(
      (rules) =>
        rules.every(
          (r) =>
            r.minAgeDays <= r.recommendedAgeDays && (r.maxAgeDays === null || r.recommendedAgeDays <= r.maxAgeDays),
        ),
      "Each dose needs minimum age <= recommended age <= maximum age.",
    ),
});

const plannedDoseSchema = z.object({
  doseNumber: z.number(),
  status: z.enum(["GIVEN", "DUE", "OVERDUE", "UPCOMING", "SKIPPED"]),
  on: day.nullable(),
  overridden: z.boolean(),
});

/** A child's vaccines for the doctor: every product (planned or not), the timeline and each record. */
export const childVaccinePlanSchema = z.object({
  today: day,
  products: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      programme,
      planned: z.boolean(),
      doses: z.array(plannedDoseSchema),
      records: z.array(
        z.object({
          id: z.number(),
          doseNumber: z.number(),
          givenOn: day,
          source: z.enum(["CLINIC", "GUARDIAN"]),
          status: z.enum(["REPORTED", "VERIFIED", "REJECTED"]),
        }),
      ),
    }),
  ),
});

export const vaccinePlanRequestSchema = z.object({ productIds: z.array(z.number().int().positive()).max(50) });

export const overrideRequestSchema = z.object({
  productId: z.number().int().positive(),
  doseNumber: z.number().int().min(1).max(20),
  dueOn: day.nullable(),
});

export const giveDoseRequestSchema = z.object({
  productId: z.number().int().positive(),
  doseNumber: z.number().int().min(1).max(20),
});

/** The doctor's decision on a guardian's report: verify (optionally with the corrected date) or reject. */
export const reviewDoseRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("VERIFY"), givenOn: day.optional() }),
  z.object({ action: z.literal("REJECT") }),
]);

export type VaccineCatalogue = z.infer<typeof vaccineCatalogueSchema>;
export type ProductRequest = z.infer<typeof productRequestSchema>;
export type ChildVaccinePlan = z.infer<typeof childVaccinePlanSchema>;
