// The doctor's visit screen (plan B2): read a visit, mark it, record today's weight and the follow-up date, and
// write comments that lock after 24 hours (docs/rules/visits.md 3-5).
import { Router } from "express";
import {
  addCommentRequestSchema,
  correctDiagnosisRequestSchema,
  editCommentRequestSchema,
  updateVisitRequestSchema,
  type ChildVisits,
  type VisitDetail,
} from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { clinicToday } from "../lib/days.ts";
import { idParam, notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { findVisitDetail, listChildVisits } from "../lib/queries/visits.ts";
import { addComment, callIn, correctDiagnosis, editComment, finishVisit, updateVisit } from "../lib/visits/edit.ts";

export const visitsRouter = Router();

visitsRouter.get("/children/:id/visits", ...requireCapability("visit.readClinical"), async (req, res) => {
  ok<ChildVisits>(res, await listChildVisits(idParam(req)));
});

visitsRouter.get("/visits/:id", ...requireCapability("visit.readClinical"), async (req, res) => {
  const now = new Date();
  const visit = await findVisitDetail(idParam(req), now, clinicToday(now));
  if (!visit) throw notFound("Visit");
  ok<VisitDetail>(res, visit);
});

visitsRouter.patch("/visits/:id", ...requireCapability("visit.writeClinical"), async (req, res) => {
  await updateVisit(idParam(req), parseOr400(updateVisitRequestSchema, req.body), new Date());
  noContent(res);
});

visitsRouter.post(
  "/visits/:id/diagnosis-corrections",
  ...requireCapability("visit.writeClinical"),
  async (req, res) => {
    const { body } = parseOr400(correctDiagnosisRequestSchema, req.body);
    ok(res, { id: await correctDiagnosis(authOf(res).userId, idParam(req), body, new Date()) }, 201);
  },
);

/** The doctor calls the child in from the queue: waiting becomes in room (visits.md 10). Repeating is harmless. */
visitsRouter.post("/visits/:id/call-in", ...requireCapability("visit.writeClinical"), async (req, res) => {
  await callIn(idParam(req), new Date());
  noContent(res);
});

/** Finish visit: the child is seen and the desk shows the bill is ready (visits.md 11). Repeating is harmless. */
visitsRouter.post("/visits/:id/finish", ...requireCapability("visit.writeClinical"), async (req, res) => {
  await finishVisit(idParam(req), new Date());
  noContent(res);
});

visitsRouter.post("/visits/:id/comments", ...requireCapability("visit.writeClinical"), async (req, res) => {
  const body = parseOr400(addCommentRequestSchema, req.body);
  ok(res, { id: await addComment(authOf(res).userId, idParam(req), body) }, 201);
});

visitsRouter.patch("/comments/:id", ...requireCapability("visit.writeClinical"), async (req, res) => {
  const body = parseOr400(editCommentRequestSchema, req.body);
  await editComment(authOf(res).userId, idParam(req), body, new Date());
  noContent(res);
});
