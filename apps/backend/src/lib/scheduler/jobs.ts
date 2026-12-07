import { sweepExpired } from "../auth/sweep.ts";
import { config } from "../config.ts";
import { sendDueReminders } from "../reminders/send.ts";
import { release, tryAcquire } from "./lease.ts";

type Source = "request" | "daily";

/**
 * `when` keeps a job to some hours: it is not even attempted outside them, so its lease stays due.
 * `dailyOnly` jobs talk to outside services and run only from the daily workflow, never inside a sign-in.
 */
type Job = {
  name: string;
  everyMs: number;
  when?: (now: Date) => boolean;
  dailyOnly?: boolean;
  run: () => Promise<unknown>;
};

const HOUR_MS = 60 * 60 * 1000;
const LEASE_MS = 60 * 1000;

/** The clinic's hour of an instant (0-23). */
function clinicHour(now: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: config().clinicTimeZone }).format(
      now,
    ),
  );
}

/** Reminders reach phones between 9:00 and 20:59 clinic time, never at night. Exported for tests. */
export function isReminderHour(now: Date): boolean {
  const hour = clinicHour(now);
  return hour >= 9 && hour < 21;
}

const JOBS: Job[] = [
  { name: "sweep-expired", everyMs: HOUR_MS, run: () => sweepExpired() },
  // Once a day, from the daily GitHub workflow (.github/workflows/daily-jobs.yml).
  {
    name: "send-reminders",
    everyMs: 20 * HOUR_MS,
    when: isReminderHour,
    dailyOnly: true,
    run: () => sendDueReminders(),
  },
];

/**
 * Runs every due job this instance wins. Called from sign-in and refresh ("request") and from the daily workflow
 * through POST /jobs/run ("daily"). A failure never fails the request.
 */
export async function runDueJobs(source: Source = "request", now = new Date()): Promise<void> {
  for (const job of JOBS) {
    if ((job.dailyOnly && source !== "daily") || (job.when && !job.when(now))) continue;
    try {
      if (!(await tryAcquire(job.name, job.everyMs, LEASE_MS))) continue;
      await job.run();
      await release(job.name);
    } catch (err) {
      console.error(`Scheduled job ${job.name} failed:`, err);
    }
  }
}
