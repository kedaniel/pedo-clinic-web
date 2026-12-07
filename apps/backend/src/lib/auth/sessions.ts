// Sign-in, refresh rotation and sign-out. Writes and transactions live here, never in routes.
import { ErrorCode, type Session } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { sessionUserSelect } from "../queries/users.ts";
import { signAccessToken } from "./access-token.ts";
import { randomToken, sha256 } from "./crypto.ts";
import { verifyPassword } from "./passwords.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

type Tx = Prisma.TransactionClient;

/**
 * Issues a refresh token and deletes every other one the user holds, except `keepId` (the token presented
 * on refresh, kept through the grace period in case this reply is lost). One signed-in device per person.
 * Accepting an invite or a reset code calls it too, so the person is signed in straight away.
 */
export async function issueSession(tx: Tx, userId: number, now: Date, keepId?: number): Promise<Session> {
  const refreshToken = randomToken();
  const created = await tx.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(now.getTime() + config().auth.refreshTokenTtlDays * DAY_MS),
    },
    select: { id: true },
  });
  const keep = keepId === undefined ? [created.id] : [created.id, keepId];
  await tx.refreshToken.deleteMany({ where: { userId, id: { notIn: keep } } });
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: sessionUserSelect });
  const access = await signAccessToken(userId, now);
  return {
    user,
    accessToken: access.token,
    accessTokenExpiresAt: access.expiresAt.toISOString(),
    refreshToken,
  };
}

/** Staff by email, guardians by mobile number (docs/rules/roles.md 6-7). A closed account cannot sign in. */
export async function login(
  id: { email: string } | { phone: string },
  password: string,
  now = new Date(),
): Promise<Session> {
  const select = { id: true, passwordHash: true, closedAt: true } as const;
  const user = await db().user.findUnique({ where: id, select });
  const valid = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !valid || user.closedAt) {
    throw new ApiError(ErrorCode.INVALID_CREDENTIALS, "Wrong sign-in details or password.");
  }
  return db().$transaction((tx) => issueSession(tx, user.id, now));
}

/**
 * Exchanges a refresh token for a new pair. The presented token stays valid (marked rotated) until its
 * successor is used or the grace period ends, so a lost reply does not sign the person out.
 */
export async function refresh(presented: string, now = new Date()): Promise<Session> {
  const graceStart = new Date(now.getTime() - config().auth.refreshGraceDays * DAY_MS);
  return db().$transaction(async (tx) => {
    const row = await tx.refreshToken.findUnique({ where: { tokenHash: sha256(presented) } });
    const usable = row && row.expiresAt > now && (row.rotatedAt === null || row.rotatedAt > graceStart);
    if (!row || !usable) throw new ApiError(ErrorCode.INVALID_REFRESH_TOKEN, "Sign in again.");
    if (row.rotatedAt === null) {
      await tx.refreshToken.update({ where: { id: row.id }, data: { rotatedAt: now } });
    }
    return issueSession(tx, row.userId, now, row.id);
  });
}

/**
 * Signs out: ends every refresh token of the token's owner (the presented one and its rotation sibling).
 * Unknown tokens are ignored, so signing out always succeeds.
 */
export async function logout(presented: string): Promise<void> {
  const row = await db().refreshToken.findUnique({ where: { tokenHash: sha256(presented) }, select: { userId: true } });
  if (row) await db().refreshToken.deleteMany({ where: { userId: row.userId } });
}

/** Ends every session at once: refresh tokens go, and access tokens issued before now are refused. */
export async function logoutAll(userId: number, now = new Date()): Promise<void> {
  await db().$transaction([
    db().refreshToken.deleteMany({ where: { userId } }),
    db().user.update({ where: { id: userId }, data: { sessionsValidFrom: now } }),
  ]);
}
