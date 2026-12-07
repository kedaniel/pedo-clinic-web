// Plan F3: guardians join with a WhatsApp invitation code, sign in with their mobile number, reset with a code
// from the receptionist, and lose access at once when their account closes. Plan F2: scope and capability gates.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import express from "express";
import { formatCode, sessionSchema, type Session } from "@pedo/shared";
import { closeGuardian, createGuardianResetCode, inviteGuardian } from "../../src/lib/accounts/guardians.ts";
import { authOf } from "../../src/lib/auth/require-auth.ts";
import { db } from "../../src/lib/db.ts";
import { errorHandler } from "../../src/lib/http/error-handler.ts";
import { requireCapability } from "../../src/lib/permissions/gates.ts";
import { childScope } from "../../src/lib/permissions/scope.ts";
import { resetDb, useServer } from "./helpers.ts";

const { call } = useServer();
const PHONE = "+201001234567";
const PASSWORD = "guardian-password-1";

async function twoChildren(): Promise<[number, number]> {
  const branch = await db().branch.create({
    data: { code: "b", nameAr: "فرع", nameEn: "B", addressAr: "-", addressEn: "-", whatsappPhone: "+201000000000" },
  });
  const make = (nameAr: string) =>
    db().child.create({
      data: { nameAr, birthDate: new Date("2025-05-01"), sex: "MALE", branchId: branch.id, avatar: "a", colour: "c" },
    });
  return [(await make("أ")).id, (await make("ب")).id];
}

async function join(childId: number): Promise<Session> {
  const { code } = await inviteGuardian({ childId, phone: PHONE, name: "Fake Mother", relationship: "MOTHER" });
  assert.ok(code);
  // Typed the way a mother would: lowercase, with the dash from the WhatsApp message.
  const typed = formatCode(code).toLowerCase();
  const accepted = await call("POST", "/auth/invites/accept", { token: typed, password: PASSWORD });
  assert.equal(accepted.status, 200);
  const joined = sessionSchema.parse((accepted.body as unknown as { data: unknown }).data);
  assert.equal((await call("GET", "/children", undefined, joined.accessToken)).status, 200, "signed in by the code");
  const res = await call("POST", "/auth/login", { login: "0100 123 4567", password: PASSWORD });
  assert.equal(res.status, 200);
  return sessionSchema.parse((res.body as unknown as { data: unknown }).data);
}

beforeEach(resetDb);

test("a guardian joins with a code and signs in with her local mobile number", async () => {
  const [first] = await twoChildren();
  const session = await join(first);
  assert.equal(session.user.role, "GUARDIAN");
  assert.equal(session.user.phone, PHONE);
});

test("an invitation code works once, and a resend replaces it", async () => {
  const [first] = await twoChildren();
  const input = { childId: first, phone: PHONE, name: "Fake Mother", relationship: "MOTHER" } as const;
  const old = (await inviteGuardian(input)).code!;
  const fresh = (await inviteGuardian(input)).code!;
  assert.equal((await call("POST", "/auth/invites/accept", { token: old, password: PASSWORD })).status, 400);
  assert.equal((await call("POST", "/auth/invites/accept", { token: fresh, password: PASSWORD })).status, 200);
  assert.equal((await call("POST", "/auth/invites/accept", { token: fresh, password: PASSWORD })).status, 400);
});

test("a second child joins an existing account without a new code", async () => {
  const [first, second] = await twoChildren();
  await join(first);
  const again = await inviteGuardian({ childId: second, phone: PHONE, name: "Fake Mother", relationship: "MOTHER" });
  assert.equal(again.code, null);
});

test("a staff number cannot be invited as a guardian", async () => {
  const [first] = await twoChildren();
  await db().user.create({ data: { role: "RECEPTIONIST", email: "r@example.test", phone: PHONE, name: "R" } });
  const input = { childId: first, phone: PHONE, name: "x", relationship: "MOTHER" } as const;
  await assert.rejects(inviteGuardian(input), /another account/);
});

test("a reset code from the receptionist sets a new password and signs her out", async () => {
  const [first] = await twoChildren();
  const session = await join(first);
  const code = await createGuardianResetCode(session.user.id);
  const reset = await call("POST", "/auth/password-reset/confirm", { token: code, password: "new-password-123" });
  assert.equal(reset.status, 200);
  assert.equal((await call("GET", "/me", undefined, session.accessToken)).status, 401);
  assert.equal((await call("POST", "/auth/login", { login: PHONE, password: "new-password-123" })).status, 200);
});

test("a closed account cannot sign in, and its open session ends at once", async () => {
  const [first] = await twoChildren();
  const session = await join(first);
  await closeGuardian(session.user.id);
  assert.equal((await call("GET", "/me", undefined, session.accessToken)).status, 401);
  assert.equal((await call("POST", "/auth/login", { login: PHONE, password: PASSWORD })).status, 401);
  assert.equal((await call("POST", "/auth/refresh", { refreshToken: session.refreshToken })).status, 401);
});

test("a guardian's scope holds only her children; staff see all", async () => {
  const [first] = await twoChildren();
  const session = await join(first);
  const mine = await db().child.findMany({ where: childScope({ userId: session.user.id, role: "GUARDIAN" }) });
  assert.deepEqual(
    mine.map((c) => c.id),
    [first],
  );
  assert.equal((await db().child.findMany({ where: childScope({ userId: 1, role: "DOCTOR" }) })).length, 2);
});

test("a capability gate answers 403 to a role without it", async () => {
  const [first] = await twoChildren();
  const session = await join(first);
  const app = express();
  app.get("/probe", ...requireCapability("child.register"), (_req, res) => res.json({ data: authOf(res).role }));
  app.use(errorHandler);
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const { port } = server.address() as { port: number };
  const res = await fetch(`http://127.0.0.1:${port}/probe`, {
    headers: { authorization: `Bearer ${session.accessToken}` },
  });
  server.close();
  assert.equal(res.status, 403);
});
