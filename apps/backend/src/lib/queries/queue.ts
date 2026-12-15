// Today's queue: every visit opened on a clinic day, across all branches (roles.md 1). Staff only.
import type { Queue } from "@pedo/shared";
import { db } from "../db.ts";
import { clinicDayRange, dayOf } from "../days.ts";

export async function listQueue(day: string): Promise<Queue["visits"]> {
  const { from, to } = clinicDayRange(day);
  const rows = await db().visit.findMany({
    where: { openedAt: { gte: from, lt: to } },
    orderBy: { openedAt: "asc" },
    take: 200,
    select: {
      id: true,
      openedAt: true,
      kind: true,
      reason: true,
      reasonNote: true,
      calledInAt: true,
      finishedAt: true,
      branch: { select: { id: true, code: true, nameAr: true, nameEn: true } },
      visitType: { select: { nameAr: true, nameEn: true, urgent: true } },
      child: {
        select: {
          id: true,
          nameAr: true,
          nameEn: true,
          birthDate: true,
          sex: true,
          avatar: true,
          colour: true,
          _count: { select: { allergies: true } },
        },
      },
    },
  });
  return rows.map(({ openedAt, calledInAt, finishedAt, child: { _count, birthDate, ...child }, ...visit }) => ({
    ...visit,
    openedAt: openedAt.toISOString(),
    calledInAt: calledInAt?.toISOString() ?? null,
    finished: finishedAt !== null,
    child: { ...child, birthDate: dayOf(birthDate), allergyCount: _count.allergies },
  }));
}

/** Every branch, so the queue shows all branch chips even on a quiet day (Karen, 2026-12-12). */
export async function listBranches(): Promise<Queue["branches"]> {
  return db().branch.findMany({ select: { id: true, code: true, nameAr: true, nameEn: true }, orderBy: { id: "asc" } });
}
