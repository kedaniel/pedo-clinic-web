// The doctor's vaccine products, diseases and dose rules (vaccinations.md 1-2). Rules are data he enters, so the
// clinic's real schedule (minimum ages and gaps) goes in through the app, never through code.
import { ErrorCode, type ProductRequest, type VaccineCatalogue } from "@pedo/shared";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";

const duplicate = (err: unknown) => (err as { code?: string }).code === "P2002";

export async function readCatalogue(): Promise<VaccineCatalogue> {
  const [diseases, products] = await Promise.all([
    db().disease.findMany({ orderBy: { nameEn: "asc" }, select: { id: true, code: true, nameAr: true, nameEn: true } }),
    db().vaccineProduct.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        programme: true,
        parentNoteAr: true,
        parentNoteEn: true,
        diseases: { select: { diseaseId: true } },
        doseRules: {
          orderBy: { doseNumber: "asc" },
          select: { doseNumber: true, recommendedAgeDays: true, minAgeDays: true, minGapDays: true, maxAgeDays: true },
        },
      },
    }),
  ]);
  return {
    diseases,
    products: products.map(({ diseases: d, doseRules, ...p }) => ({
      ...p,
      diseaseIds: d.map((x) => x.diseaseId),
      rules: doseRules,
    })),
  };
}

export async function createDisease(input: { code: string; nameAr: string; nameEn: string }): Promise<number> {
  try {
    return (await db().disease.create({ data: input, select: { id: true } })).id;
  } catch (err) {
    if (duplicate(err)) throw new ApiError(ErrorCode.CONFLICT, "This disease code already exists.");
    throw err;
  }
}

/** Creates a product, or replaces one's fields, diseases and rules as a whole (id given). */
export async function saveProduct(id: number | null, input: ProductRequest): Promise<number> {
  const { diseaseIds, rules, ...fields } = input;
  if ((await db().disease.count({ where: { id: { in: diseaseIds } } })) !== new Set(diseaseIds).size) {
    throw notFound("Disease");
  }
  try {
    return await db().$transaction(async (tx) => {
      if (id !== null && (await tx.vaccineProduct.count({ where: { id } })) === 0) throw notFound("Vaccine");
      const row =
        id === null
          ? await tx.vaccineProduct.create({ data: fields, select: { id: true } })
          : await tx.vaccineProduct.update({ where: { id }, data: fields, select: { id: true } });
      await tx.productDisease.deleteMany({ where: { productId: row.id } });
      await tx.productDisease.createMany({
        data: [...new Set(diseaseIds)].map((diseaseId) => ({ productId: row.id, diseaseId })),
      });
      await tx.doseRule.deleteMany({ where: { productId: row.id } });
      await tx.doseRule.createMany({ data: rules.map((r) => ({ ...r, productId: row.id })) });
      return row.id;
    });
  } catch (err) {
    if (duplicate(err)) throw new ApiError(ErrorCode.CONFLICT, "A vaccine with this name already exists.");
    throw err;
  }
}
