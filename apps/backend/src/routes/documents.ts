import { Router } from "express";
import type { PrintableDocument } from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { idParam, notFound } from "../lib/http/helpers.ts";
import { ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { findPrintableDocument } from "../lib/queries/shared-visits.ts";

export const documentsRouter = Router();

/** A guardian's final prescription or school report, to read or print (docs/rules/visits.md 6-9). */
documentsRouter.get("/documents/:id", ...requireCapability("visit.readShared"), async (req, res) => {
  const doc = await findPrintableDocument(authOf(res), idParam(req));
  if (!doc) throw notFound("Document");
  ok<PrintableDocument>(res, doc);
});
