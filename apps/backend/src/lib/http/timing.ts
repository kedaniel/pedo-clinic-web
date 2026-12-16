import type { RequestHandler, Response } from "express";

// Server-Timing (plan P, phase 0): the browser's network panel shows how long the API itself took, and how much of
// that was the session gate, so a slow screen tells network time apart from server time. Durations only.

type Timing = { startMs: number; authMs?: number };

export const startTiming: RequestHandler = (_req, res, next) => {
  res.locals.timing = { startMs: performance.now() } satisfies Timing;
  next();
};

/** Records the session gate's own time (token check and its one query). */
export function recordAuth(res: Response, startMs: number): void {
  const timing = res.locals.timing as Timing | undefined;
  if (timing) timing.authMs = performance.now() - startMs;
}

/** The Server-Timing value so far, or null outside startTiming. */
function serverTiming(res: Response): string | null {
  const timing = res.locals.timing as Timing | undefined;
  if (!timing) return null;
  const parts = [`app;dur=${(performance.now() - timing.startMs).toFixed(1)}`];
  if (timing.authMs !== undefined) parts.push(`auth;dur=${timing.authMs.toFixed(1)}`);
  return parts.join(", ");
}

export function setServerTiming(res: Response): void {
  const value = serverTiming(res);
  if (value && !res.headersSent) res.setHeader("server-timing", value);
}
