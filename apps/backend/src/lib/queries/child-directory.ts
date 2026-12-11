// The staff Children page (Karen, 2026-12-11): every child A to Z with search, and the children seen today and
// recently. Name, age and branch only, so the receptionist's list carries nothing clinical (roles.md 2).
import { addDays, type ChildDirectory, type RecentChildren } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { clinicDay, clinicDayRange, dayOf } from "../days.ts";
import { db } from "../db.ts";
import { childScope } from "../permissions/scope.ts";
import { searchWhere } from "./children.ts";

const PAGE = 50;
const RECENT_DAYS = 14;

const lineSelect = {
  id: true,
  nameAr: true,
  nameEn: true,
  birthDate: true,
  avatar: true,
  colour: true,
  branch: { select: { id: true, code: true, nameAr: true, nameEn: true } },
} as const;

export async function childDirectory(
  auth: AuthContext,
  text: string,
  skip: number,
): Promise<Omit<ChildDirectory, "today">> {
  const rows = await db().child.findMany({
    where: { AND: [childScope(auth), searchWhere(text)] },
    select: lineSelect,
    orderBy: [{ nameAr: "asc" }, { id: "asc" }],
    skip,
    take: PAGE + 1,
  });
  return {
    children: rows.slice(0, PAGE).map((r) => ({ ...r, birthDate: dayOf(r.birthDate) })),
    more: rows.length > PAGE,
  };
}

/** Children with a visit in the last two weeks, each once, by their latest visit (today's first). At most 30. */
export async function recentChildren(auth: AuthContext, today: string): Promise<RecentChildren["children"]> {
  const { from } = clinicDayRange(addDays(today, -RECENT_DAYS));
  const visits = await db().visit.findMany({
    where: { openedAt: { gte: from }, child: childScope(auth) },
    orderBy: { openedAt: "desc" },
    select: { openedAt: true, child: { select: lineSelect } },
    take: 300,
  });
  const seen = new Map<number, RecentChildren["children"][number]>();
  for (const v of visits) {
    if (seen.has(v.child.id)) continue;
    seen.set(v.child.id, { ...v.child, birthDate: dayOf(v.child.birthDate), lastVisitOn: clinicDay(v.openedAt) });
  }
  return [...seen.values()].slice(0, 30);
}
