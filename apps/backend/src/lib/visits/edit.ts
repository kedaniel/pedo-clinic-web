// The doctor's writes on a visit (visits.md 3-5, finance.md 1). Comments are editable for 24 hours and every
// edit keeps the previous text and visibility with who and when; after that a fix is a correction comment.
// A doctor-only comment may become shared, never the reverse.
import {
  ErrorCode,
  isFreeFollowUp,
  lastPaidVisitDay,
  type AddCommentRequest,
  type EditCommentRequest,
  type UpdateVisitRequest,
} from "@pedo/shared";
import { db } from "../db.ts";
import { clinicDay, dateOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { isEditable } from "./window.ts";

const locked = (what: string) => new ApiError(ErrorCode.CONFLICT, `${what} is locked after 24 hours.`);
const invalid = (message: string) => new ApiError(ErrorCode.VALIDATION_FAILED, message);

/** Whether a visit is paid: a new visit, or a follow-up outside the free window of the paid visit before it. */
export async function isPaid(childId: number, openedAt: Date, kind: "NEW" | "FOLLOW_UP"): Promise<boolean> {
  if (kind === "NEW") return true;
  const earlier = await db().visit.findMany({
    where: { childId, openedAt: { lt: openedAt } },
    orderBy: { openedAt: "asc" },
    select: { openedAt: true, kind: true },
  });
  const lastPaid = lastPaidVisitDay(earlier.map((v) => ({ day: clinicDay(v.openedAt), kind: v.kind })));
  return !isFreeFollowUp(lastPaid, clinicDay(openedAt));
}

/** Stamps the first call-in; a second tap keeps the first time (visits.md 10). */
export async function callIn(id: number, now: Date): Promise<void> {
  if (!(await db().visit.count({ where: { id } }))) throw notFound("Visit");
  await db().visit.updateMany({ where: { id, calledInAt: null }, data: { calledInAt: now } });
}

/** Finish visit (visits.md 11): the child is seen. Also counts as called in; a second tap keeps the first time. */
export async function finishVisit(id: number, now: Date): Promise<void> {
  if (!(await db().visit.count({ where: { id } }))) throw notFound("Visit");
  await db().visit.updateMany({ where: { id, calledInAt: null }, data: { calledInAt: now } });
  await db().visit.updateMany({ where: { id, finishedAt: null }, data: { finishedAt: now } });
}

export async function updateVisit(id: number, body: UpdateVisitRequest, now: Date): Promise<void> {
  const visit = await db().visit.findUnique({
    where: { id },
    select: { childId: true, openedAt: true, kind: true, followUpOn: true },
  });
  if (!visit) throw notFound("Visit");
  if (!isEditable(visit.openedAt, now)) throw locked("This visit");
  const kind = body.kind ?? visit.kind;
  const followUpOn = body.followUpOn === undefined ? visit.followUpOn : body.followUpOn;
  if (followUpOn) {
    if (!kind) throw invalid("followUpOn: mark the visit new or follow-up first.");
    if (!(await isPaid(visit.childId, visit.openedAt, kind))) {
      throw invalid("followUpOn: only a paid visit sets a follow-up (finance.md 1).");
    }
    const date = typeof followUpOn === "string" ? followUpOn : followUpOn.toISOString().slice(0, 10);
    if (date <= clinicDay(visit.openedAt)) throw invalid("followUpOn: must be after the visit.");
  }
  await db().visit.update({
    where: { id },
    data: {
      kind: body.kind,
      weightGrams: body.weightGrams,
      heightMm: body.heightMm,
      headMm: body.headMm,
      diagnosis: body.diagnosis,
      followUpOn: body.followUpOn === undefined ? undefined : body.followUpOn && dateOf(body.followUpOn),
    },
  });
}

/** A fix after the 24 hours (visits.md 14); until then the diagnosis itself is edited. */
export async function correctDiagnosis(userId: number, visitId: number, body: string, now: Date): Promise<number> {
  const visit = await db().visit.findUnique({ where: { id: visitId }, select: { openedAt: true } });
  if (!visit) throw notFound("Visit");
  if (isEditable(visit.openedAt, now)) {
    throw new ApiError(ErrorCode.CONFLICT, "The diagnosis can still be edited; edit it instead.");
  }
  const data = { visitId, body, authorId: userId };
  return (await db().diagnosisCorrection.create({ data, select: { id: true } })).id;
}

export async function addComment(userId: number, visitId: number, body: AddCommentRequest): Promise<number> {
  if ((await db().visit.count({ where: { id: visitId } })) === 0) throw notFound("Visit");
  if (body.correctsId) {
    const target = await db().visitComment.count({ where: { id: body.correctsId, visitId } });
    if (!target) throw notFound("Comment");
  }
  const row = await db().visitComment.create({
    data: { visitId, body: body.body, visibility: body.visibility, correctsId: body.correctsId, authorId: userId },
    select: { id: true },
  });
  return row.id;
}

export async function editComment(userId: number, id: number, body: EditCommentRequest, now: Date): Promise<void> {
  const comment = await db().visitComment.findUnique({
    where: { id },
    select: { body: true, visibility: true, createdAt: true },
  });
  if (!comment) throw notFound("Comment");
  if (!isEditable(comment.createdAt, now)) throw locked("This comment");
  if (comment.visibility === "SHARED" && body.visibility === "DOCTOR_ONLY") {
    throw new ApiError(ErrorCode.CONFLICT, "A shared comment cannot go back to doctor-only.");
  }
  const next = { body: body.body ?? comment.body, visibility: body.visibility ?? comment.visibility };
  if (next.body === comment.body && next.visibility === comment.visibility) return;
  await db().$transaction([
    db().visitCommentRevision.create({
      data: { commentId: id, body: comment.body, visibility: comment.visibility, editedById: userId },
    }),
    db().visitComment.update({ where: { id }, data: next }),
  ]);
}
