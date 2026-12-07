import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { sweepExpired } from "../../src/lib/auth/sweep.ts";
import { db, disconnectDb } from "../../src/lib/db.ts";
import { release, tryAcquire } from "../../src/lib/scheduler/lease.ts";
import { resetDb } from "./helpers.ts";

beforeEach(resetDb);
after(disconnectDb);

test("the database refuses an email that is not lowercase", async () => {
  await assert.rejects(db().user.create({ data: { email: "Mixed@Example.test", name: "x", role: "DOCTOR" } }));
});

test("the session time zone is UTC", async () => {
  const rows = await db().$queryRaw<{ TimeZone: string }[]>`SHOW TIME ZONE`;
  assert.equal(rows[0]?.TimeZone, "UTC");
});

test("only one instance wins a scheduler lease, and a released lease waits for its interval", async () => {
  const hour = 60 * 60 * 1000;
  assert.equal(await tryAcquire("job", hour, 60_000), true);
  assert.equal(await tryAcquire("job", hour, 60_000), false);
  await release("job");
  assert.equal(await tryAcquire("job", hour, 60_000), false, "not due yet");
  assert.equal(await tryAcquire("job", hour, 60_000, new Date(Date.now() + 2 * hour)), true);
});

test("the sweep deletes expired token rows only", async () => {
  const user = await db().user.create({ data: { email: "sweep@example.test", name: "x", role: "DOCTOR" } });
  const past = new Date(Date.now() - 1000);
  const future = new Date(Date.now() + 60_000);
  await db().inviteToken.createMany({
    data: [
      { userId: user.id, tokenHash: "a", expiresAt: past },
      { userId: user.id, tokenHash: "b", expiresAt: future },
    ],
  });
  const counts = await sweepExpired();
  assert.equal(counts.invites, 1);
  assert.equal(await db().inviteToken.count(), 1);
});
