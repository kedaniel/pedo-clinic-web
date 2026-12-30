// The doctor's view of a visit's documents: every version (final and replaced), with the dose detail that
// guardians never see (visits.md 6-7), plus what the prescription form needs to suggest and warn.
import type { VisitDocuments } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";
import { clinicDay } from "../days.ts";
import { isEditable } from "../visits/window.ts";

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

async function familyLanguage(childId: number): Promise<"AR" | "EN"> {
  const links = await db().guardianChild.findMany({
    where: { childId, guardian: { closedAt: null } },
    select: { relationship: true, guardian: { select: { language: true } } },
  });
  const mother = links.find((l) => l.relationship === "MOTHER") ?? links[0];
  return mother?.guardian.language ?? "AR";
}

async function weightFor(visit: { childId: number; openedAt: Date; weightGrams: number | null }) {
  if (visit.weightGrams) return { grams: visit.weightGrams, on: clinicDay(visit.openedAt) };
  const earlier = await db().visit.findFirst({
    where: { childId: visit.childId, openedAt: { lt: visit.openedAt }, weightGrams: { not: null } },
    orderBy: { openedAt: "desc" },
    select: { weightGrams: true, openedAt: true },
  });
  return earlier ? { grams: earlier.weightGrams!, on: clinicDay(earlier.openedAt) } : null;
}

type ItemRow = Prisma.PrescriptionItemGetPayload<{
  include: { medicine: { select: { tradeName: true; strength: true; fixedDose: true } } };
}>;

/** One line with the dose detail guardians never see (visits.md 6). */
function itemOf(i: ItemRow): VisitDocuments["documents"][number]["items"][number] {
  return {
    position: i.position,
    medicineId: i.medicineId,
    tradeName: i.medicine.tradeName,
    strength: i.medicine.strength,
    doseMg: num(i.doseMg),
    suggestedDoseMg: num(i.suggestedDoseMg),
    doseAmount: num(i.doseAmount),
    doseUnit: i.doseUnit,
    fixedDose: i.doseAmount === null ? i.medicine.fixedDose : null,
    dosesPerDay: i.dosesPerDay,
    durationKind: i.durationKind,
    durationDays: i.durationDays,
    instructions: i.instructions,
    maxDoseAcknowledged: i.maxDoseAckAt !== null,
    allergyAcknowledged: i.allergyAckAt !== null,
  };
}

export async function findVisitDocuments(visitId: number, now: Date, today: string): Promise<VisitDocuments | null> {
  const visit = await db().visit.findUnique({
    where: { id: visitId },
    select: { childId: true, openedAt: true, weightGrams: true },
  });
  if (!visit) return null;
  const [docs, allergies] = await Promise.all([
    db().document.findMany({
      where: { visitId },
      orderBy: { id: "asc" },
      include: {
        replacedBy: { select: { id: true } },
        items: {
          orderBy: { position: "asc" },
          include: { medicine: { select: { tradeName: true, strength: true, fixedDose: true } } },
        },
      },
    }),
    db().allergy.findMany({
      where: { childId: visit.childId, kind: "MEDICINE" },
      select: { medicineId: true, medicine: { select: { group: { select: { name: true } } } } },
    }),
  ]);
  return {
    today,
    defaultLanguage: await familyLanguage(visit.childId),
    weight: await weightFor(visit),
    medicineAllergies: allergies.map((a) => ({ medicineId: a.medicineId!, group: a.medicine!.group.name })),
    documents: docs.map((d) => ({
      id: d.id,
      kind: d.kind,
      language: d.language,
      issuedOn: clinicDay(d.createdAt),
      createdAt: d.createdAt.toISOString(),
      editable: isEditable(d.createdAt, now) && !d.replacedBy,
      replacesId: d.replacesId,
      replacedById: d.replacedBy?.id ?? null,
      sentAt: d.sentAt?.toISOString() ?? null,
      reportText: d.reportText,
      notes: d.notes,
      items: d.items.map(itemOf),
    })),
  };
}
