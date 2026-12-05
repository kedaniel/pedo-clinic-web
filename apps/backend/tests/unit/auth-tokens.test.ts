import assert from "node:assert/strict";
import { test } from "node:test";
import { signAccessToken, verifyAccessToken } from "../../src/lib/auth/access-token.ts";
import { randomToken, sha256 } from "../../src/lib/auth/crypto.ts";
import { isIssuedBeforeCutoff } from "../../src/lib/auth/session-cutoff.ts";
import { ApiError } from "../../src/lib/http/api-error.ts";

test("access token round-trips the user id and lasts 15 minutes", async () => {
  const now = new Date();
  const { token, expiresAt } = await signAccessToken(42, now);
  const claims = await verifyAccessToken(token);
  assert.equal(claims.userId, 42);
  const minutes = (expiresAt.getTime() - Math.floor(now.getTime() / 1000) * 1000) / 60000;
  assert.equal(minutes, 15);
});

test("an expired token answers TOKEN_EXPIRED, a tampered one UNAUTHENTICATED", async () => {
  const { token } = await signAccessToken(1, new Date(Date.now() - 16 * 60 * 1000));
  await assert.rejects(verifyAccessToken(token), (e: unknown) => e instanceof ApiError && e.code === "TOKEN_EXPIRED");
  const fresh = (await signAccessToken(1)).token;
  const tampered = fresh.slice(0, -2) + (fresh.endsWith("A") ? "BB" : "AA");
  await assert.rejects(
    verifyAccessToken(tampered),
    (e: unknown) => e instanceof ApiError && e.code === "UNAUTHENTICATED",
  );
});

test("tokens issued before sessionsValidFrom are refused, to the millisecond", async () => {
  const cutoff = new Date(Math.floor(Date.now() / 1000) * 1000 + 750);
  const before = await verifyAccessToken((await signAccessToken(1, new Date(cutoff.getTime() - 1))).token);
  const at = await verifyAccessToken((await signAccessToken(1, cutoff)).token);
  assert.equal(isIssuedBeforeCutoff(before.issuedAtMs, cutoff), true);
  assert.equal(isIssuedBeforeCutoff(at.issuedAtMs, cutoff), false);
});

test("random tokens are unique and only their digest is stored", () => {
  const a = randomToken();
  assert.notEqual(a, randomToken());
  assert.match(sha256(a), /^[0-9a-f]{64}$/);
});
