// Request-driven scheduler: Vercel Hobby has no cron. A job runs when a request finds it due and wins the lease.
import { randomUUID } from "node:crypto";
import { db } from "../db.ts";

const HOLDER = randomUUID();

/**
 * Takes the lease for `name` if no one holds it and the last run is older than `everyMs`.
 * One atomic statement, so two instances can never both win.
 */
export async function tryAcquire(name: string, everyMs: number, leaseMs: number, now = new Date()): Promise<boolean> {
  const leaseUntil = new Date(now.getTime() + leaseMs);
  const dueBefore = new Date(now.getTime() - everyMs);
  const rows = await db().$queryRaw<{ name: string }[]>`
    INSERT INTO "SchedulerLease" ("name", "holder", "expiresAt", "lastRunAt")
    VALUES (${name}, ${HOLDER}, ${leaseUntil}, ${now})
    ON CONFLICT ("name") DO UPDATE
      SET "holder" = EXCLUDED."holder", "expiresAt" = EXCLUDED."expiresAt", "lastRunAt" = EXCLUDED."lastRunAt"
      WHERE "SchedulerLease"."expiresAt" <= ${now} AND "SchedulerLease"."lastRunAt" <= ${dueBefore}
    RETURNING "name"`;
  return rows.length === 1;
}

/** Releases only the lease this instance holds. */
export async function release(name: string, now = new Date()): Promise<void> {
  await db().schedulerLease.updateMany({ where: { name, holder: HOLDER }, data: { expiresAt: now } });
}
