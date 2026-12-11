import assert from "node:assert/strict";
import { test } from "node:test";
import type { Queue } from "@pedo/shared";
import { matchesFilter, queueCounts } from "./queue-models.ts";

type Visit = Queue["visits"][number];
const visit = (calledInAt: string | null, finished: boolean, urgent: boolean) =>
  ({ calledInAt, finished, visitType: { nameAr: "", nameEn: "", urgent } }) as unknown as Visit;

test("the welcome band counts waiting, in the room and urgent", () => {
  const visits = [
    visit(null, false, true),
    visit(null, false, false),
    visit("2026-12-11T08:00:00Z", false, false),
    visit("2026-12-11T07:00:00Z", true, false),
  ];
  assert.deepEqual(queueCounts(visits), { waiting: 2, inRoom: 1, urgent: 1 });
  assert.equal(visits.filter((v) => matchesFilter(v, null)).length, 4);
  assert.equal(matchesFilter(visits[3] as Visit, "inRoom"), false);
});
