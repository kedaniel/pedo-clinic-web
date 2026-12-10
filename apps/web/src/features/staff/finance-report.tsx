// The doctor's report (finance.md 6): income, expenses and net per branch and in total for the chosen range,
// the discounts with their reasons (finance.md 4) and expenses by category.
import type { FinanceReport } from "@pedo/shared";
import { Card } from "../../design/card.tsx";
import { useFinanceReport } from "../../hooks/use-finance.ts";
import { formatDay, formatMoney, useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { ProfitChart } from "./finance-chart.tsx";
import type { Range } from "./finance.tsx";

type Totals = FinanceReport["total"];

const ROWS = [
  ["feesPiastres", "fin.fees"],
  ["vaccinesPiastres", "fin.vaccines"],
  ["discountsPiastres", "fin.discounts"],
  ["incomePiastres", "fin.income"],
  ["expensesPiastres", "fin.expensesTotal"],
  ["netPiastres", "fin.net"],
] as const;

const DEDUCTIONS = new Set<string>(["discountsPiastres", "expensesPiastres"]);

type Column = { key: string; name: string; totals: Totals };

function MoneyRows({ columns }: { columns: Column[] }) {
  const { lang, t } = useLang();
  return (
    <>
      {ROWS.map(([key, label]) => (
        <tr key={key} className={`border-t-2 border-surface-sunken ${key === "netPiastres" ? "font-black" : ""}`}>
          <th scope="row" className="p-3 text-start font-bold">
            {t(label)}
          </th>
          {columns.map((c) => (
            <td key={c.key} className="p-3">
              {(DEDUCTIONS.has(key) && c.totals[key] > 0 ? "−" : "") + formatMoney(lang, c.totals[key])}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function TotalsTable({ report }: { report: FinanceReport }) {
  const { lang, t } = useLang();
  const columns: Column[] = [
    ...report.branches.map((b) => ({ key: String(b.id), name: lang === "ar" ? b.nameAr : b.nameEn, totals: b.totals })),
    { key: "total", name: t("fin.total"), totals: report.total },
  ];
  return (
    <div className="overflow-x-auto rounded-card bg-surface p-2">
      <table className="w-full border-collapse text-end tabular-nums">
        <thead>
          <tr>
            <th scope="col" className="p-3 text-start">
              <span className="sr-only">{t("fin.line")}</span>
            </th>
            {columns.map((c) => (
              <th key={c.key} scope="col" className="p-3 font-extrabold">
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t-2 border-surface-sunken">
            <th scope="row" className="p-3 text-start font-bold">
              {t("fin.bills")}
            </th>
            {columns.map((c) => (
              <td key={c.key} className="p-3">
                {c.totals.bills.toLocaleString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}
              </td>
            ))}
          </tr>
          <MoneyRows columns={columns} />
        </tbody>
      </table>
    </div>
  );
}

function Details({ report }: { report: FinanceReport }) {
  const { lang, t } = useLang();
  const branch = (id: number) => report.branches.find((b) => b.id === id);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={t("fin.discountList")}>
        {report.discounts.length === 0 ? (
          <p className="text-text-muted">{t("fin.noDiscounts")}</p>
        ) : (
          <ul className="grid gap-2">
            {report.discounts.map((d) => (
              <li key={d.visitId} className="grid rounded-card bg-surface-sunken px-4 py-2">
                <span className="font-bold">
                  {formatMoney(lang, d.amountPiastres)} · {formatDay(lang, d.on)} ·{" "}
                  {lang === "ar" ? branch(d.branchId)?.nameAr : branch(d.branchId)?.nameEn}
                </span>
                <span dir="auto">{d.reason}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={t("fin.byCategory")}>
        {report.expensesByCategory.length === 0 ? (
          <p className="text-text-muted">{t("fin.noExpenses")}</p>
        ) : (
          <ul className="grid gap-1">
            {report.expensesByCategory.map((c) => (
              <li key={c.category} className="flex justify-between gap-3 tabular-nums">
                <span dir="auto">{c.category}</span>
                <span className="font-bold">{formatMoney(lang, c.amountPiastres)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export function ReportTab({ range }: { range: Range }) {
  const query = useFinanceReport(range);
  return (
    <Async query={query}>
      {(report) => (
        <>
          <ProfitChart report={report} />
          <TotalsTable report={report} />
          <Details report={report} />
        </>
      )}
    </Async>
  );
}
