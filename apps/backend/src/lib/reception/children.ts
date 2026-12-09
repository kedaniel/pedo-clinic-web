// The receptionist registers children and sees each child's guardians and their account state (roles.md 2-8).
// Inviting, reset codes and closing use the services in lib/accounts/guardians.ts.
import type { ChildGuardians, RegisterChildRequest } from "@pedo/shared";
import { db } from "../db.ts";
import { dateOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { ErrorCode } from "@pedo/shared";

export async function registerChild(userId: number, input: RegisterChildRequest, today: string): Promise<number> {
  if (input.birthDate > today) throw new ApiError(ErrorCode.VALIDATION_FAILED, "birthDate: must not be in the future.");
  if ((await db().branch.count({ where: { id: input.branchId } })) === 0) throw notFound("Branch");
  const row = await db().child.create({
    data: { ...input, birthDate: dateOf(input.birthDate), createdById: userId, updatedById: userId },
    select: { id: true },
  });
  return row.id;
}

export async function listGuardians(childId: number, now: Date): Promise<ChildGuardians | null> {
  const child = await db().child.findUnique({
    where: { id: childId },
    select: {
      guardians: {
        orderBy: { guardianId: "asc" },
        select: {
          relationship: true,
          guardian: {
            select: {
              id: true,
              name: true,
              phone: true,
              passwordHash: true,
              closedAt: true,
              inviteTokens: { where: { expiresAt: { gt: now } }, select: { expiresAt: true } },
            },
          },
        },
      },
    },
  });
  if (!child) return null;
  return {
    guardians: child.guardians.map(({ relationship, guardian: g }) => ({
      id: g.id,
      name: g.name,
      phone: g.phone ?? "",
      relationship,
      status: g.closedAt ? "CLOSED" : g.passwordHash ? "ACTIVE" : "INVITED",
      inviteExpiresAt: g.passwordHash ? null : (g.inviteTokens[0]?.expiresAt.toISOString() ?? null),
    })),
  };
}
