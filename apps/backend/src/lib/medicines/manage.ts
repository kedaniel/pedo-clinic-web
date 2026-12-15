// The doctor adds and edits his medicines, switches them off, and imports his spreadsheet (medicines.md 2, 12, 13). A group is
// found by name or created. The same trade name and strength is the same medicine, so a re-import updates it.
import { ErrorCode, parseMedicinesCsv, type ImportResult, type MedicineInput } from "@pedo/shared";
import type { Prisma } from "../../generated/prisma/client.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";

type Tx = Prisma.TransactionClient;

async function groupId(tx: Tx, name: string): Promise<number> {
  const row = await tx.medicineGroup.upsert({ where: { name }, create: { name }, update: {}, select: { id: true } });
  return row.id;
}

async function dataOf(tx: Tx, input: MedicineInput) {
  const { group, ...rest } = input;
  return { ...rest, groupId: await groupId(tx, group) };
}

function duplicate(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
}

export async function createMedicine(input: MedicineInput): Promise<number> {
  try {
    return await db().$transaction(async (tx) => {
      const row = await tx.medicine.create({ data: await dataOf(tx, input), select: { id: true } });
      return row.id;
    });
  } catch (err) {
    if (duplicate(err)) throw new ApiError(ErrorCode.CONFLICT, "This trade name and strength already exist.");
    throw err;
  }
}

export async function updateMedicine(id: number, input: MedicineInput): Promise<void> {
  try {
    await db().$transaction(async (tx) => {
      if ((await tx.medicine.count({ where: { id } })) === 0) throw notFound("Medicine");
      await tx.medicine.update({ where: { id }, data: await dataOf(tx, input) });
    });
  } catch (err) {
    if (duplicate(err)) throw new ApiError(ErrorCode.CONFLICT, "This trade name and strength already exist.");
    throw err;
  }
}

/** Inactive instead of deleted, so old prescriptions keep the medicine (medicines.md 13). */
export async function setMedicineActive(id: number, active: boolean): Promise<void> {
  const { count } = await db().medicine.updateMany({ where: { id }, data: { active } });
  if (count === 0) throw notFound("Medicine");
}

/** Imports every good row (create or update by trade name and strength); bad rows come back with line numbers. */
export async function importMedicines(csv: string): Promise<ImportResult> {
  const { rows, errors } = parseMedicinesCsv(csv);
  let created = 0;
  let updated = 0;
  await db().$transaction(
    async (tx) => {
      for (const input of rows) {
        const data = await dataOf(tx, input);
        const key = { tradeName: input.tradeName, strength: input.strength };
        const existing = await tx.medicine.findUnique({ where: { tradeName_strength: key }, select: { id: true } });
        if (existing) {
          await tx.medicine.update({ where: { id: existing.id }, data });
          updated += 1;
        } else {
          await tx.medicine.create({ data });
          created += 1;
        }
      }
    },
    { timeout: 60_000 },
  );
  return { created, updated, errors };
}
