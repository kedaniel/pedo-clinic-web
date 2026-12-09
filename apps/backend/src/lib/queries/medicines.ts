// The doctor's medicines list (medicines.md 2): the pick list and the list he manages.
import type { Medicine, MedicineList } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";

const select = {
  id: true,
  genericName: true,
  tradeName: true,
  strength: true,
  dosePerKgMg: true,
  maxSingleDoseMg: true,
  maxDailyDoseMg: true,
  group: { select: { name: true } },
} as const satisfies Prisma.MedicineSelect;

type Row = Prisma.MedicineGetPayload<{ select: typeof select }>;

const num = (d: Prisma.Decimal | null) => (d === null ? null : Number(d));

function toMedicine(r: Row): Medicine {
  return {
    ...r,
    group: r.group.name,
    dosePerKgMg: num(r.dosePerKgMg),
    maxSingleDoseMg: num(r.maxSingleDoseMg),
    maxDailyDoseMg: num(r.maxDailyDoseMg),
  };
}

/** Trade or generic name containing the text, alphabetical; a pick list takes 30, the managed list 500. */
export async function searchMedicines(text: string, take: number): Promise<MedicineList> {
  const q = text.trim();
  const where: Prisma.MedicineWhereInput = q
    ? {
        OR: [
          { tradeName: { contains: q, mode: "insensitive" } },
          { genericName: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const [rows, groups] = await Promise.all([
    db().medicine.findMany({ where, orderBy: { tradeName: "asc" }, take, select }),
    db().medicineGroup.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  return { medicines: rows.map(toMedicine), groups: groups.map((g) => g.name) };
}
