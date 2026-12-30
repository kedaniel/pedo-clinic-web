// The doctor's reads of visits: one visit with every comment, and a child's visit list (visits.md 3-5).
import { lastPaidVisitDay, type ChildVisits, type VisitDetail } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";
import { clinicDay } from "../days.ts";
import { doseLineOf, prescriptionLineSelect } from "./prescription-line.ts";
import { editableUntil, isEditable } from "../visits/window.ts";

const named = { select: { nameAr: true, nameEn: true } } as const;

/** Earlier visits of the child: the last weight and the last paid visit before this one. */
async function history(childId: number, before: Date) {
  const rows = await db().visit.findMany({
    where: { childId, openedAt: { lt: before } },
    orderBy: { openedAt: "asc" },
    select: { openedAt: true, kind: true, weightGrams: true },
  });
  const weighed = rows.filter((r) => r.weightGrams !== null).at(-1);
  return {
    lastWeight: weighed ? { grams: weighed.weightGrams!, on: clinicDay(weighed.openedAt) } : null,
    lastPaidVisitOn: lastPaidVisitDay(rows.map((r) => ({ day: clinicDay(r.openedAt), kind: r.kind }))),
  };
}

const detailSelect = {
  id: true,
  childId: true,
  openedAt: true,
  kind: true,
  weightGrams: true,
  heightMm: true,
  headMm: true,
  followUpOn: true,
  finishedAt: true,
  diagnosis: true,
  diagnosisCorrections: {
    orderBy: { id: "asc" },
    select: { id: true, body: true, createdAt: true, author: { select: { name: true } } },
  },
  branch: named,
  visitType: named,
  comments: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      body: true,
      visibility: true,
      createdAt: true,
      correctsId: true,
      author: { select: { name: true } },
      _count: { select: { revisions: true } },
    },
  },
} as const satisfies Prisma.VisitSelect;

export async function findVisitDetail(id: number, now: Date, today: string): Promise<VisitDetail | null> {
  const row = await db().visit.findUnique({
    where: { id },
    select: detailSelect,
  });
  if (!row) return null;
  const { openedAt, followUpOn, finishedAt, comments, diagnosisCorrections, ...rest } = row;
  return {
    ...rest,
    today,
    on: clinicDay(openedAt),
    openedAt: openedAt.toISOString(),
    editable: isEditable(openedAt, now),
    finished: finishedAt !== null,
    followUpOn: followUpOn ? followUpOn.toISOString().slice(0, 10) : null,
    ...(await history(row.childId, openedAt)),
    diagnosisCorrections: diagnosisCorrections.map(({ createdAt, author, ...c }) => ({
      ...c,
      createdAt: createdAt.toISOString(),
      author: author?.name ?? null,
    })),
    comments: comments.map(({ createdAt, author, _count, ...c }) => ({
      ...c,
      createdAt: createdAt.toISOString(),
      editableUntil: editableUntil(createdAt).toISOString(),
      editable: isEditable(createdAt, now),
      author: author?.name ?? null,
      revisions: _count.revisions,
    })),
  };
}

export async function listChildVisits(childId: number): Promise<ChildVisits> {
  const rows = await db().visit.findMany({
    where: { childId },
    orderBy: { openedAt: "desc" },
    take: 100,
    select: {
      id: true,
      openedAt: true,
      kind: true,
      branch: named,
      diagnosis: true,
      diagnosisCorrections: { orderBy: { id: "desc" }, take: 1, select: { body: true } },
      documents: {
        where: { kind: "PRESCRIPTION", replacedBy: { is: null } },
        orderBy: { id: "asc" },
        select: { items: { orderBy: { position: "asc" }, select: { id: true, ...prescriptionLineSelect } } },
      },
      _count: { select: { comments: true } },
    },
  });
  return {
    visits: rows.map((r) => ({
      id: r.id,
      on: clinicDay(r.openedAt),
      kind: r.kind,
      branch: r.branch,
      comments: r._count.comments,
      diagnosis: r.diagnosisCorrections[0]?.body ?? r.diagnosis,
      diagnosisCorrected: r.diagnosisCorrections.length > 0,
      medicines: r.documents
        .flatMap((d) => d.items)
        .map((i) => ({
          id: i.id,
          tradeName: i.medicine.tradeName,
          strength: i.medicine.strength,
          dose: doseLineOf(i),
          instructions: i.instructions,
        })),
    })),
  };
}
