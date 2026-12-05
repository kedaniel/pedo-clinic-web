import type { RequestHandler, Response } from "express";
import { ErrorCode } from "@pedo/shared";
import { ApiError } from "../http/api-error.ts";
import { findSessionCutoff } from "../queries/users.ts";
import { verifyAccessToken } from "./access-token.ts";
import { isIssuedBeforeCutoff } from "./session-cutoff.ts";

type AuthContext = { userId: number };

/** Gate for signed-in routes. Refuses tokens issued before User.sessionsValidFrom. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new ApiError(ErrorCode.UNAUTHENTICATED, "Sign in first.");
  const claims = await verifyAccessToken(token);
  const user = await findSessionCutoff(claims.userId);
  if (!user || isIssuedBeforeCutoff(claims.issuedAtMs, user.sessionsValidFrom)) {
    throw new ApiError(ErrorCode.UNAUTHENTICATED, "Session ended. Sign in again.");
  }
  res.locals.auth = { userId: claims.userId } satisfies AuthContext;
  next();
};

/** The caller's identity on a route behind requireAuth. */
export function authOf(res: Response): AuthContext {
  const auth = res.locals.auth as AuthContext | undefined;
  if (!auth) throw new ApiError(ErrorCode.UNAUTHENTICATED, "Sign in first.");
  return auth;
}
