// Invite-only sign-up. An invite creates the User with no password; accepting it sets the password.
import { ErrorCode } from "@pedo/shared";
import type { Role } from "../../generated/prisma/client.ts";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { randomToken, sha256 } from "./crypto.ts";
import { hashPassword } from "./passwords.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

type StaffRole = Exclude<Role, "GUARDIAN">;

/**
 * Creates (or re-issues) an invite and returns the raw token, which is shown once and never stored.
 * Staff only for now (sign-in by email); guardian invitation codes by mobile number come with plan F3.
 * Only the seed and tests call this until then.
 */
export async function createInvite(
  input: { email: string; name: string; role: StaffRole },
  now = new Date(),
): Promise<string> {
  const token = randomToken();
  const expiresAt = new Date(now.getTime() + config().auth.inviteTtlDays * DAY_MS);
  await db().$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { email: input.email }, select: { passwordHash: true } });
    if (existing?.passwordHash) throw new ApiError(ErrorCode.CONFLICT, "This person already has an account.");
    const user = await tx.user.upsert({
      where: { email: input.email },
      create: { email: input.email, name: input.name, role: input.role },
      update: { name: input.name },
      select: { id: true },
    });
    await tx.inviteToken.deleteMany({ where: { userId: user.id } });
    await tx.inviteToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt } });
  });
  return token;
}

/** Sets the password and spends the invite. The person then signs in normally. */
export async function acceptInvite(token: string, password: string, now = new Date()): Promise<void> {
  const passwordHash = await hashPassword(password);
  await db().$transaction(async (tx) => {
    const invite = await tx.inviteToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!invite || invite.expiresAt <= now) throw new ApiError(ErrorCode.INVALID_INVITE, "This invite is not valid.");
    await tx.inviteToken.delete({ where: { id: invite.id } });
    await tx.user.update({ where: { id: invite.userId }, data: { passwordHash, sessionsValidFrom: now } });
  });
}
