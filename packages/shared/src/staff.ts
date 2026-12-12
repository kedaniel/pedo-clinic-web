// Contracts for the staff screens (plan B, the doctor). Days are "YYYY-MM-DD" in the clinic time zone.
import { z } from "zod";
import { FOOD_CODES } from "./foods.ts";
import { VISIT_REASONS } from "./reception.ts";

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
  /** Every branch, for the chips (All, then each branch) even when a branch has no visit today. */
  branches: z.array(named.extend({ id: z.number(), code: z.string() })),
  visits: z.array(
    z.object({
      id: z.number(),
      openedAt: z.iso.datetime(),
      kind: z.enum(["NEW", "FOLLOW_UP"]).nullable(),
      /** Picked at check-in (visits.md 10); null on visits from before it existed. */
      reason: z.enum(VISIT_REASONS).nullable(),
      reasonNote: z.string().nullable(),
      /** Null while waiting; the time the doctor called the child in. */
      calledInAt: z.iso.datetime().nullable(),
      /** The doctor tapped Finish visit: seen, the bill is ready (visits.md 11). */
      finished: z.boolean(),
      branch: named.extend({ id: z.number(), code: z.string() }),
      visitType: named.extend({ urgent: z.boolean() }),
      child: queueChildSchema,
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
export type AddAllergyRequest = z.infer<typeof addAllergyRequestSchema>;

/** A child line on the staff Children page (Karen, 2026-12-11): name, age and branch only. */
const directoryChildSchema = z.object({
  id: z.number(),
  nameAr: z.string(),
  nameEn: z.string().nullable(),
  birthDate: day,
  avatar: z.string(),
  colour: z.string(),
  branch: named.extend({ id: z.number(), code: z.string() }),
});

/** Every child A to Z by Arabic name, 50 at a time; `more` says another page follows. Search narrows it. */
export const childDirectorySchema = z.object({
  today: day,
  children: z.array(directoryChildSchema),
  more: z.boolean(),
});

/** Children seen today and recently, newest visit first (Karen, 2026-12-11). */
export const recentChildrenSchema = z.object({
  today: day,
  children: z.array(directoryChildSchema.extend({ lastVisitOn: day })),
});

export type ChildDirectory = z.infer<typeof childDirectorySchema>;
export type RecentChildren = z.infer<typeof recentChildrenSchema>;
