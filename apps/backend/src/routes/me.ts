import { Router } from "express";
import { updateMeRequestSchema, type DueSoon, type SessionUser } from "@pedo/shared";
import { authOf, requireAuth } from "../lib/auth/require-auth.ts";
import { db } from "../lib/db.ts";
import { clinicToday } from "../lib/days.ts";
import { notFound, parseOr400 } from "../lib/http/helpers.ts";
import { ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { findSessionUser, sessionUserSelect } from "../lib/queries/users.ts";
import { listDueSoon } from "../lib/queries/vaccines.ts";

export const meRouter = Router();

meRouter.get("/me", requireAuth, async (_req, res) => {
  const user = await findSessionUser(authOf(res).userId);
  if (!user) throw notFound("User");
  ok<SessionUser>(res, user);
});

/** The screen language, also the default print language for a guardian (visits.md 9). A one-row write. */
meRouter.patch("/me", requireAuth, async (req, res) => {
  const body = parseOr400(updateMeRequestSchema, req.body);
  const user = await db().user.update({
    where: { id: authOf(res).userId },
    data: { language: body.language },
    select: sessionUserSelect,
  });
  ok<SessionUser>(res, user);
});

meRouter.get("/me/due-soon", ...requireCapability("reminder.dueSoon"), async (_req, res) => {
  ok<DueSoon>(res, await listDueSoon(authOf(res), clinicToday()));
});
