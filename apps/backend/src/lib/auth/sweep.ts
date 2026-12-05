// Deletes expired token rows and old rate-limit windows. Run by the scheduler (src/lib/scheduler/).
import { config } from "../config.ts";
import { db } from "../db.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_KEEP_MS = DAY_MS;

export async function sweepExpired(now = new Date()): Promise<Record<string, number>> {
  const graceStart = new Date(now.getTime() - config().auth.refreshGraceDays * DAY_MS);
  const [refresh, invites, resets, rateLimits] = await db().$transaction([
    db().refreshToken.deleteMany({ where: { OR: [{ expiresAt: { lte: now } }, { rotatedAt: { lte: graceStart } }] } }),
    db().inviteToken.deleteMany({ where: { expiresAt: { lte: now } } }),
    db().passwordResetToken.deleteMany({ where: { expiresAt: { lte: now } } }),
    db().rateLimitHit.deleteMany({ where: { windowStart: { lte: new Date(now.getTime() - RATE_LIMIT_KEEP_MS) } } }),
  ]);
  return { refresh: refresh.count, invites: invites.count, resets: resets.count, rateLimits: rateLimits.count };
}
