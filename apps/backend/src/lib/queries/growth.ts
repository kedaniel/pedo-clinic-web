// A child's measurements for the growth chart (growth.md): every visit that recorded weight, length or head.
import type { Growth } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { clinicDay, dayOf } from "../days.ts";
import { childScope } from "../permissions/scope.ts";

export async function findGrowth(auth: AuthContext, childId: number): Promise<Growth | null> {
  const child = await db().child.findFirst({
    where: { id: childId, ...childScope(auth) },
    select: {
      sex: true,
      birthDate: true,
      visits: {
        where: { OR: [{ weightGrams: { not: null } }, { heightMm: { not: null } }, { headMm: { not: null } }] },
        orderBy: { openedAt: "asc" },
        select: { openedAt: true, weightGrams: true, heightMm: true, headMm: true },
      },
    },
  });
  if (!child) return null;
  return {
    sex: child.sex,
    birthDate: dayOf(child.birthDate),
    measurements: child.visits.map(({ openedAt, ...m }) => ({ on: clinicDay(openedAt), ...m })),
  };
}
