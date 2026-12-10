// Today's queue for the doctor's screens (plan B). The receptionist opens visits in chunk C; until then the demo
// loader opens a few for today, and running it again on a later day opens a fresh queue for that day.
import type { Prisma } from "../../src/generated/prisma/client.ts";

type Tx = Prisma.TransactionClient;

const MINUTES = [95, 50, 15];
/** A reason each (visits.md 10); the second child came as urgent; the first is already in the room. */
const REASONS = ["VACCINE", "FEVER", "OTHER"] as const;
const NOTES = [null, null, "Demo: rash after new soap"];

/** Opens one visit per child (first three children) unless today already has visits. Returns how many. */
export async function openTodaysQueue(tx: Tx, todayStarts: Date, now: Date): Promise<number> {
  if ((await tx.visit.count({ where: { openedAt: { gte: todayStarts } } })) > 0) return 0;
  const children = await tx.child.findMany({ orderBy: { id: "asc" }, take: MINUTES.length });
  const visitType = await tx.visitType.findFirstOrThrow({ orderBy: { id: "asc" } });
  const urgent = (await tx.visitType.findFirst({ where: { urgent: true }, select: { id: true } })) ?? visitType;
  const receptionist = await tx.user.findFirst({ where: { role: "RECEPTIONIST" }, select: { id: true } });
  let opened = 0;
  for (const [i, c] of children.entries()) {
    const openedAt = new Date(Math.max(todayStarts.getTime(), now.getTime() - MINUTES[i]! * 60_000));
    await tx.visit.create({
      data: {
        childId: c.id,
        branchId: c.branchId,
        visitTypeId: i === 1 ? urgent.id : visitType.id,
        reason: REASONS[i]!,
        reasonNote: NOTES[i] ?? null,
        calledInAt: i === 0 ? new Date(Math.min(now.getTime(), openedAt.getTime() + 20 * 60_000)) : null,
        openedAt,
        openedById: receptionist?.id ?? null,
      },
    });
    opened += 1;
  }
  return opened;
}
