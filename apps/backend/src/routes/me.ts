import { Router } from "express";
import {
  emailRemindersRequestSchema,
  pushEndpointRequestSchema,
  pushSubscriptionRequestSchema,
  updateMeRequestSchema,
  type DueSoon,
  type ReminderSettings,
  type SessionUser,
} from "@pedo/shared";
import { authOf, requireAuth } from "../lib/auth/require-auth.ts";
import { db } from "../lib/db.ts";
import { clinicToday } from "../lib/days.ts";
import { notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { findSessionUser, sessionUserSelect } from "../lib/queries/users.ts";
import { listDueSoon } from "../lib/queries/vaccines.ts";
import {
  addPushSubscription,
  reminderSettings,
  removePushSubscription,
  setEmailReminders,
} from "../lib/reminders/settings.ts";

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

meRouter.get("/me/reminders", ...requireCapability("reminder.settings"), async (_req, res) => {
  ok<ReminderSettings>(res, await reminderSettings(authOf(res).userId));
});

meRouter.put("/me/reminders/email", ...requireCapability("reminder.settings"), async (req, res) => {
  const body = parseOr400(emailRemindersRequestSchema, req.body);
  ok<ReminderSettings>(res, await setEmailReminders(authOf(res).userId, body));
});

meRouter.post("/me/push-subscriptions", ...requireCapability("reminder.settings"), async (req, res) => {
  await addPushSubscription(authOf(res).userId, parseOr400(pushSubscriptionRequestSchema, req.body));
  noContent(res);
});

meRouter.delete("/me/push-subscriptions", ...requireCapability("reminder.settings"), async (req, res) => {
  await removePushSubscription(authOf(res).userId, parseOr400(pushEndpointRequestSchema, req.body).endpoint);
  noContent(res);
});
