// The doctor records allergies and chronic conditions on a child's profile (medicines.md 6-7). Guardians only
// read them. Who added each one is kept (createdById).
import { ErrorCode, type AddAllergyRequest } from "@pedo/shared";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";

async function requireChild(childId: number) {
  if ((await db().child.count({ where: { id: childId } })) === 0) throw notFound("Child");
}

function allergyData(body: AddAllergyRequest) {
  if (body.kind === "MEDICINE") return { kind: "MEDICINE" as const, medicineId: body.medicineId };
  if (body.kind === "FOOD") return { kind: "FOOD" as const, foodCode: body.foodCode };
  return { kind: "FOOD" as const, otherFood: body.otherFood };
}

export async function addAllergy(userId: number, childId: number, body: AddAllergyRequest): Promise<number> {
  await requireChild(childId);
  const data = allergyData(body);
  if (data.medicineId && (await db().medicine.count({ where: { id: data.medicineId } })) === 0) {
    throw notFound("Medicine");
  }
  const same = await db().allergy.findFirst({
    where: {
      childId,
      kind: data.kind,
      medicineId: data.medicineId ?? null,
      foodCode: data.foodCode ?? null,
      otherFood: data.otherFood ? { equals: data.otherFood, mode: "insensitive" } : null,
    },
    select: { id: true },
  });
  if (same) throw new ApiError(ErrorCode.CONFLICT, "This allergy is already recorded.");
  const row = await db().allergy.create({ data: { childId, createdById: userId, ...data }, select: { id: true } });
  return row.id;
}

export async function removeAllergy(childId: number, allergyId: number): Promise<void> {
  const { count } = await db().allergy.deleteMany({ where: { id: allergyId, childId } });
  if (count === 0) throw notFound("Allergy");
}

export async function addChronic(userId: number, childId: number, name: string): Promise<number> {
  await requireChild(childId);
  const same = await db().chronicCondition.count({ where: { childId, name: { equals: name, mode: "insensitive" } } });
  if (same) throw new ApiError(ErrorCode.CONFLICT, "This condition is already recorded.");
  const row = await db().chronicCondition.create({
    data: { childId, name, createdById: userId },
    select: { id: true },
  });
  return row.id;
}

export async function removeChronic(childId: number, conditionId: number): Promise<void> {
  const { count } = await db().chronicCondition.deleteMany({ where: { id: conditionId, childId } });
  if (count === 0) throw notFound("Condition");
}
