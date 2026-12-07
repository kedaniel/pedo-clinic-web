import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { sessionSchema, sessionUserSchema, type Session } from "@pedo/shared";
import { createInvite } from "../../src/lib/auth/invites.ts";
import { createPasswordReset } from "../../src/lib/auth/password-reset.ts";
import { db } from "../../src/lib/db.ts";
import { resetDb, useServer } from "./helpers.ts";

const { call } = useServer();
const EMAIL = "doctor@example.test";
const PASSWORD = "correct-horse-battery";

async function signUp(): Promise<Session> {
  const token = await createInvite({ email: EMAIL, name: "Test Doctor", role: "DOCTOR" });
  assert.equal((await call("POST", "/auth/invites/accept", { token, password: PASSWORD })).status, 200);
  const res = await call("POST", "/auth/login", { login: "Doctor@Example.test ", password: PASSWORD });
  assert.equal(res.status, 200);
  return sessionSchema.parse((res.body as unknown as { data: unknown }).data);
}

beforeEach(resetDb);

test("invite, accept, sign in, read /me", async () => {
  const session = await signUp();
  const me = await call("GET", "/me", undefined, session.accessToken);
  const user = sessionUserSchema.parse((me.body as unknown as { data: unknown }).data);
  assert.deepEqual(user, {
    id: session.user.id,
    email: EMAIL,
    phone: null,
    name: "Test Doctor",
    role: "DOCTOR",
    language: "AR",
  });
});

test("an invite works once", async () => {
  const token = await createInvite({ email: EMAIL, name: "Test Doctor", role: "DOCTOR" });
  assert.equal((await call("POST", "/auth/invites/accept", { token, password: PASSWORD })).status, 200);
  const again = await call("POST", "/auth/invites/accept", { token, password: PASSWORD });
  assert.equal(again.status, 400);
});

test("a wrong password does not touch the refresh token", async () => {
  const session = await signUp();
  assert.equal((await call("POST", "/auth/login", { login: EMAIL, password: "wrong-password" })).status, 401);
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: session.refreshToken })).status, 200);
});

test("refresh rotation survives a lost reply, and the old token dies once the new one is used", async () => {
  const first = await signUp();
  const lost = await call("POST", "/auth/refresh", { refreshToken: first.refreshToken });
  assert.equal(lost.status, 200);
  const retry = await call("POST", "/auth/refresh", { refreshToken: first.refreshToken });
  assert.equal(retry.status, 200, "presented token stays valid until its successor is used");
  const successor = (retry.body as unknown as { data: Session }).data.refreshToken;
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: successor })).status, 200);
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: first.refreshToken })).status, 401);
  assert.ok((await db().refreshToken.count()) <= 2, "at most two rows per person");
});

test("logout-all ends access tokens at once and every refresh token", async () => {
  const session = await signUp();
  assert.equal((await call("POST", "/auth/logout-all", undefined, session.accessToken)).status, 204);
  assert.equal((await call("GET", "/me", undefined, session.accessToken)).status, 401);
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: session.refreshToken })).status, 401);
});

test("password reset sets the password and signs out everywhere", async () => {
  const session = await signUp();
  const token = await createPasswordReset(EMAIL);
  assert.ok(token);
  const res = await call("POST", "/auth/password-reset/confirm", { token, password: "a-brand-new-password" });
  assert.equal(res.status, 200);
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: session.refreshToken })).status, 401);
  const fresh = sessionSchema.parse((res.body as unknown as { data: unknown }).data);
  assert.equal((await call("GET", "/me", undefined, fresh.accessToken)).status, 200, "signed in on this device");
  assert.equal((await call("POST", "/auth/login", { login: EMAIL, password: "a-brand-new-password" })).status, 200);
});

test("login is rate limited in the error envelope", async () => {
  let last = 0;
  for (let i = 0; i < 21; i++) last = (await call("POST", "/auth/login", { login: EMAIL, password: "x" })).status;
  assert.equal(last, 429);
});
