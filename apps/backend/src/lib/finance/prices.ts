// The doctor's prices (finance.md 2-3): visit fees per type per branch, the follow-up fee per branch, private vaccine prices per branch and
// the government-vaccine service fee per branch. Saved as one grid in one transaction.
import { ErrorCode, type Prices, type PricesRequest } from "@pedo/shared";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";

export async function readPrices(): Promise<Prices> {
  const [branches, visitTypes, products, visitFees, vaccinePrices] = await Promise.all([
    db().branch.findMany({
      orderBy: { id: "asc" },
      select: { id: true, nameAr: true, nameEn: true, governmentVaccineFeePiastres: true, followUpFeePiastres: true },
    }),
    db().visitType.findMany({ orderBy: { id: "asc" }, select: { id: true, nameAr: true, nameEn: true } }),
    db().vaccineProduct.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, programme: true } }),
    db().visitFee.findMany({ select: { branchId: true, visitTypeId: true, amountPiastres: true } }),
    db().vaccinePrice.findMany({ select: { branchId: true, productId: true, amountPiastres: true } }),
  ]);
  return { branches, visitTypes, products, visitFees, vaccinePrices };
}

const missing = (err: unknown) => ["P2003", "P2025"].includes((err as { code?: string }).code ?? "");

export async function savePrices(input: PricesRequest): Promise<void> {
  try {
    await db().$transaction(async (tx) => {
      for (const f of input.visitFees) {
        const key = { branchId: f.branchId, visitTypeId: f.visitTypeId };
        if (f.amountPiastres === null) await tx.visitFee.deleteMany({ where: key });
        else
          await tx.visitFee.upsert({
            where: { branchId_visitTypeId: key },
            create: { ...key, amountPiastres: f.amountPiastres },
            update: { amountPiastres: f.amountPiastres },
          });
      }
      for (const p of input.vaccinePrices) {
        const key = { branchId: p.branchId, productId: p.productId };
        if (p.amountPiastres === null) await tx.vaccinePrice.deleteMany({ where: key });
        else
          await tx.vaccinePrice.upsert({
            where: { branchId_productId: key },
            create: { ...key, amountPiastres: p.amountPiastres },
            update: { amountPiastres: p.amountPiastres },
          });
      }
      for (const f of input.followUpFees) {
        await tx.branch.update({ where: { id: f.branchId }, data: { followUpFeePiastres: f.amountPiastres } });
      }
      for (const g of input.governmentFees) {
        await tx.branch.update({ where: { id: g.branchId }, data: { governmentVaccineFeePiastres: g.amountPiastres } });
      }
    });
  } catch (err) {
    if (missing(err)) throw new ApiError(ErrorCode.NOT_FOUND, "Branch, visit type or vaccine not found.");
    throw err;
  }
}

export async function createVisitType(input: { nameAr: string; nameEn: string }): Promise<number> {
  return (await db().visitType.create({ data: input, select: { id: true } })).id;
}
