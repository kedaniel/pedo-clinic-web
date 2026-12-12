// The Finances spreadsheet (Karen chose CSV, 2026-12-11): totals per branch, discounts with reasons and every
// expense for the chosen days. UTF-8 with a byte-order mark so Excel shows Arabic; amounts in pounds as plain
// numbers so the sheet can add them up. Pure: tested without a browser.
import type { ExpenseList, FinanceReport } from "@pedo/shared";

type Words = {
  title: string;
  total: string;
  rows: { key: keyof FinanceReport["total"]; label: string }[];
  discounts: [string, string, string, string];
  expenses: [string, string, string, string, string, string];
};

/** One CSV cell: quoted when it holds a comma, quote or line break; a leading = + - @ is defused for spreadsheets. */
export function cell(value: string | number): string {
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const pounds = (piastres: number) => piastres / 100;
const row = (cells: (string | number)[]) => cells.map(cell).join(",");

export function financeCsv(
  report: FinanceReport,
  expenses: ExpenseList["expenses"],
  words: Words,
  branchName: (id: number) => string,
): string {
  const columns = [
    ...report.branches.map((b) => ({ name: branchName(b.id), totals: b.totals })),
    { name: words.total, totals: report.total },
  ];
  const lines = [
    row([words.title, report.from, report.to]),
    "",
    row(["", ...columns.map((c) => c.name)]),
    ...words.rows.map((r) =>
      row([r.label, ...columns.map((c) => (r.key === "bills" ? c.totals.bills : pounds(c.totals[r.key])))]),
    ),
    "",
    row(words.discounts),
    ...report.discounts.map((d) => row([d.on, branchName(d.branchId), pounds(d.amountPiastres), d.reason])),
    "",
    row(words.expenses),
    ...expenses.map((e) =>
      row([e.spentOn, branchName(e.branchId), e.category, pounds(e.amountPiastres), e.note ?? "", e.recordedBy ?? ""]),
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
