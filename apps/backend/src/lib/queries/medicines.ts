// The doctor's medicines list as pick-list options (medicines.md 2).
import type { MedicineOptions } from "@pedo/shared";
import { db } from "../db.ts";

/** Trade or generic name containing the text, alphabetical; at most 30 (a pick list, not a report). */
export async function searchMedicines(text: string): Promise<MedicineOptions["medicines"]> {
  const q = text.trim();
  const rows = await db().medicine.findMany({
    where: q
      ? {
          OR: [
            { tradeName: { contains: q, mode: "insensitive" } },
            { genericName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { tradeName: "asc" },
    take: 30,
    select: { id: true, tradeName: true, genericName: true, strength: true, group: { select: { name: true } } },
  });
  return rows.map(({ group, ...m }) => ({ ...m, group: group.name }));
}
