// Profit at a glance (Karen, 2026-12-10): for each branch and the total, three bars for income, expenses and
// profit, scaled to the largest amount. Plain bars with the amount written beside them, so they read in Arabic
// and English and need no chart package.
import type { FinanceReport } from "@pedo/shared";
import { Card } from "../../design/card.tsx";
import { formatMoney, useLang } from "../../i18n/i18n.ts";
import type { MessageKey } from "../../i18n/messages.ts";

type Totals = FinanceReport["total"];
type Bar = { label: MessageKey; amount: number; colour: string };

function barsOf(totals: Totals): Bar[] {
  const net = totals.netPiastres;
  return [
    { label: "fin.income", amount: totals.incomePiastres, colour: "bg-primary" },
    { label: "fin.expensesTotal", amount: totals.expensesPiastres, colour: "bg-butter" },
    { label: net < 0 ? "fin.loss" : "fin.profit", amount: Math.abs(net), colour: net < 0 ? "bg-peach" : "bg-sticker" },
  ];
}

function Group({ name, totals, max }: { name: string; totals: Totals; max: number }) {
  const { lang, t } = useLang();
  return (
    <div className="grid gap-2">
      <h3 className="font-extrabold">{name}</h3>
      {barsOf(totals).map((b) => (
        <div key={b.label} className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3">
          <span className="text-sm font-bold text-text-muted">{t(b.label)}</span>
          <div className="flex items-center gap-2">
            <div
              className={`h-6 rounded-full ${b.colour}`}
              style={{ width: `${max > 0 ? Math.max(2, (b.amount / max) * 70) : 2}%` }}
              aria-hidden="true"
            />
            <span className="text-sm font-bold whitespace-nowrap tabular-nums">{formatMoney(lang, b.amount)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfitChart({ report }: { report: FinanceReport }) {
  const { lang, t } = useLang();
  const groups = [
    ...report.branches.map((b) => ({ key: String(b.id), name: lang === "ar" ? b.nameAr : b.nameEn, totals: b.totals })),
    { key: "total", name: t("fin.total"), totals: report.total },
  ];
  const max = Math.max(...groups.flatMap((g) => barsOf(g.totals).map((b) => b.amount)));
  return (
    <Card title={t("fin.chart")}>
      <div className="grid gap-5 md:grid-cols-2">
        {groups.map((g) => (
          <Group key={g.key} name={g.name} totals={g.totals} max={max} />
        ))}
      </div>
    </Card>
  );
}
