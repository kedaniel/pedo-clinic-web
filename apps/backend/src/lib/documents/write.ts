// The doctor writes prescriptions and school reports (visits.md 6-7, medicines.md 3-6). A document is editable
// for 24 hours; after that a new one replaces it and the old one stays as "replaced". A prescription line over a
// maximum dose or matching an allergy is saved only with the doctor's acknowledgement, kept with its time.
import { checkDose, ErrorCode, matchesAllergy, type DocumentRequest } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { isEditable } from "../visits/window.ts";

type Tx = Prisma.TransactionClient;
type Prescription = Extract<DocumentRequest, { kind: "PRESCRIPTION" }>;

const conflict = (message: string) => new ApiError(ErrorCode.CONFLICT, message);

/** The prescription lines as rows, refusing any line whose warning was not acknowledged. */
async function itemRows(tx: Tx, childId: number, req: Prescription, now: Date) {
  const ids = [...new Set(req.items.map((i) => i.medicineId))];
  const medicines = await tx.medicine.findMany({ where: { id: { in: ids } } });
  const allergies = (
    await tx.allergy.findMany({
      where: { childId, kind: "MEDICINE" },
      select: { medicineId: true, medicine: { select: { groupId: true } } },
    })
  ).map((a) => ({ medicineId: a.medicineId!, groupId: a.medicine!.groupId }));
  return req.items.map((item, index) => {
    const med = medicines.find((m) => m.id === item.medicineId);
    if (!med) throw notFound("Medicine");
    const allergy = matchesAllergy({ id: med.id, groupId: med.groupId }, allergies);
    if (allergy && !item.acknowledgeAllergy) throw conflict(`Line ${index + 1}: acknowledge the allergy warning.`);
    const limits = {
      maxSingleDoseMg: med.maxSingleDoseMg?.toNumber() ?? null,
      maxDailyDoseMg: med.maxDailyDoseMg?.toNumber() ?? null,
      dosesPerDay: item.dosesPerDay,
    };
    const over = item.doseMg !== null && checkDose(item.doseMg, limits).warnings.length > 0;
    if (over && !item.acknowledgeMaxDose) throw conflict(`Line ${index + 1}: acknowledge the maximum dose warning.`);
    return {
      position: index + 1,
      medicineId: med.id,
      doseMg: item.doseMg,
      suggestedDoseMg: item.suggestedDoseMg,
      instructions: item.instructions,
      maxDoseAckAt: over ? now : null,
      allergyAckAt: allergy ? now : null,
    };
  });
}

function fields(req: DocumentRequest) {
  return {
    kind: req.kind,
    language: req.language,
    notes: req.notes,
    reportText: req.kind === "SCHOOL_REPORT" ? req.reportText : null,
  };
}

async function checkReplacement(tx: Tx, visitId: number, req: DocumentRequest, now: Date) {
  if (!req.replacesId) return;
  const old = await tx.document.findFirst({
    where: { id: req.replacesId, visitId },
    select: { kind: true, createdAt: true, replacedBy: { select: { id: true } } },
  });
  if (!old) throw notFound("Document");
  if (old.kind !== req.kind) throw conflict("A replacement must be the same kind of document.");
  if (old.replacedBy) throw conflict("This document was already replaced.");
  if (isEditable(old.createdAt, now)) throw conflict("This document can still be edited; edit it instead.");
}

export async function createDocument(userId: number, visitId: number, req: DocumentRequest, now: Date) {
  return db().$transaction(async (tx) => {
    const visit = await tx.visit.findUnique({ where: { id: visitId }, select: { childId: true } });
    if (!visit) throw notFound("Visit");
    await checkReplacement(tx, visitId, req, now);
    const items = req.kind === "PRESCRIPTION" ? await itemRows(tx, visit.childId, req, now) : [];
    const doc = await tx.document.create({
      data: { visitId, authorId: userId, replacesId: req.replacesId ?? null, ...fields(req), items: { create: items } },
      select: { id: true },
    });
    return doc.id;
  });
}

export async function updateDocument(id: number, req: DocumentRequest, now: Date) {
  await db().$transaction(async (tx) => {
    const doc = await tx.document.findUnique({
      where: { id },
      select: {
        kind: true,
        createdAt: true,
        replacesId: true,
        visit: { select: { childId: true } },
        replacedBy: { select: { id: true } },
      },
    });
    if (!doc) throw notFound("Document");
    if (doc.replacedBy || !isEditable(doc.createdAt, now))
      throw conflict("This document is locked; issue a replacement.");
    if (doc.kind !== req.kind) throw conflict("The kind of a document cannot change.");
    const items = req.kind === "PRESCRIPTION" ? await itemRows(tx, doc.visit.childId, req, now) : [];
    await tx.prescriptionItem.deleteMany({ where: { documentId: id } });
    await tx.document.update({ where: { id }, data: { ...fields(req), items: { create: items } } });
  });
}
