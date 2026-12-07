import type { SessionUser } from "@pedo/shared";
import type { Role } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";

/** What any caller may see of a signed-in user. Select per caller: never return passwordHash or token rows. */
export const sessionUserSelect = {
  id: true,
  email: true,
  phone: true,
  name: true,
  role: true,
  language: true,
} as const;

export function findSessionUser(id: number): Promise<SessionUser | null> {
  return db().user.findUnique({ where: { id }, select: sessionUserSelect });
}

/**
 * One primary-key read per request, deliberately uncached: the backend runs as several instances. The role comes
 * from this row on every request, never from a token claim (docs/rules/auth.md 9).
 */
export function findSessionGate(
  id: number,
): Promise<{ sessionsValidFrom: Date; role: Role; closedAt: Date | null } | null> {
  return db().user.findUnique({ where: { id }, select: { sessionsValidFrom: true, role: true, closedAt: true } });
}
