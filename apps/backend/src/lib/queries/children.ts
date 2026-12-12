// Reads of a child's own data. Scope (a guardian sees only her children) is in every `where`.
import { can, type ChildProfile, type ChildSummary } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { dayOf } from "../days.ts";
import { childScope } from "../permissions/scope.ts";

const summarySelect = {
  id: true,
  nameAr: true,
  nameEn: true,
  birthDate: true,
  sex: true,
  avatar: true,
  colour: true,
  branch: { select: { id: true, nameAr: true, nameEn: true, whatsappPhone: true } },
} as const satisfies Prisma.ChildSelect;

type SummaryRow = Prisma.ChildGetPayload<{ select: typeof summarySelect }>;

function toSummary(row: SummaryRow): ChildSummary {
  return { ...row, birthDate: dayOf(row.birthDate) };
}

/** Name (Arabic or English) or a guardian's mobile number containing the text. Staff search only. */
export function searchWhere(text: string): Prisma.ChildWhereInput {
  const q = text.trim();
  if (!q) return {};
  const digits = q.replace(/\D/g, "").replace(/^0/, "");
  return {
    OR: [
      { nameAr: { contains: q, mode: "insensitive" } },
      { nameEn: { contains: q, mode: "insensitive" } },
      ...(digits.length >= 4 ? [{ guardians: { some: { guardian: { phone: { contains: digits } } } } }] : []),
    ],
  };
}

/** The caller's children, youngest first, at most 100. Staff may narrow by a search text. */
export async function listChildren(auth: AuthContext, text = ""): Promise<ChildSummary[]> {
  const rows = await db().child.findMany({
    where: { AND: [childScope(auth), auth.role === "GUARDIAN" ? {} : searchWhere(text)] },
    select: summarySelect,
    orderBy: { birthDate: "desc" },
    take: 100,
  });
  return rows.map(toSummary);
}

async function medicalOf(childId: number) {
  const row = await db().child.findUniqueOrThrow({
    where: { id: childId },
    select: {
      allergies: {
        select: { id: true, kind: true, foodCode: true, otherFood: true, medicine: { select: { tradeName: true } } },
      },
      chronic: { select: { id: true, name: true } },
      foodsTried: { select: { foodCode: true, triedOn: true }, orderBy: { triedOn: "asc" } },
    },
  });
  return {
    allergies: row.allergies.map(({ medicine, ...a }) => ({ ...a, medicine: medicine?.tradeName ?? null })),
    chronic: row.chronic,
    foodsTried: row.foodsTried.map((f) => ({ foodCode: f.foodCode, triedOn: dayOf(f.triedOn) })),
  };
}

/** A child in the caller's scope, or null. Medical fields only for a caller who may read them (else null). */
export async function findChildProfile(auth: AuthContext, id: number, today: string): Promise<ChildProfile | null> {
  const row = await db().child.findFirst({ where: { id, ...childScope(auth) }, select: summarySelect });
  if (!row) return null;
  const medical = can(auth.role, "medical.read")
    ? await medicalOf(id)
    : { allergies: null, chronic: null, foodsTried: null };
  return { ...toSummary(row), today, ...medical };
}

/** Whether the child is in the caller's scope (for writes and nested reads). */
export async function childInScope(auth: AuthContext, id: number): Promise<boolean> {
  return (await db().child.count({ where: { id, ...childScope(auth) } })) > 0;
}
