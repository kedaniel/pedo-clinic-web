// The measurements behind a child's growth chart (growth.md): one row per visit that recorded any of them.
// Doctor and guardians read the same rows; the guardian's screen draws curves without percentile numbers.
import { z } from "zod";

export const growthSchema = z.object({
  sex: z.enum(["FEMALE", "MALE"]),
  birthDate: z.iso.date(),
  measurements: z.array(
    z.object({
      on: z.iso.date(),
      weightGrams: z.number().nullable(),
      heightMm: z.number().nullable(),
      headMm: z.number().nullable(),
    }),
  ),
});

export type Growth = z.infer<typeof growthSchema>;
