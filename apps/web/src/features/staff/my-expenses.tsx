// The receptionist's daily expenses (plan C2, finance.md 4-5): record one, and see what she recorded today, with
// no sum and nothing recorded by others.
import { Card } from "../../design/card.tsx";
import { useExpenseCategories } from "../../hooks/use-finance.ts";
import { useMyExpenses } from "../../hooks/use-reception.ts";
import { formatMoney, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { ExpenseForm } from "./finance-expenses.tsx";

function Today() {
  const { lang, t } = useLang();
  const query = useMyExpenses();
  return (
    <Card title={t("mine.today")}>
      <Async query={query}>
        {({ expenses }) =>
          expenses.length === 0 ? (
            <p className="text-text-muted">{t("mine.none")}</p>
          ) : (
            <ul className="grid gap-1">
              {expenses.map((e) => (
                <li key={e.id} className="flex flex-wrap justify-between gap-3">
                  <span dir="auto">
                    {e.category}
                    {e.note ? ` · ${e.note}` : ""}
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(lang, e.amountPiastres)}</span>
                </li>
              ))}
            </ul>
          )
        }
      </Async>
    </Card>
  );
}

export function MyExpensesScreen() {
  const { t } = useLang();
  const lists = useExpenseCategories();
  return (
    <Page title={t("fin.expenses")}>
      <Card title={t("fin.recordTitle")}>
        <Async query={lists}>{(l) => <ExpenseForm lists={l} />}</Async>
      </Card>
      <Today />
    </Page>
  );
}
