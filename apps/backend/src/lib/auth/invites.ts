// Invite-only sign-up. An invite creates the User with no password; accepting it sets the password.
import { ErrorCode, type Session } from "@pedo/shared";
import type { Role } from "../../generated/prisma/client.ts";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { randomCode, sha256 } from "./crypto.ts";
import { hashPassword } from "./passwords.ts";
import { issueSession } from "./sessions.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

type StaffRole = Exclude<Role, "GUARDIAN">;

/**
 * Creates (or re-issues) a staff invite and returns the raw code, which is shown once and never stored. The code
 * has the guardians' short format, so staff type it in the same "I have an invitation code" screen. Called by
 * the demo data, the tests and scripts/create-staff.ts (the "Create staff account" workflow).
 */
export async function createInvite(
  input: { email: string; name: string; role: StaffRole },
  now = new Date(),
): Promise<string> {
  const token = randomCode();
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

/**
 * Sets the password, spends the invite and signs the person in: a mother joining by code never has to type
 * her mobile number (plan A1). A closed account's invite is refused like an unknown one.
 */
export async function acceptInvite(token: string, password: string, now = new Date()): Promise<Session> {
  const passwordHash = await hashPassword(password);
  return db().$transaction(async (tx) => {
    const invite = await tx.inviteToken.findUnique({
      where: { tokenHash: sha256(token) },
      select: { id: true, userId: true, expiresAt: true, user: { select: { closedAt: true } } },
    });
    if (!invite || invite.expiresAt <= now || invite.user.closedAt) {
      throw new ApiError(ErrorCode.INVALID_INVITE, "This invite is not valid.");
    }
    await tx.inviteToken.delete({ where: { id: invite.id } });
    await tx.user.update({ where: { id: invite.userId }, data: { passwordHash, sessionsValidFrom: now } });
    return issueSession(tx, invite.userId, now);
  });
}
