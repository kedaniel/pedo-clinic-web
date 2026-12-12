// Pure helpers for Today's queue: the welcome band's counters and its filter (Karen, 2026-12-11).
import type { Queue } from "@pedo/shared";
import type { Counts, QueueFilter } from "./welcome-band.tsx";

type Visit = Queue["visits"][number];

export function matchesFilter(v: Visit, filter: QueueFilter | null): boolean {
  if (filter === "waiting") return v.calledInAt === null;
  if (filter === "inRoom") return v.calledInAt !== null && !v.finished;
  if (filter === "urgent") return v.visitType.urgent;
  return true;
}

export function queueCounts(visits: Visit[]): Counts {
  return {
    waiting: visits.filter((v) => matchesFilter(v, "waiting")).length,
    inRoom: visits.filter((v) => matchesFilter(v, "inRoom")).length,
    urgent: visits.filter((v) => matchesFilter(v, "urgent")).length,
  };
}
