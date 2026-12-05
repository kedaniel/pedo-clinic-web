import { Router } from "express";
import type { Health } from "@pedo/shared";
import { ok } from "../lib/http/respond.ts";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  ok<Health>(res, { status: "ok", time: new Date().toISOString() });
});
