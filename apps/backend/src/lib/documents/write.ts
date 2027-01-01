// The doctor writes prescriptions and school reports (visits.md 6-7, medicines.md 3-6). A document is editable
// for 24 hours; after that a new one replaces it and the old one stays as "replaced". A prescription line over a
// maximum dose or matching an allergy is saved only with the doctor's acknowledgement, kept with its time.
import {
  checkDose,
  doseUnitOf,
  ErrorCode,
  matchesAllergy,
  mgOfAmount,
  type DocumentRequest,
  type MedicineFormKind as MedicineForm,
} from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { isEditable } from "../visits/window.ts";

type Tx = Prisma.TransactionClient;
type Prescription = Extract<DocumentRequest, { kind: "PRESCRIPTION" }>;

const conflict = (message: string) => new ApiError(ErrorCode.CONFLICT, message);

type MedicineRow = Prisma.MedicineGetPayload<object>;

/** The mg the amount gives: the server works it out from the strength, never trusting the client (medicines.md 11). */
function doseMgOf(med: MedicineRow, form: MedicineForm, amount: number | null, index: number): number | null {
  if (doseUnitOf(form) === null) {
    if (amount !== null) throw conflict(`Line ${index + 1}: a fixed-dose medicine takes no amount.`);
    return null;
  }
  if (amount === null) throw conflict(`Line ${index + 1}: enter the dose.`);
  const n = (d: Prisma.Decimal | null) => (d === null ? null : d.toNumber());
  const mg = mgOfAmount(
    {
      form,
      strengthMg: n(med.strengthMg),
      strengthMl: n(med.strengthMl),
      dropsPerMl: med.dropsPerMl,
      dosePerKgDayMg: n(med.dosePerKgDayMg),
      maxSingleDoseMg: n(med.maxSingleDoseMg),
      maxDailyDoseMg: n(med.maxDailyDoseMg),
    },
    amount,
  );
  if (mg === null) throw conflict(`Line ${index + 1}: complete this medicine on the Medicines page first.`);
  return mg;
}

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
    if (!med.form) throw conflict(`Line ${index + 1}: complete this medicine on the Medicines page first.`);
    const allergy = matchesAllergy({ id: med.id, groupId: med.groupId }, allergies);
    if (allergy && !item.acknowledgeAllergy) throw conflict(`Line ${index + 1}: acknowledge the allergy warning.`);
    const doseMg = doseMgOf(med, med.form, item.doseAmount, index);
    const limits = {
      maxSingleDoseMg: med.maxSingleDoseMg?.toNumber() ?? null,
      maxDailyDoseMg: med.maxDailyDoseMg?.toNumber() ?? null,
      timesPerDay: item.dosesPerDay,
    };
    const over = doseMg !== null && checkDose(doseMg, limits).warnings.length > 0;
    if (over && !item.acknowledgeMaxDose) throw conflict(`Line ${index + 1}: acknowledge the maximum dose warning.`);
    return {
      position: index + 1,
      medicineId: med.id,
      doseMg,
      suggestedDoseMg: item.suggestedDoseMg,
      doseAmount: item.doseAmount,
      doseUnit: doseUnitOf(med.form),
      dosesPerDay: item.dosesPerDay,
      durationKind: item.durationKind,
      durationDays: item.durationDays,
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

/** Checks the document being replaced. The family already has a sent one, so its replacement goes to them at once. */
async function replacementSentAt(tx: Tx, visitId: number, req: DocumentRequest, now: Date): Promise<Date | null> {
  if (!req.replacesId) return null;
  const old = await tx.document.findFirst({
    where: { id: req.replacesId, visitId },
    select: { kind: true, createdAt: true, sentAt: true, replacedBy: { select: { id: true } } },
  });
  if (!old) throw notFound("Document");
  if (old.kind !== req.kind) throw conflict("A replacement must be the same kind of document.");
  if (old.replacedBy) throw conflict("This document was already replaced.");
  if (isEditable(old.createdAt, now)) throw conflict("This document can still be edited; edit it instead.");
  return old.sentAt ? now : null;
}

export async function createDocument(userId: number, visitId: number, req: DocumentRequest, now: Date) {
  return db().$transaction(async (tx) => {
    const visit = await tx.visit.findUnique({ where: { id: visitId }, select: { childId: true } });
    if (!visit) throw notFound("Visit");
    const sentAt = await replacementSentAt(tx, visitId, req, now);
    const items = req.kind === "PRESCRIPTION" ? await itemRows(tx, visit.childId, req, now) : [];
    const doc = await tx.document.create({
      data: {
        visitId,
        authorId: userId,
        replacesId: req.replacesId ?? null,
        sentAt,
        ...fields(req),
        items: { create: items },
      },
      select: { id: true },
    });
    return doc.id;
  });
}

/** Shows the document to every guardian of the child (visits.md 15). Sending twice keeps the first time. */
export async function sendDocument(id: number, now: Date) {
  const doc = await db().document.findUnique({ where: { id }, select: { replacedBy: { select: { id: true } } } });
  if (!doc) throw notFound("Document");
  if (doc.replacedBy) throw conflict("This document was replaced; send the new one.");
  await db().document.updateMany({ where: { id, sentAt: null }, data: { sentAt: now } });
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
