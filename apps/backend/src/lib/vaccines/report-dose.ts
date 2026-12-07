// A guardian records a dose given elsewhere. It counts for reminders at once and shows as "reported by guardian"
// until the doctor verifies, corrects or rejects it (docs/rules/vaccinations.md 5).
import { ErrorCode } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { dateOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { childScope } from "../permissions/scope.ts";

type Report = { productId: number; doseNumber: number; givenOn: string };

export async function reportDose(auth: AuthContext, childId: number, input: Report, today: string): Promise<number> {
  const child = await db().child.findFirst({
    where: { id: childId, ...childScope(auth) },
    select: { birthDate: true, vaccinePlan: { where: { productId: input.productId }, select: { productId: true } } },
  });
  if (!child) throw notFound("Child");
  if (child.vaccinePlan.length === 0) throw notFound("Vaccine");
  const rule = await db().doseRule.findUnique({
    where: { productId_doseNumber: { productId: input.productId, doseNumber: input.doseNumber } },
  });
  if (!rule) throw notFound("Dose");
  if (input.givenOn > today || dateOf(input.givenOn) < child.birthDate) {
    throw new ApiError(ErrorCode.VALIDATION_FAILED, "givenOn: must be between the birth date and today.");
  }
  try {
    const row = await db().vaccineDose.create({
      data: {
        childId,
        ...input,
        givenOn: dateOf(input.givenOn),
        source: "GUARDIAN",
        status: "REPORTED",
        recordedById: auth.userId,
      },
      select: { id: true },
    });
    return row.id;
  } catch (err) {
    // The partial unique index: one live record per child, product and dose.
    if ((err as { code?: string }).code === "P2002")
      throw new ApiError(ErrorCode.CONFLICT, "This dose is already recorded.");
    throw err;
  }
}
