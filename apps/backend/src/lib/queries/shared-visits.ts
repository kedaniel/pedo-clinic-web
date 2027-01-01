// A guardian's view of her child's visits: shared comments and final documents only (docs/rules/visits.md 4-7).
// Doctor-only comments, replaced documents and dose calculations never leave the database for her.
import type { PrintableDocument, SharedVisits } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { clinicDay, dayOf } from "../days.ts";
import { childScope } from "../permissions/scope.ts";
import { doseLineOf, prescriptionLineSelect } from "./prescription-line.ts";

const finalDocument = { replacedBy: { is: null } } as const;
/** What a guardian may see: final and sent by the doctor (visits.md 15). */
const sentDocument = { ...finalDocument, sentAt: { not: null } } as const;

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
        where: sentDocument,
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

/** A final document of a child in scope, ready to print (a guardian: only once sent): the medicines and the dose line, never the mg or the calculation. */
export async function findPrintableDocument(auth: AuthContext, id: number): Promise<PrintableDocument | null> {
  const row = await db().document.findFirst({
    where: { id, ...(auth.role === "GUARDIAN" ? sentDocument : finalDocument), visit: { child: childScope(auth) } },
    select: {
      id: true,
      kind: true,
      language: true,
      createdAt: true,
      reportText: true,
      notes: true,
      visit: {
        select: {
          weightGrams: true,
          heightMm: true,
          diagnosis: true,
          diagnosisCorrections: { orderBy: { id: "desc" }, take: 1, select: { body: true } },
          child: { select: { id: true, nameAr: true, nameEn: true, birthDate: true } },
          branch: { select: { nameAr: true, nameEn: true, addressAr: true, addressEn: true } },
        },
      },
      items: {
        orderBy: { position: "asc" },
        select: prescriptionLineSelect,
      },
    },
  });
  if (!row) return null;
  const { child, branch, weightGrams, heightMm, diagnosis, diagnosisCorrections } = row.visit;
  return {
    id: row.id,
    kind: row.kind,
    language: row.language,
    issuedOn: clinicDay(row.createdAt),
    child: { ...child, birthDate: dayOf(child.birthDate) },
    weightGrams,
    heightMm,
    diagnosis: row.kind === "PRESCRIPTION" ? (diagnosisCorrections[0]?.body ?? diagnosis) : null,
    branch,
    reportText: row.reportText,
    notes: row.notes,
    items: row.items.map((i) => ({
      position: i.position,
      instructions: i.instructions,
      tradeName: i.medicine.tradeName,
      strength: i.medicine.strength,
      form: i.medicine.form,
      dose: doseLineOf(i),
    })),
  };
}
