// The first-foods checklist: a guardian ticks a food her baby tried, with the day (docs/rules/medicines.md 8).
import { ErrorCode, type FoodCode } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { dateOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { childInScope } from "../queries/children.ts";

export async function tickFood(auth: AuthContext, childId: number, foodCode: FoodCode, triedOn: string, today: string) {
  if (!(await childInScope(auth, childId))) throw notFound("Child");
  if (triedOn > today) throw new ApiError(ErrorCode.VALIDATION_FAILED, "triedOn: cannot be in the future.");
  const child = await db().child.findUniqueOrThrow({ where: { id: childId }, select: { birthDate: true } });
  if (dateOf(triedOn) < child.birthDate) throw new ApiError(ErrorCode.VALIDATION_FAILED, "triedOn: before birth.");
  const key = { childId, foodCode };
  await db().foodTried.upsert({
    where: { childId_foodCode: key },
    create: { ...key, triedOn: dateOf(triedOn) },
    update: { triedOn: dateOf(triedOn) },
  });
}

export async function untickFood(auth: AuthContext, childId: number, foodCode: FoodCode) {
  if (!(await childInScope(auth, childId))) throw notFound("Child");
  await db().foodTried.deleteMany({ where: { childId, foodCode } });
}
