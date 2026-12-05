// Fixed-window rate limits counted in Postgres, so every serverless instance shares one count.
import type { Request, RequestHandler } from "express";
import { ErrorCode } from "@pedo/shared";
import { db } from "./db.ts";
import { ApiError } from "./http/api-error.ts";

type Limit = { name: string; max: number; windowMs: number; keyOf?: (req: Request) => string };

function windowStartOf(now: Date, windowMs: number): Date {
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

/** Answers 429 in the standard envelope. A rate limit never signs anyone out. */
function rateLimit({ name, max, windowMs, keyOf = (req) => req.ip ?? "unknown" }: Limit): RequestHandler {
  return async (req, _res, next) => {
    const key = `${name}:${keyOf(req)}`;
    const windowStart = windowStartOf(new Date(), windowMs);
    const rows = await db().$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimitHit" ("key", "windowStart", "count") VALUES (${key}, ${windowStart}, 1)
      ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = "RateLimitHit"."count" + 1
      RETURNING "count"`;
    if ((rows[0]?.count ?? 0) > max) throw new ApiError(ErrorCode.RATE_LIMITED, "Too many attempts. Try again later.");
    next();
  };
}

const FIFTEEN_MIN = 15 * 60 * 1000;
export const loginLimit = rateLimit({ name: "login", max: 20, windowMs: FIFTEEN_MIN });
export const refreshLimit = rateLimit({ name: "refresh", max: 60, windowMs: FIFTEEN_MIN });
export const tokenLimit = rateLimit({ name: "token", max: 20, windowMs: FIFTEEN_MIN });
