import { Router } from "express";
import {
  documentRequestSchema,
  letterheadSchema,
  type Letterhead,
  type PrintableDocument,
  type VisitDocuments,
} from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { clinicToday } from "../lib/days.ts";
import { createDocument, sendDocument, updateDocument } from "../lib/documents/write.ts";
import { readLetterhead, saveLetterhead } from "../lib/documents/letterhead.ts";
import { idParam, notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { findVisitDocuments } from "../lib/queries/documents.ts";
import { findPrintableDocument } from "../lib/queries/shared-visits.ts";

export const documentsRouter = Router();

/** A final prescription or school report, to read or print (docs/rules/visits.md 6-9). Guardians: their own. */
documentsRouter.get("/documents/:id", ...requireCapability("document.print"), async (req, res) => {
  const doc = await findPrintableDocument(authOf(res), idParam(req));
  if (!doc) throw notFound("Document");
  ok<PrintableDocument>(res, doc);
});

/** Every document of a visit with the dose detail, for the doctor (plan B4). */
documentsRouter.get("/visits/:id/documents", ...requireCapability("visit.readClinical"), async (req, res) => {
  const now = new Date();
  const docs = await findVisitDocuments(idParam(req), now, clinicToday(now));
  if (!docs) throw notFound("Visit");
  ok<VisitDocuments>(res, docs);
});

documentsRouter.post("/visits/:id/documents", ...requireCapability("visit.writeClinical"), async (req, res) => {
  const body = parseOr400(documentRequestSchema, req.body);
  ok(res, { id: await createDocument(authOf(res).userId, idParam(req), body, new Date()) }, 201);
});

documentsRouter.put("/documents/:id", ...requireCapability("visit.writeClinical"), async (req, res) => {
  await updateDocument(idParam(req), parseOr400(documentRequestSchema, req.body), new Date());
  noContent(res);
});

/** Send: from now on the family sees it (visits.md 15). */
documentsRouter.post("/documents/:id/send", ...requireCapability("visit.writeClinical"), async (req, res) => {
  await sendDocument(idParam(req), new Date());
  noContent(res);
});

documentsRouter.get("/letterhead", ...requireCapability("document.print"), async (_req, res) => {
  ok<{ letterhead: Letterhead | null }>(res, { letterhead: await readLetterhead() });
});

documentsRouter.put("/letterhead", ...requireCapability("letterhead.edit"), async (req, res) => {
  await saveLetterhead(authOf(res).userId, parseOr400(letterheadSchema, req.body));
  noContent(res);
});
