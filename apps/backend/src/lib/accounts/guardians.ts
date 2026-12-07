// Guardian accounts (docs/rules/roles.md 3, 5, 6, 8). The receptionist's routes come with plan C1; the demo data
// and tests call these now. Codes travel by WhatsApp from the clinic phone and are returned once, never stored.
import { ErrorCode } from "@pedo/shared";
import type { Relationship } from "../../generated/prisma/client.ts";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { randomCode, sha256 } from "../auth/crypto.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

type GuardianInvite = { childId: number; phone: string; name: string; relationship: Relationship };

/**
 * Links a guardian to a child, creating her account if needed, and returns a fresh invitation code while she
 * has not set a password (calling again resends: the old code stops working). Returns a null code when she
 * already has an account: the child simply appears in her app.
 */
export async function inviteGuardian(
  input: GuardianInvite,
  now = new Date(),
): Promise<{ guardianId: number; code: string | null }> {
  return db().$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { phone: input.phone },
      select: { role: true, closedAt: true },
    });
    if (existing && (existing.role !== "GUARDIAN" || existing.closedAt)) {
      throw new ApiError(ErrorCode.CONFLICT, "This number belongs to another account.");
    }
    const user = await tx.user.upsert({
      where: { phone: input.phone },
      create: { phone: input.phone, name: input.name, role: "GUARDIAN" },
      update: {},
      select: { id: true, passwordHash: true },
    });
    const link = { guardianId: user.id, childId: input.childId };
    await tx.guardianChild.upsert({
      where: { guardianId_childId: link },
      create: { ...link, relationship: input.relationship },
      update: { relationship: input.relationship },
    });
    if (user.passwordHash) return { guardianId: user.id, code: null };
    const code = randomCode();
    const expiresAt = new Date(now.getTime() + config().auth.inviteTtlDays * DAY_MS);
    await tx.inviteToken.deleteMany({ where: { userId: user.id } });
    await tx.inviteToken.create({ data: { userId: user.id, tokenHash: sha256(code), expiresAt } });
    return { guardianId: user.id, code };
  });
}

/** A one-time reset code for a guardian with an account; the receptionist sends it by WhatsApp. */
export async function createGuardianResetCode(guardianId: number, now = new Date()): Promise<string> {
  const user = await db().user.findUnique({
    where: { id: guardianId },
    select: { role: true, passwordHash: true, closedAt: true },
  });
  if (!user || user.role !== "GUARDIAN" || !user.passwordHash || user.closedAt) {
    throw new ApiError(ErrorCode.NOT_FOUND, "No active guardian account.");
  }
  const code = randomCode();
  const expiresAt = new Date(now.getTime() + config().auth.resetCodeTtlHours * HOUR_MS);
  await db().$transaction([
    db().passwordResetToken.deleteMany({ where: { userId: guardianId } }),
    db().passwordResetToken.create({ data: { userId: guardianId, tokenHash: sha256(code), expiresAt } }),
  ]);
  return code;
}

/**
 * Closes a guardian account at once: no sign-in, no reminders (roles.md 8). Her children's records stay for the
 * doctor; retention and anonymising come with plan D2.
 */
export async function closeGuardian(guardianId: number, now = new Date()): Promise<void> {
  await db().$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: guardianId, role: "GUARDIAN", closedAt: null },
      data: { closedAt: now, sessionsValidFrom: now },
    });
    if (updated.count === 0) throw new ApiError(ErrorCode.NOT_FOUND, "No open guardian account.");
    await tx.refreshToken.deleteMany({ where: { userId: guardianId } });
    await tx.inviteToken.deleteMany({ where: { userId: guardianId } });
    await tx.passwordResetToken.deleteMany({ where: { userId: guardianId } });
  });
}
