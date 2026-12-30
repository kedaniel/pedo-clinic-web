// The doctor's medicines list (medicines.md 2, 9, 13): the prescription picker and the list he manages.
import { medicineIssue, type Medicine, type MedicineList } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";

const select = {
  id: true,
  genericName: true,
  tradeName: true,
  nameAr: true,
  strength: true,
  form: true,
  strengthMg: true,
  strengthMl: true,
  dropsPerMl: true,
  dosePerKgDayMg: true,
  maxSingleDoseMg: true,
  maxDailyDoseMg: true,
  fixedDose: true,
  timesPerDay: true,
  durationDays: true,
  usageNoteAr: true,
  active: true,
  group: { select: { name: true } },
} as const satisfies Prisma.MedicineSelect;

type Row = Prisma.MedicineGetPayload<{ select: typeof select }>;

const num = (d: Prisma.Decimal | null) => (d === null ? null : Number(d));

function toMedicine(r: Row): Medicine {
  const m = {
    ...r,
    group: r.group.name,
    strengthMg: num(r.strengthMg),
    strengthMl: num(r.strengthMl),
    dosePerKgDayMg: num(r.dosePerKgDayMg),
    maxSingleDoseMg: num(r.maxSingleDoseMg),
    maxDailyDoseMg: num(r.maxDailyDoseMg),
  };
  const complete =
    m.form !== null &&
    m.timesPerDay !== null &&
    medicineIssue({ ...m, form: m.form, timesPerDay: m.timesPerDay }) === null;
  return { ...m, ready: complete && m.active };
}

/** Which medicines a list shows: the picker only active ones (then only ready ones), the managed list by filter. */
export type MedicineScope = "PICKER" | "ACTIVE" | "INACTIVE";

/** Trade, generic or Arabic name containing the text, alphabetical; the managed list takes 500, the picker the first 30 ready ones. */
export async function searchMedicines(text: string, scope: MedicineScope): Promise<MedicineList> {
  const q = text.trim();
  const match: Prisma.MedicineWhereInput = q
    ? {
        OR: [
          { tradeName: { contains: q, mode: "insensitive" } },
          { genericName: { contains: q, mode: "insensitive" } },
          { nameAr: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const where: Prisma.MedicineWhereInput = {
    ...match,
    active: scope !== "INACTIVE",
    ...(scope === "PICKER" ? { form: { not: null } } : {}),
  };
  const [rows, groups] = await Promise.all([
    db().medicine.findMany({ where, orderBy: { tradeName: "asc" }, take: 500, select }),
    db().medicineGroup.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  // Incomplete medicines are left out before the 30 are counted, so they never push a ready one off the picker.
  const all = rows.map(toMedicine);
  const medicines = scope === "PICKER" ? all.filter((m) => m.ready).slice(0, 30) : all;
  return { medicines, groups: groups.map((g) => g.name) };
}
