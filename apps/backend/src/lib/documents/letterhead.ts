// The clinic's letterhead (visits.md 16): one row, written by the doctor, read by everyone who can print.
import type { Letterhead } from "@pedo/shared";
import { db } from "../db.ts";

const ONLY = 1;

export async function readLetterhead(): Promise<Letterhead | null> {
  return db().letterhead.findUnique({
    where: { id: ONLY },
    select: {
      nameAr: true,
      nameEn: true,
      titles: true,
      contacts: true,
      whatsappPhone: true,
      doctorLogo: true,
      clinicLogo: true,
    },
  });
}

export async function saveLetterhead(userId: number, input: Letterhead): Promise<void> {
  const data = { ...input, updatedById: userId };
  await db().letterhead.upsert({ where: { id: ONLY }, create: { id: ONLY, ...data }, update: data });
}
