// The doctor's Finances (plan B6, finance.md 2-6; one section since Karen, 2026-12-10): income and profit,
// expenses (salaries included) and prices, one tab each. The
// report and the expenses share a range: today, this month, last month or any days up to a year.
import { useState } from "react";
import { useLang } from "../../i18n/i18n.ts";
import { Page } from "../guardian/parts.tsx";
import { ExpensesTab } from "./finance-expenses.tsx";
import { localToday, rangeOf, type RangePreset } from "./finance-models.ts";
import { PricesTab } from "./finance-prices.tsx";
import { ReportTab } from "./finance-report.tsx";
import { staffHref, type FinanceTab } from "./routes.ts";

export type Range = { from: string; to: string };

const TABS = [
  ["report", "fin.report"],
  ["expenses", "fin.expenses"],
  ["prices", "fin.prices"],
] as const;

const PRESETS = [
  ["today", "fin.today"],
  ["month", "fin.month"],
  ["lastMonth", "fin.lastMonth"],
] as const;

const pill = (on: boolean) =>
  `flex min-h-11 items-center rounded-control px-4 font-extrabold ${on ? "bg-primary text-on-primary" : "bg-surface-sunken"}`;

function RangePicker({ range, onChange }: { range: Range; onChange: (r: Range) => void }) {
  const { t } = useLang();
  const today = localToday();
  const dateBox = (key: keyof Range, label: string) => (
    <label className="grid gap-1">
      <span className="text-sm font-bold">{label}</span>
      <input
        type="date"
        max={today}
        value={range[key]}
        onChange={(e) => e.target.value && onChange({ ...range, [key]: e.target.value })}
        className="min-h-11 rounded-control border-2 border-border bg-surface px-3"
      />
    </label>
  );
  return (
    <div className="flex flex-wrap items-end gap-2">
      {PRESETS.map(([preset, label]) => {
        const r = rangeOf(preset as RangePreset, today);
        const on = r.from === range.from && r.to === range.to;
        return (
          <button key={preset} type="button" aria-pressed={on} className={pill(on)} onClick={() => onChange(r)}>
            {t(label)}
          </button>
        );
      })}
      {dateBox("from", t("fin.from"))}
      {dateBox("to", t("fin.to"))}
    </div>
  );
}

export function FinanceScreen({ tab }: { tab: FinanceTab }) {
  const { t } = useLang();
  const [range, setRange] = useState(() => rangeOf("month", localToday()));
  return (
    <Page title={t("fin.title")}>
      <nav aria-label={t("fin.title")} className="flex flex-wrap gap-2">
        {TABS.map(([name, label]) => (
          <a
            key={name}
            href={staffHref({ name: "finance", tab: name })}
            aria-current={tab === name ? "page" : undefined}
            className={pill(tab === name)}
          >
            {t(label)}
          </a>
        ))}
      </nav>
      {tab === "prices" ? null : <RangePicker range={range} onChange={setRange} />}
      {tab === "report" ? <ReportTab range={range} /> : null}
      {tab === "expenses" ? <ExpensesTab range={range} /> : null}
      {tab === "prices" ? <PricesTab /> : null}
    </Page>
  );
}
