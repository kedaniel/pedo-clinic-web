// Password reset. Sending the email waits for an email transport decision (TODO.md); the service is ready.
import { ErrorCode, type Session } from "@pedo/shared";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { randomToken, sha256 } from "./crypto.ts";
import { hashPassword } from "./passwords.ts";
import { issueSession } from "./sessions.ts";

/** Returns the raw token for an active account, or null. Callers must answer the same either way. */
export async function createPasswordReset(email: string, now = new Date()): Promise<string | null> {
  const user = await db().user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  if (!user?.passwordHash) return null;
  const token = randomToken();
  const expiresAt = new Date(now.getTime() + config().auth.resetTtlMinutes * 60 * 1000);
  await db().$transaction([
    db().passwordResetToken.deleteMany({ where: { userId: user.id } }),
    db().passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt } }),
  ]);
  return token;
}

/**
 * Sets the new password, spends the token, signs the person out everywhere else and in on this device
 * (issueSession drops every other refresh token). A closed account's code is refused like an unknown one.
 */
export async function confirmPasswordReset(token: string, password: string, now = new Date()): Promise<Session> {
  const passwordHash = await hashPassword(password);
  return db().$transaction(async (tx) => {
    const row = await tx.passwordResetToken.findUnique({
      where: { tokenHash: sha256(token) },
      select: { userId: true, expiresAt: true, user: { select: { closedAt: true } } },
    });
    if (!row || row.expiresAt <= now || row.user.closedAt) {
      throw new ApiError(ErrorCode.INVALID_RESET_TOKEN, "This link is not valid.");
    }
    await tx.passwordResetToken.deleteMany({ where: { userId: row.userId } });
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash, sessionsValidFrom: now } });
    return issueSession(tx, row.userId, now);
  });
}
