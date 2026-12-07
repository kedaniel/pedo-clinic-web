import { Router } from "express";
import {
  acceptInviteRequestSchema,
  loginRequestSchema,
  refreshRequestSchema,
  resetConfirmSchema,
  type Session,
} from "@pedo/shared";
import { acceptInvite } from "../lib/auth/invites.ts";
import { confirmPasswordReset } from "../lib/auth/password-reset.ts";
import { authOf, requireAuth } from "../lib/auth/require-auth.ts";
import { login, logout, logoutAll, refresh } from "../lib/auth/sessions.ts";
import { parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { loginLimit, refreshLimit, tokenLimit } from "../lib/rate-limit.ts";
import { runDueJobs } from "../lib/scheduler/jobs.ts";

export const authRouter = Router();

authRouter.post("/auth/login", loginLimit, async (req, res) => {
  const body = parseOr400(loginRequestSchema, req.body);
  await runDueJobs();
  ok<Session>(res, await login(body.login, body.password));
});

authRouter.post("/auth/refresh", refreshLimit, async (req, res) => {
  const body = parseOr400(refreshRequestSchema, req.body);
  await runDueJobs();
  ok<Session>(res, await refresh(body.refreshToken));
});

authRouter.post("/auth/logout", async (req, res) => {
  const body = parseOr400(refreshRequestSchema, req.body);
  await logout(body.refreshToken);
  noContent(res);
});

authRouter.post("/auth/logout-all", requireAuth, async (_req, res) => {
  await logoutAll(authOf(res).userId);
  noContent(res);
});

authRouter.post("/auth/invites/accept", tokenLimit, async (req, res) => {
  const body = parseOr400(acceptInviteRequestSchema, req.body);
  ok<Session>(res, await acceptInvite(body.token, body.password));
});

authRouter.post("/auth/password-reset/confirm", tokenLimit, async (req, res) => {
  const body = parseOr400(resetConfirmSchema, req.body);
  ok<Session>(res, await confirmPasswordReset(body.token, body.password));
});
