// A guardian's view of her child's visits: shared comments and final documents only (docs/rules/visits.md 4-7).
// Doctor-only comments, replaced documents and dose calculations never leave the database for her.
import type { DoseLine, PrintableDocument, SharedVisits } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { clinicDay, dayOf } from "../days.ts";
import { childScope } from "../permissions/scope.ts";

const finalDocument = { replacedBy: { is: null } } as const;

export async function listSharedVisits(auth: AuthContext, childId: number): Promise<SharedVisits> {
  const rows = await db().visit.findMany({
    where: { childId, child: childScope(auth) },
    orderBy: { openedAt: "desc" },
    take: 100,
    select: {
      id: true,
      openedAt: true,
      branch: { select: { nameAr: true, nameEn: true } },
      comments: {
        where: { visibility: "SHARED" },
        orderBy: { createdAt: "asc" },
        select: { id: true, body: true, createdAt: true },
      },
      documents: {
        where: finalDocument,
        orderBy: { id: "asc" },
        select: { id: true, kind: true, language: true, createdAt: true },
      },
    },
  });
  return {
    visits: rows.map((v) => ({
      id: v.id,
      on: clinicDay(v.openedAt),
      branch: v.branch,
      comments: v.comments.map((c) => ({ id: c.id, body: c.body, on: clinicDay(c.createdAt) })),
      documents: v.documents.map((d) => ({
        id: d.id,
        kind: d.kind,
        language: d.language,
        issuedOn: clinicDay(d.createdAt),
      })),
    })),
  };
}

const itemSelect = {
  position: true,
  instructions: true,
  doseAmount: true,
  doseUnit: true,
  dosesPerDay: true,
  durationKind: true,
  durationDays: true,
  medicine: { select: { tradeName: true, strength: true, fixedDose: true } },
} as const;

type ItemRow = {
  doseAmount: { toNumber(): number } | null;
  doseUnit: DoseLine["unit"];
  dosesPerDay: number | null;
  durationKind: DoseLine["durationKind"] | null;
  durationDays: number | null;
  medicine: { fixedDose: string | null };
};

/** The printed dose line; null on lines written before 2026-12-12, whose instructions are the whole line. */
function doseOf(i: ItemRow): DoseLine | null {
  if (i.dosesPerDay === null || i.durationKind === null) return null;
  return {
    amount: i.doseAmount === null ? null : i.doseAmount.toNumber(),
    unit: i.doseUnit,
    fixedDose: i.doseAmount === null ? i.medicine.fixedDose : null,
    timesPerDay: i.dosesPerDay,
    durationKind: i.durationKind,
    durationDays: i.durationDays,
  };
}

/** A final document of a child in scope, ready to print: the medicines and the dose line, never the mg or the calculation. */
export async function findPrintableDocument(auth: AuthContext, id: number): Promise<PrintableDocument | null> {
  const row = await db().document.findFirst({
    where: { id, ...finalDocument, visit: { child: childScope(auth) } },
    select: {
      id: true,
      kind: true,
      language: true,
      createdAt: true,
      reportText: true,
      notes: true,
      visit: {
        select: {
          child: { select: { nameAr: true, nameEn: true, birthDate: true } },
          branch: { select: { nameAr: true, nameEn: true, addressAr: true, addressEn: true } },
        },
      },
      items: {
        orderBy: { position: "asc" },
        select: itemSelect,
      },
    },
  });
  if (!row) return null;
  const { child, branch } = row.visit;
  return {
    id: row.id,
    kind: row.kind,
    language: row.language,
    issuedOn: clinicDay(row.createdAt),
    child: { ...child, birthDate: dayOf(child.birthDate) },
    branch,
    reportText: row.reportText,
    notes: row.notes,
    items: row.items.map((i) => ({
      position: i.position,
      instructions: i.instructions,
      tradeName: i.medicine.tradeName,
      strength: i.medicine.strength,
      dose: doseOf(i),
    })),
  };
}
