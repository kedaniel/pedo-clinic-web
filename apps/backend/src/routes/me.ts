import { Router } from "express";
import type { SessionUser } from "@pedo/shared";
import { authOf, requireAuth } from "../lib/auth/require-auth.ts";
import { notFound } from "../lib/http/helpers.ts";
import { ok } from "../lib/http/respond.ts";
import { findSessionUser } from "../lib/queries/users.ts";

export const meRouter = Router();

meRouter.get("/me", requireAuth, async (_req, res) => {
  const user = await findSessionUser(authOf(res).userId);
  if (!user) throw notFound("User");
  ok<SessionUser>(res, user);
});
