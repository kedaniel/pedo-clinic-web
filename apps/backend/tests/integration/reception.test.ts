// Plan C: the receptionist registers a child, invites guardians, sends reset codes, closes an account, checks a
// child in, collects the bill once with a reasoned discount, records expenses without totals and reads the daily
// call list. Guardians reach none of it; the doctor does not collect bills.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import {
  billSchema,
  callListSchema,
  childDirectorySchema,
  childGuardiansSchema,
  codeResultSchema,
  deskSchema,
  queueSchema,
  recentChildrenSchema,
} from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
const today = clinicToday();
let branchId = 0;
let visitTypeId = 0;

before(async () => {
  await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.mona = await signIn(call, "+201000000101");
  branchId = (await db().branch.findFirstOrThrow({ orderBy: { id: "asc" } })).id;
  visitTypeId = (await db().visitType.findFirstOrThrow({ orderBy: { id: "asc" } })).id;
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "reception") => call(method, path, body, tokens[who]);
const child = (extra = {}) => ({
  nameAr: "تجربة",
  nameEn: "Demo Test",
  birthDate: "2026-06-01",
  sex: "FEMALE",
  branchId,
  avatar: "lion",
  colour: "sky",
  ...extra,
});

test("the receptionist and the doctor register a child, a guardian cannot; dates in the future are refused", async () => {
  assert.equal((await send("POST", "/children", child({ nameEn: "By doctor" }), "doctor")).status, 201);
  assert.equal((await send("POST", "/children", child(), "mona")).status, 403);
  assert.equal((await send("POST", "/children", child({ birthDate: "2999-01-01" }))).status, 400);
  assert.equal((await send("POST", "/children", child({ avatar: "dragon" }))).status, 400);
  assert.equal((await send("POST", "/children", child())).status, 201);
});

test("inviting returns a code once, resending replaces it, and the guardian list shows the state", async () => {
  const id = (data(await send("POST", "/children", child({ nameEn: "Demo Invite" }))) as { id: number }).id;
  const path = `/children/${id}/guardians`;
  const first = codeResultSchema.parse(
    data(await send("POST", path, { phone: "0100 999 0001", name: "Demo Laila", relationship: "MOTHER" })),
  );
  assert.ok(first.code);
  const again = codeResultSchema.parse(
    data(await send("POST", path, { phone: "+201009990001", name: "Demo Laila", relationship: "MOTHER" })),
  );
  assert.notEqual(again.code, first.code, "a resend replaces the code");
  const accept = await call("POST", "/auth/invites/accept", { token: first.code, password: "a-good-password-1" });
  assert.notEqual(accept.status, 200, "the old code stopped working");
  let list = childGuardiansSchema.parse(data(await send("GET", path)));
  assert.deepEqual(
    list.guardians.map((g) => [g.phone, g.status, Boolean(g.inviteExpiresAt)]),
    [["+201009990001", "INVITED", true]],
  );
  assert.equal(
    (await call("POST", "/auth/invites/accept", { token: again.code, password: "a-good-password-1" })).status,
    200,
  );
  list = childGuardiansSchema.parse(data(await send("GET", path)));
  assert.equal(list.guardians[0]!.status, "ACTIVE");
  assert.equal((await send("POST", path, { phone: "12", name: "x", relationship: "MOTHER" })).status, 400);
  assert.equal((await send("GET", path, undefined, "mona")).status, 403);
});

test("a reset code goes to an active guardian; closing ends her sign-in", async () => {
  const mona = await db().user.findUniqueOrThrow({ where: { phone: "+201000000101" } });
  const reset = await send("POST", `/guardians/${mona.id}/reset-code`);
  assert.equal(reset.status, 201);
  assert.ok((data(reset) as { code: string }).code);
  assert.equal((await send("POST", `/guardians/${mona.id}/reset-code`, undefined, "doctor")).status, 403);
  const karim = await db().user.findUniqueOrThrow({ where: { phone: "+201000000202" } });
  assert.equal((await send("POST", `/guardians/${karim.id}/close`)).status, 204);
  assert.equal((await send("POST", `/guardians/${karim.id}/close`)).status, 404);
  const login = await call("POST", "/auth/login", { login: "+201000000202", password: "demo-password-123" });
  assert.notEqual(login.status, 200);
});

test("check-in opens one visit a day and the desk shows it without clinical detail", async () => {
  const id = (data(await send("POST", "/children", child({ nameEn: "Demo Desk" }))) as { id: number }).id;
  const body = { childId: id, branchId, visitTypeId, reason: "FEVER" };
  assert.equal((await send("POST", "/visits", { ...body, reason: "OTHER" })).status, 400, "Other needs words");
  assert.equal((await send("POST", "/visits", body, "mona")).status, 403);
  assert.equal((await send("POST", "/visits", body)).status, 201);
  assert.equal((await send("POST", "/visits", body)).status, 409, "already checked in today");
  const desk = deskSchema.parse(data(await send("GET", "/desk")));
  const row = desk.visits.find((v) => v.child.id === id)!;
  assert.equal(row.collected, false);
  assert.equal(row.inRoom, false);
  assert.ok(!("kind" in row) && !("weightGrams" in row) && !("reason" in row));
  assert.equal((await send("POST", `/visits/${row.id}/call-in`, {})).status, 403, "only the doctor calls in");
  assert.equal((await send("POST", `/visits/${row.id}/call-in`, {}, "doctor")).status, 204);
  const after = deskSchema.parse(data(await send("GET", "/desk")));
  assert.equal(after.visits.find((v) => v.child.id === id)!.inRoom, true);
  assert.equal(after.visits.find((v) => v.child.id === id)!.seen, false);
  assert.equal((await send("POST", `/visits/${row.id}/finish`, {})).status, 403, "only the doctor finishes");
  assert.equal((await send("POST", `/visits/${row.id}/finish`, {}, "doctor")).status, 204);
  assert.equal((await send("POST", `/visits/${row.id}/finish`, {}, "doctor")).status, 204, "repeating is harmless");
  const done = deskSchema.parse(data(await send("GET", "/desk")));
  assert.equal(done.visits.find((v) => v.child.id === id)!.seen, true);
});

test("the Children page lists everyone A to Z and today's patients, with nothing clinical", async () => {
  const page = childDirectorySchema.parse(data(await send("GET", "/children-directory")));
  const names = page.children.map((c) => c.nameAr);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  assert.ok(page.children.every((c) => !("allergies" in c) && !("weightGrams" in c)));
  const found = childDirectorySchema.parse(data(await send("GET", "/children-directory?q=Demo%20Desk")));
  assert.ok(found.children.length >= 1);
  const recent = recentChildrenSchema.parse(data(await send("GET", "/children-recent", undefined, "doctor")));
  assert.ok(recent.children.some((c) => c.lastVisitOn === recent.today));
  assert.equal((await send("GET", "/children-directory?skip=-5", undefined, "doctor")).status, 200);
});

test("the bill waits for the doctor's marking, takes a reasoned discount, and is collected once", async () => {
  const id = (data(await send("POST", "/children", child({ nameEn: "Demo Bill" }))) as { id: number }).id;
  const visitId = (
    data(await send("POST", "/visits", { childId: id, branchId, visitTypeId, reason: "CHECK_UP" })) as { id: number }
  ).id;
  const fee = await db().visitFee.findUniqueOrThrow({ where: { branchId_visitTypeId: { branchId, visitTypeId } } });
  let bill = billSchema.parse(data(await send("GET", `/visits/${visitId}/bill`)));
  assert.equal(bill.lines[0]!.note, "NOT_MARKED");
  const collect = `/visits/${visitId}/bill/collect`;
  assert.equal((await send("POST", collect, { discountPiastres: 0, discountReason: null })).status, 409);
  await send("PATCH", `/visits/${visitId}`, { kind: "NEW" }, "doctor");
  assert.equal((await send("POST", collect, { discountPiastres: 1000, discountReason: null })).status, 400);
  assert.equal(
    (await send("POST", collect, { discountPiastres: fee.amountPiastres + 1, discountReason: "x" })).status,
    400,
  );
  assert.equal((await send("POST", collect, { discountPiastres: 0, discountReason: null }, "doctor")).status, 403);
  assert.equal((await send("POST", collect, { discountPiastres: 1000, discountReason: "Demo sibling" })).status, 204);
  assert.equal((await send("POST", collect, { discountPiastres: 0, discountReason: null })).status, 409);
  bill = billSchema.parse(data(await send("GET", `/visits/${visitId}/bill`)));
  assert.deepEqual(
    [bill.collected, bill.totalPiastres, bill.discountReason],
    [true, fee.amountPiastres - 1000, "Demo sibling"],
  );
});

test("she sees the expenses she recorded today, never a list of others or a total", async () => {
  const cat = await db().expenseCategory.findFirstOrThrow();
  const body = { spentOn: today, branchId, categoryId: cat.id, amountPiastres: 2_500, note: "Demo water" };
  assert.equal((await send("POST", "/expenses", body)).status, 201);
  const mine = data(await send("GET", "/expenses/mine")) as { expenses: { note: string | null }[] };
  assert.ok(mine.expenses.some((e) => e.note === "Demo water"));
  assert.ok(!("total" in (mine as object)));
  assert.equal((await send("GET", `/expenses?from=${today}&to=${today}`)).status, 403);
});

test("the call list names what is due in 3 days with a message in the guardian's language", async () => {
  const samira = await db().user.findUniqueOrThrow({ where: { phone: "+201000000301" } });
  const link = await db().guardianChild.findFirstOrThrow({ where: { guardianId: samira.id } });
  const inTwo = new Date(Date.parse(today) + 2 * 86_400_000);
  const visit = await db().visit.findFirstOrThrow({ where: { childId: link.childId } });
  await db().visit.update({ where: { id: visit.id }, data: { followUpOn: inTwo } });
  const list = callListSchema.parse(data(await send("GET", "/call-list")));
  const row = list.items.find((i) => i.guardian.id === samira.id && i.due.some((d) => d.kind === "FOLLOW_UP"));
  assert.ok(row, "a follow-up in two days is on the list");
  assert.equal(row.guardian.phone, "+201000000301");
  const keys = list.items.map((i) => `${i.guardian.id}:${i.child.id}:${i.on}`);
  assert.equal(new Set(keys).size, keys.length, "one row per guardian, child and day");
  for (const item of list.items) {
    assert.ok(item.on >= today);
    assert.ok(item.message.length > 0);
  }
  assert.equal((await send("GET", "/call-list", undefined, "doctor")).status, 403);
  assert.equal((await send("GET", "/call-list", undefined, "mona")).status, 403);
});

test("she reads a child's vaccine schedule to print the card, but never plans it", async () => {
  const id = (data(await send("POST", "/children", child({ nameEn: "Demo Card" }))) as { id: number }).id;
  const res = await send("GET", `/children/${id}/vaccines`);
  assert.equal(res.status, 200);
  assert.ok(Array.isArray((data(res) as { products: unknown[] }).products));
  assert.equal((await send("GET", `/children/${id}/vaccine-plan`)).status, 403);
});

test("the doctor checks in a registered child once a day, and never invites (DR-71)", async () => {
  const id = (data(await send("POST", "/children", child({ nameEn: "Doctor child" }), "doctor")) as { id: number }).id;
  const body = { childId: id, branchId, visitTypeId, reason: "FEVER" };
  assert.equal((await send("POST", "/visits", { ...body, reason: undefined }, "doctor")).status, 400, "needs a reason");
  assert.equal((await send("POST", "/visits", { ...body, reason: "OTHER" }, "doctor")).status, 400, "needs words");
  assert.equal((await send("POST", "/visits", body, "doctor")).status, 201);
  assert.equal((await send("POST", "/visits", body, "doctor")).status, 409);
  assert.equal(await db().visit.count({ where: { childId: id } }), 1);
  const queue = queueSchema.parse(data(await send("GET", "/queue", undefined, "doctor")));
  const row = queue.visits.find((v) => v.child.id === id);
  assert.deepEqual([row?.branch.id, row?.calledInAt], [branchId, null], "waiting under the chosen branch");
  const invite = { phone: "0100 999 0077", name: "Demo", relationship: "MOTHER" };
  assert.equal((await send("POST", `/children/${id}/guardians`, invite, "doctor")).status, 403);
});
