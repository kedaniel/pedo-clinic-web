import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { config } from "../lib/config.ts";
import { notFound } from "../lib/http/helpers.ts";
import { noContent } from "../lib/http/respond.ts";
import { runDueJobs } from "../lib/scheduler/jobs.ts";
import { ApiError } from "../lib/http/api-error.ts";
import { ErrorCode } from "@pedo/shared";

export const jobsRouter = Router();

function tokenMatches(presented: string, expected: string): boolean {
  const a = Buffer.from(presented);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The daily trigger (Vercel Hobby has no cron): a scheduled GitHub workflow calls it with the shared token.
 * Answers 404 when no token is set up, 401 for a wrong one.
 */
jobsRouter.post("/jobs/run", async (req, res) => {
  const expected = config().jobsToken;
  if (!expected) throw notFound("Route");
  const presented = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  if (!tokenMatches(presented, expected)) throw new ApiError(ErrorCode.UNAUTHENTICATED, "Wrong job token.");
  await runDueJobs("daily");
  noContent(res);
});
