// Plan A5: reminder settings and the daily run on the demo families. Senders are fakes: nothing leaves.
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { dueSoonSchema, reminderSettingsSchema, sessionSchema } from "@pedo/shared";
import { createCatalogue } from "../../scripts/demo/catalogue.ts";
import { createFamilies } from "../../scripts/demo/families.ts";
import { inviteGuardian } from "../../src/lib/accounts/guardians.ts";
import { acceptInvite, createInvite } from "../../src/lib/auth/invites.ts";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { pickReminders } from "../../src/lib/reminders/pick.ts";
import { sendDueReminders, type Senders } from "../../src/lib/reminders/send.ts";
import { resetDb, useServer } from "./helpers.ts";

const { call } = useServer();
const PASSWORD = "demo-password-123";
const tokens: Record<string, string> = {};
const SUB = { endpoint: "https://push.example.test/abc", keys: { p256dh: "key", auth: "secret" } };

async function signIn(login: string): Promise<string> {
  const res = await call("POST", "/auth/login", { login, password: PASSWORD });
  return sessionSchema.parse((res.body as unknown as { data: unknown }).data).accessToken;
}

before(async () => {
  await resetDb();
  await acceptInvite(await createInvite({ email: "d@example.test", name: "D", role: "DOCTOR" }), PASSWORD);
  await acceptInvite(await createInvite({ email: "r@example.test", name: "R", role: "RECEPTIONIST" }), PASSWORD);
  const doctorId = (await db().user.findUniqueOrThrow({ where: { email: "d@example.test" } })).id;
  const receptionistId = (await db().user.findUniqueOrThrow({ where: { email: "r@example.test" } })).id;
  const guardians = await db().$transaction(async (tx) =>
    createFamilies(tx, await createCatalogue(tx), { doctorId, receptionistId }, clinicToday()),
  );
  for (const g of guardians) {
    const { code } = await inviteGuardian(g);
    if (code && g.active) await acceptInvite(code, PASSWORD);
  }
  tokens.karim = await signIn("+201000000202");
  tokens.mona = await signIn("+201000000101");
  tokens.reception = await signIn("r@example.test");
});

beforeEach(async () => {
  await db().reminderSent.deleteMany();
  await db().pushSubscription.deleteMany();
  await db().user.updateMany({ data: { emailReminders: false } });
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;

function fakeSenders(fail = false) {
  const sent: string[] = [];
  const senders: Senders = {
    push: async (sub, payload) => {
      if (fail) throw new Error("push service down");
      sent.push(`push ${sub.endpoint} ${JSON.stringify(payload)}`);
      return "sent";
    },
    email: async (to, subject) => {
      sent.push(`email ${to} ${subject}`);
    },
  };
  return { sent, senders };
}

test("settings: push subscription and email opt-in, guardians only", async () => {
  assert.equal((await call("POST", "/me/push-subscriptions", SUB, tokens.karim)).status, 204);
  assert.equal(await db().pushSubscription.count(), 1);
  const put = await call("PUT", "/me/reminders/email", { email: "Karim@Example.test", enabled: true }, tokens.karim);
  const settings = reminderSettingsSchema.parse(data(put));
  assert.deepEqual(settings, {
    pushKey: null,
    emailAvailable: false,
    email: "karim@example.test",
    emailReminders: true,
  });
  const taken = await call("PUT", "/me/reminders/email", { email: "d@example.test", enabled: true }, tokens.mona);
  assert.equal(taken.status, 409);
  assert.equal((await call("GET", "/me/reminders", undefined, tokens.reception)).status, 403);
  const other = await call("DELETE", "/me/push-subscriptions", { endpoint: SUB.endpoint }, tokens.mona);
  assert.equal(other.status, 204);
  assert.equal(await db().pushSubscription.count(), 1, "only her own subscription can be removed");
  await call("DELETE", "/me/push-subscriptions", { endpoint: SUB.endpoint }, tokens.karim);
  assert.equal(await db().pushSubscription.count(), 0);
});

test("the daily run sends each due item once per channel, and retries a failed send", async () => {
  await call("POST", "/me/push-subscriptions", SUB, tokens.karim);
  await call("PUT", "/me/reminders/email", { email: "karim@example.test", enabled: true }, tokens.karim);
  const due = dueSoonSchema.parse(data(await call("GET", "/me/due-soon", undefined, tokens.karim)));
  const expected = pickReminders(due.items, due.today).length;
  assert.ok(expected > 0, "the demo family has something due");

  const failing = fakeSenders(true);
  assert.equal(await sendDueReminders(new Date(), failing.senders), expected, "email went out, push failed");
  const first = fakeSenders();
  assert.equal(await sendDueReminders(new Date(), first.senders), expected, "the failed push is retried");
  assert.ok(first.sent.every((s) => s.startsWith("push")));
  assert.ok(
    first.sent.every((s) => !/diagnos|allerg/i.test(s)),
    "no medical detail beyond the vaccine and date",
  );
  assert.equal(await sendDueReminders(new Date(), fakeSenders().senders), 0, "nothing twice");
});

test("closed accounts and guardians who did not opt in get nothing", async () => {
  const { sent, senders } = fakeSenders();
  assert.equal(await sendDueReminders(new Date(), senders), 0);
  assert.deepEqual(sent, []);
});

test("the daily trigger is off without a job token", async () => {
  assert.equal((await call("POST", "/jobs/run")).status, 404);
});
