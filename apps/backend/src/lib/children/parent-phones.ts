// The mother's and father's numbers for a child (docs/rules/roles.md 9). A parent who is a guardian here already
// has her number on her account; otherwise the first parent to join fills it in, or says it is not available.
import { ErrorCode, PARENTS, type ParentPhones, type SetParentPhonesRequest } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { childInScope } from "../queries/children.ts";

export async function readParentPhones(auth: AuthContext, childId: number): Promise<ParentPhones> {
  if (!(await childInScope(auth, childId))) throw notFound("Child");
  const child = await db().child.findUniqueOrThrow({
    where: { id: childId },
    select: {
      guardians: {
        where: { relationship: { in: [...PARENTS] }, guardian: { closedAt: null } },
        orderBy: { guardianId: "asc" },
        select: { relationship: true, guardian: { select: { phone: true } } },
      },
      parentPhones: { select: { relationship: true, phone: true } },
    },
  });
  return {
    parents: PARENTS.map((relationship) => {
      const guardian = child.guardians.find((g) => g.relationship === relationship);
      if (guardian) return { relationship, phone: guardian.guardian.phone, source: "GUARDIAN" as const };
      const row = child.parentPhones.find((p) => p.relationship === relationship);
      if (!row) return { relationship, phone: null, source: "MISSING" as const };
      return { relationship, phone: row.phone, source: row.phone ? ("ENTERED" as const) : ("NOT_AVAILABLE" as const) };
    }),
  };
}

/** Saves what the parent typed. A parent who already has an account here keeps the number on that account. */
export async function setParentPhones(auth: AuthContext, childId: number, input: SetParentPhonesRequest) {
  const current = await readParentPhones(auth, childId);
  const guarded = current.parents.filter((p) => p.source === "GUARDIAN").map((p) => p.relationship);
  if (input.entries.some((e) => guarded.includes(e.relationship))) {
    throw new ApiError(ErrorCode.CONFLICT, "That parent already has an account; the number is on it.");
  }
  await db().$transaction(
    input.entries.map(({ relationship, phone }) =>
      db().parentPhone.upsert({
        where: { childId_relationship: { childId, relationship } },
        create: { childId, relationship, phone, updatedById: auth.userId },
        update: { phone, updatedById: auth.userId },
      }),
    ),
  );
}
