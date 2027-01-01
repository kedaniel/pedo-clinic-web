// What prints around every prescription (docs/rules/visits.md 16). Typed by the doctor in the app; the real details
// and logos never enter this public repo.
import { z } from "zod";

/** Both logos and the texts must fit in one 100 KB request, so the browser shrinks a picture to this first. */
export const MAX_LOGO_CHARS = 40_000;

const logo = z
  .string()
  .max(MAX_LOGO_CHARS)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
  .nullable();
const lines = z.string().trim().max(800);

export const letterheadSchema = z.object({
  nameAr: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80),
  /** One title per line. */
  titles: lines,
  /** Branch addresses and phones, one per line. */
  contacts: lines,
  whatsappPhone: z
    .string()
    .regex(/^\+[1-9]\d{7,14}$/)
    .nullable(),
  doctorLogo: logo,
  clinicLogo: logo,
});

/** Null until the doctor fills it in: prints then carry the app's name and the visit's branch. */
export const letterheadResponseSchema = z.object({ letterhead: letterheadSchema.nullable() });

export type Letterhead = z.infer<typeof letterheadSchema>;
