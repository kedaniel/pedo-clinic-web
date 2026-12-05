import { sweepExpired } from "../auth/sweep.ts";
import { release, tryAcquire } from "./lease.ts";

type Job = { name: string; everyMs: number; run: () => Promise<unknown> };

const HOUR_MS = 60 * 60 * 1000;
const LEASE_MS = 60 * 1000;

const JOBS: Job[] = [{ name: "sweep-expired", everyMs: HOUR_MS, run: () => sweepExpired() }];

/** Runs every due job this instance wins. Called from sign-in and refresh; a failure never fails the request. */
export async function runDueJobs(): Promise<void> {
  for (const job of JOBS) {
    try {
      if (!(await tryAcquire(job.name, job.everyMs, LEASE_MS))) continue;
      await job.run();
      await release(job.name);
    } catch (err) {
      console.error(`Scheduled job ${job.name} failed:`, err);
    }
  }
}
