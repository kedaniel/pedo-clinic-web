// The doctor's money screens (plan B6, docs/rules/finance.md 2-6): prices, visit types, expense categories,
// expenses and the report. The receptionist may record an expense but never reads a list or a total.
import { Router } from "express";
import {
  categoryRequestSchema,
  expenseRequestSchema,
  namePairRequestSchema,
  pricesRequestSchema,
  reportRangeSchema,
  type ExpenseCategories,
  type ExpenseList,
  type FinanceReport,
  type Prices,
} from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { clinicToday } from "../lib/days.ts";
import { deleteExpense, listExpenses, readCategories, recordExpense, saveCategory } from "../lib/finance/expenses.ts";
import { createVisitType, readPrices, savePrices } from "../lib/finance/prices.ts";
import { financeReport } from "../lib/finance/report.ts";
import { idParam, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";

export const financeRouter = Router();
const prices = requireCapability("price.set");
const report = requireCapability("finance.report");
const categories = requireCapability("expense.manageCategories");
const range = (query: unknown) => parseOr400(reportRangeSchema, query);

financeRouter.get("/prices", ...prices, async (_req, res) => {
  ok<Prices>(res, await readPrices());
});

financeRouter.put("/prices", ...prices, async (req, res) => {
  await savePrices(parseOr400(pricesRequestSchema, req.body));
  noContent(res);
});

financeRouter.post("/visit-types", ...prices, async (req, res) => {
  ok(res, { id: await createVisitType(parseOr400(namePairRequestSchema, req.body)) }, 201);
});

financeRouter.get("/expense-categories", ...requireCapability("expense.record"), async (_req, res) => {
  ok<ExpenseCategories>(res, await readCategories());
});

financeRouter.post("/expense-categories", ...categories, async (req, res) => {
  ok(res, { id: await saveCategory(null, parseOr400(categoryRequestSchema, req.body).name) }, 201);
});

financeRouter.put("/expense-categories/:id", ...categories, async (req, res) => {
  await saveCategory(idParam(req), parseOr400(categoryRequestSchema, req.body).name);
  noContent(res);
});

financeRouter.post("/expenses", ...requireCapability("expense.record"), async (req, res) => {
  const input = parseOr400(expenseRequestSchema, req.body);
  ok(res, { id: await recordExpense(authOf(res).userId, input, clinicToday()) }, 201);
});

financeRouter.get("/expenses", ...report, async (req, res) => {
  const { from, to } = range(req.query);
  ok<ExpenseList>(res, await listExpenses(from, to));
});

financeRouter.delete("/expenses/:id", ...report, async (req, res) => {
  await deleteExpense(idParam(req));
  noContent(res);
});

financeRouter.get("/finance/report", ...report, async (req, res) => {
  const { from, to } = range(req.query);
  ok<FinanceReport>(res, await financeReport(from, to));
});
