// Expenses and their categories (finance.md 5). The doctor and the receptionist record; only the doctor reads
// the list, deletes a mistake and edits categories. Amounts in piastres.
import { ErrorCode, type ExpenseCategories, type ExpenseList, type ExpenseRequest } from "@pedo/shared";
import { db } from "../db.ts";
import { dateOf, dayOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";

const code = (err: unknown) => (err as { code?: string }).code;

export async function readCategories(): Promise<ExpenseCategories> {
  const [branches, categories] = await Promise.all([
    db().branch.findMany({ orderBy: { id: "asc" }, select: { id: true, nameAr: true, nameEn: true } }),
    db().expenseCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { branches, categories };
}

export async function saveCategory(id: number | null, name: string): Promise<number> {
  try {
    const row =
      id === null
        ? await db().expenseCategory.create({ data: { name }, select: { id: true } })
        : await db().expenseCategory.update({ where: { id }, data: { name }, select: { id: true } });
    return row.id;
  } catch (err) {
    if (code(err) === "P2002") throw new ApiError(ErrorCode.CONFLICT, "This category already exists.");
    if (code(err) === "P2025") throw notFound("Category");
    throw err;
  }
}

/** An expense dated today or up to a year back; never in the future. */
export async function recordExpense(userId: number, input: ExpenseRequest, today: string): Promise<number> {
  const yearAgo = new Date(Date.parse(today) - 366 * 86_400_000).toISOString().slice(0, 10);
  if (input.spentOn > today || input.spentOn < yearAgo) {
    throw new ApiError(ErrorCode.VALIDATION_FAILED, "spentOn: must be today or within the last year.");
  }
  try {
    const row = await db().expense.create({
      data: { ...input, spentOn: dateOf(input.spentOn), createdById: userId },
      select: { id: true },
    });
    return row.id;
  } catch (err) {
    if (code(err) === "P2003") throw notFound("Branch or category");
    throw err;
  }
}

export async function listExpenses(from: string, to: string): Promise<ExpenseList> {
  const rows = await db().expense.findMany({
    where: { spentOn: { gte: dateOf(from), lte: dateOf(to) } },
    orderBy: [{ spentOn: "desc" }, { id: "desc" }],
    take: 500,
    select: {
      id: true,
      spentOn: true,
      branchId: true,
      amountPiastres: true,
      note: true,
      category: { select: { name: true } },
      createdBy: { select: { name: true } },
    },
  });
  return {
    expenses: rows.map(({ category, createdBy, spentOn, ...e }) => ({
      ...e,
      spentOn: dayOf(spentOn),
      category: category.name,
      recordedBy: createdBy?.name ?? null,
    })),
  };
}

export async function deleteExpense(id: number): Promise<void> {
  const { count } = await db().expense.deleteMany({ where: { id } });
  if (count === 0) throw notFound("Expense");
}

/** What this user recorded today, without a sum: the receptionist never sees totals (finance.md 4). */
export async function listMyExpensesToday(userId: number, today: string) {
  const rows = await db().expense.findMany({
    where: { createdById: userId, spentOn: dateOf(today) },
    orderBy: { id: "desc" },
    select: { id: true, branchId: true, amountPiastres: true, note: true, category: { select: { name: true } } },
  });
  return { expenses: rows.map(({ category, ...e }) => ({ ...e, category: category.name })) };
}
