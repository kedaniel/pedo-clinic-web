// Contracts for the staff screens (plan B, the doctor). Days are "YYYY-MM-DD" in the clinic time zone.
import { z } from "zod";
import { FOOD_CODES } from "./foods.ts";

const day = z.iso.date();
const named = z.object({ nameAr: z.string(), nameEn: z.string() });

const queueChildSchema = z.object({
  id: z.number(),
  nameAr: z.string(),
  nameEn: z.string().nullable(),
  birthDate: day,
  sex: z.enum(["FEMALE", "MALE"]),
  avatar: z.string(),
  colour: z.string(),
  /** So the queue can flag a child with allergies before the profile opens (medicines.md 6). */
  allergyCount: z.number(),
});

/** Today's visits across every branch, oldest first (roles.md 1, visits.md 1-2). */
export const queueSchema = z.object({
  today: day,
  visits: z.array(
    z.object({
      id: z.number(),
      openedAt: z.iso.datetime(),
      kind: z.enum(["NEW", "FOLLOW_UP"]).nullable(),
      branch: named.extend({ id: z.number() }),
      visitType: named,
      child: queueChildSchema,
    }),
  ),
});

/** A medicine as a pick-list option (allergies now; prescriptions in B3). */
export const medicineOptionsSchema = z.object({
  medicines: z.array(
    z.object({
      id: z.number(),
      tradeName: z.string(),
      genericName: z.string(),
      strength: z.string(),
      group: z.string(),
    }),
  ),
});

const shortText = z.string().trim().min(1).max(100);

/** An exact medicine, a food from the list, or another food by name (medicines.md 6). */
export const addAllergyRequestSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("MEDICINE"), medicineId: z.number().int().positive() }),
  z.object({ kind: z.literal("FOOD"), foodCode: z.enum(FOOD_CODES) }),
  z.object({ kind: z.literal("OTHER_FOOD"), otherFood: shortText }),
]);

export const addChronicRequestSchema = z.object({ name: shortText });

export type Queue = z.infer<typeof queueSchema>;
export type MedicineOptions = z.infer<typeof medicineOptionsSchema>;
export type AddAllergyRequest = z.infer<typeof addAllergyRequestSchema>;
