// Today's queue for the doctor's screens (plan B). The receptionist opens visits in chunk C; until then the demo
// loader opens a few for today, and running it again on a later day opens a fresh queue for that day.
import type { Prisma } from "../../src/generated/prisma/client.ts";

type Tx = Prisma.TransactionClient;

const MINUTES = [95, 50, 15];

/** Opens one visit per child (first three children) unless today already has visits. Returns how many. */
export async function openTodaysQueue(tx: Tx, todayStarts: Date, now: Date): Promise<number> {
  if ((await tx.visit.count({ where: { openedAt: { gte: todayStarts } } })) > 0) return 0;
  const children = await tx.child.findMany({ orderBy: { id: "asc" }, take: MINUTES.length });
  const visitType = await tx.visitType.findFirstOrThrow({ orderBy: { id: "asc" } });
  const receptionist = await tx.user.findFirst({ where: { role: "RECEPTIONIST" }, select: { id: true } });
  let opened = 0;
  for (const [i, c] of children.entries()) {
    const openedAt = new Date(Math.max(todayStarts.getTime(), now.getTime() - MINUTES[i]! * 60_000));
    await tx.visit.create({
      data: {
        childId: c.id,
        branchId: c.branchId,
        visitTypeId: visitType.id,
        openedAt,
        openedById: receptionist?.id ?? null,
      },
    });
    opened += 1;
  }
  return opened;
}
