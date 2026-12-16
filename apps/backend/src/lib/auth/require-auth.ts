import type { RequestHandler, Response } from "express";
import { ErrorCode, type Role } from "@pedo/shared";
import { ApiError } from "../http/api-error.ts";
import { recordAuth } from "../http/timing.ts";
import { findSessionGate } from "../queries/users.ts";
import { verifyAccessToken } from "./access-token.ts";
import { isIssuedBeforeCutoff } from "./session-cutoff.ts";

export type AuthContext = { userId: number; role: Role };

/** Gate for signed-in routes. Refuses closed accounts and tokens issued before User.sessionsValidFrom. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const startMs = performance.now();
  const header = req.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new ApiError(ErrorCode.UNAUTHENTICATED, "Sign in first.");
  const claims = await verifyAccessToken(token);
  const user = await findSessionGate(claims.userId);
  if (!user || user.closedAt || isIssuedBeforeCutoff(claims.issuedAtMs, user.sessionsValidFrom)) {
    throw new ApiError(ErrorCode.UNAUTHENTICATED, "Session ended. Sign in again.");
  }
  recordAuth(res, startMs);
  res.locals.auth = { userId: claims.userId, role: user.role } satisfies AuthContext;
  next();
};

/** The caller's identity on a route behind requireAuth. */
export function authOf(res: Response): AuthContext {
  const auth = res.locals.auth as AuthContext | undefined;
  if (!auth) throw new ApiError(ErrorCode.UNAUTHENTICATED, "Sign in first.");
  return auth;
}
