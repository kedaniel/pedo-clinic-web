// Plan B6: prices, expenses and the doctor's report (docs/rules/finance.md 2-6). The receptionist records an
// expense but reads no list and no total; guardians reach nothing here.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { expenseCategoriesSchema, expenseListSchema, financeReportSchema, pricesSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
const today = clinicToday();
const yearAgo = new Date(Date.parse(today) - 365 * 86_400_000).toISOString().slice(0, 10);

before(async () => {
  await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.mona = await signIn(call, "+201000000101");
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "doctor") => call(method, path, body, tokens[who]);
const prices = async () => pricesSchema.parse(data(await send("GET", "/prices")));
const report = async (from = yearAgo, to = today) =>
  financeReportSchema.parse(data(await send("GET", `/finance/report?from=${from}&to=${to}`)));

test("only the doctor reads prices, expenses and the report", async () => {
  for (const who of ["reception", "mona"]) {
    assert.equal((await send("GET", "/prices", undefined, who)).status, 403, who);
    assert.equal((await send("GET", `/expenses?from=${today}&to=${today}`, undefined, who)).status, 403, who);
    assert.equal((await send("GET", `/finance/report?from=${today}&to=${today}`, undefined, who)).status, 403, who);
  }
  assert.equal((await send("GET", "/expense-categories", undefined, "mona")).status, 403);
});

test("the doctor sets, changes and removes prices as one grid", async () => {
  const before = await prices();
  const [branch] = before.branches;
  const [type] = before.visitTypes;
  const priced = before.vaccinePrices.find((p) => p.branchId === branch!.id)!;
  const body = {
    visitFees: [{ branchId: branch!.id, visitTypeId: type!.id, amountPiastres: 55_000 }],
    vaccinePrices: [{ branchId: branch!.id, productId: priced.productId, amountPiastres: null }],
    followUpFees: [{ branchId: branch!.id, amountPiastres: 25_000 }],
    governmentFees: [{ branchId: branch!.id, amountPiastres: 7_500 }],
  };
  assert.equal((await send("PUT", "/prices", body, "reception")).status, 403);
  assert.equal((await send("PUT", "/prices", body)).status, 204);
  const after = await prices();
  const fee = after.visitFees.find((f) => f.branchId === branch!.id && f.visitTypeId === type!.id);
  assert.equal(fee?.amountPiastres, 55_000);
  assert.ok(!after.vaccinePrices.some((p) => p.branchId === branch!.id && p.productId === priced.productId));
  assert.equal(after.branches[0]!.governmentVaccineFeePiastres, 7_500);
  assert.equal(after.branches[0]!.followUpFeePiastres, 25_000);
  const unknown = { ...body, governmentFees: [{ branchId: 9999, amountPiastres: 1 }] };
  assert.equal((await send("PUT", "/prices", unknown)).status, 404);
  assert.equal(
    (await send("PUT", "/prices", { ...body, visitFees: [{ ...body.visitFees[0], amountPiastres: -1 }] })).status,
    400,
  );
});

test("the doctor adds a visit type and expense categories; names are unique", async () => {
  assert.equal((await send("POST", "/visit-types", { nameAr: "متابعة", nameEn: "Check-up" })).status, 201);
  assert.equal((await prices()).visitTypes.length, 3);
  assert.equal((await send("POST", "/expense-categories", { name: "Training" }, "reception")).status, 403);
  const made = await send("POST", "/expense-categories", { name: "Training" });
  assert.equal(made.status, 201);
  assert.equal((await send("POST", "/expense-categories", { name: "Training" })).status, 409);
  const id = (data(made) as { id: number }).id;
  assert.equal((await send("PUT", `/expense-categories/${id}`, { name: "Staff training" })).status, 204);
  const cats = expenseCategoriesSchema.parse(data(await send("GET", "/expense-categories", undefined, "reception")));
  assert.ok(cats.categories.some((c) => c.name === "Staff training"));
});

test("the receptionist records an expense; dates in the future are refused; the doctor deletes a mistake", async () => {
  const cats = expenseCategoriesSchema.parse(data(await send("GET", "/expense-categories")));
  const base = {
    branchId: cats.branches[0]!.id,
    categoryId: cats.categories[0]!.id,
    amountPiastres: 12_345,
    note: "Demo",
  };
  assert.equal((await send("POST", "/expenses", { ...base, spentOn: "2999-01-01" }, "reception")).status, 400);
  assert.equal(
    (await send("POST", "/expenses", { ...base, spentOn: today, amountPiastres: 0 }, "reception")).status,
    400,
  );
  const made = await send("POST", "/expenses", { ...base, spentOn: today }, "reception");
  assert.equal(made.status, 201);
  const id = (data(made) as { id: number }).id;
  const list = expenseListSchema.parse(data(await send("GET", `/expenses?from=${today}&to=${today}`)));
  assert.equal(list.expenses.find((e) => e.id === id)?.recordedBy, "RECEPTIONIST");
  assert.equal((await send("DELETE", `/expenses/${id}`, undefined, "reception")).status, 403);
  assert.equal((await send("DELETE", `/expenses/${id}`)).status, 204);
  assert.equal((await send("DELETE", `/expenses/${id}`)).status, 404);
});

test("the report sums collected bills minus discounts, and expenses, per branch and in total", async () => {
  const bill = await db().bill.findFirstOrThrow({ where: { collectedAt: { not: null } }, include: { visit: true } });
  await db().bill.update({
    where: { id: bill.id },
    data: { discountPiastres: 10_000, discountReason: "Demo sibling" },
  });
  const r = await report();
  const bills = await db().bill.findMany({ where: { collectedAt: { not: null } }, include: { lines: true } });
  const lines = bills.flatMap((b) => b.lines).reduce((s, l) => s + l.amountPiastres, 0);
  const expenses = (await db().expense.aggregate({ _sum: { amountPiastres: true } }))._sum.amountPiastres ?? 0;
  assert.equal(r.total.bills, bills.length);
  assert.equal(r.total.incomePiastres, lines - 10_000);
  assert.equal(r.total.expensesPiastres, expenses);
  assert.equal(r.total.netPiastres, lines - 10_000 - expenses);
  assert.equal(
    r.branches.reduce((s, b) => s + b.totals.netPiastres, 0),
    r.total.netPiastres,
  );
  assert.deepEqual(
    r.discounts.map((d) => [d.visitId, d.reason]),
    [[bill.visitId, "Demo sibling"]],
  );
  assert.ok(r.expensesByCategory.length > 0);
  assert.equal((await send("GET", `/finance/report?from=${today}&to=${yearAgo}`)).status, 400);
  assert.equal((await send("GET", `/finance/report?from=2020-01-01&to=${today}`)).status, 400, "over a year");
});
