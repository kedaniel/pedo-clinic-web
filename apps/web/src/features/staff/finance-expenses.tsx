// Expenses (finance.md 5): record one (date, branch, category, amount, note), list the range with a delete for
// mistakes, and keep the categories. The receptionist's own form comes with chunk C.
import type { ExpenseCategories } from "@pedo/shared";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { DateField } from "../../design/date-field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useExpenseCategories, useExpenseEdit, useExpenses } from "../../hooks/use-finance.ts";
import { formatDay, formatMoney, useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { localToday, piastresOf } from "./finance-models.ts";
import type { Range } from "./finance.tsx";

const box = "min-h-12 rounded-control border-2 border-border bg-surface px-4 text-lg";

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1">
      <span className="font-bold">{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={box}>
        {children}
      </select>
    </label>
  );
}

type Ids = { branchId: number; categoryId: number };

function Pickers({
  lists,
  ids,
  onChange,
}: {
  lists: ExpenseCategories;
  ids: Ids;
  onChange: (d: Partial<Ids>) => void;
}) {
  const { lang, t } = useLang();
  return (
    <>
      <Select label={t("fin.branch")} value={ids.branchId} onChange={(branchId) => onChange({ branchId })}>
        {lists.branches.map((b) => (
          <option key={b.id} value={b.id}>
            {lang === "ar" ? b.nameAr : b.nameEn}
          </option>
        ))}
      </Select>
      <Select label={t("fin.category")} value={ids.categoryId} onChange={(categoryId) => onChange({ categoryId })}>
        {lists.categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
    </>
  );
}

export function ExpenseForm({ lists }: { lists: ExpenseCategories }) {
  const { t } = useLang();
  const { record } = useExpenseEdit();
  const empty = { spentOn: localToday(), amount: "", note: "" };
  const [form, setForm] = useState(empty);
  const [ids, setIds] = useState({ branchId: lists.branches[0]?.id ?? 0, categoryId: lists.categories[0]?.id ?? 0 });
  const amountPiastres = piastresOf(form.amount);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!amountPiastres) return;
    const note = form.note.trim() || null;
    const body = { spentOn: form.spentOn, ...ids, amountPiastres, note };
    record.mutate(body, { onSuccess: () => setForm(empty) });
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <DateField
        label={t("fin.spentOn")}
        max={localToday()}
        value={form.spentOn}
        onChange={(day) => setForm({ ...form, spentOn: day })}
      />
      <Field
        label={t("fin.amount")}
        inputMode="decimal"
        value={form.amount}
        onChange={(e) => setForm({ ...form, amount: e.target.value })}
        error={form.amount && !amountPiastres ? t("fin.amountInvalid") : null}
      />
      <Pickers lists={lists} ids={ids} onChange={(d) => setIds({ ...ids, ...d })} />
      <Field
        label={t("fin.note")}
        dir="auto"
        maxLength={300}
        value={form.note}
        onChange={(e) => setForm({ ...form, note: e.target.value })}
      />
      <div className="flex items-end">
        <Button type="submit" pending={record.isPending} disabled={!amountPiastres || !ids.categoryId}>
          {t("fin.record")}
        </Button>
      </div>
      {record.isError ? <p role="alert">{t("common.error")}</p> : null}
      {record.isSuccess ? <p role="status">{t("fin.recorded")}</p> : null}
    </form>
  );
}

function ExpenseList({ range, lists }: { range: Range; lists: ExpenseCategories }) {
  const { lang, t } = useLang();
  const query = useExpenses(range);
  const { remove } = useExpenseEdit();
  const branch = (id: number) => lists.branches.find((b) => b.id === id);
  return (
    <Async query={query}>
      {({ expenses }) =>
        expenses.length === 0 ? (
          <p className="text-text-muted">{t("fin.noExpenses")}</p>
        ) : (
          <ul className="grid gap-2">
            {expenses.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface-sunken px-4 py-2"
              >
                <span className="grid">
                  <span className="font-bold tabular-nums">
                    {formatMoney(lang, e.amountPiastres)} · <span dir="auto">{e.category}</span>
                  </span>
                  <span className="text-sm text-text-muted">
                    {formatDay(lang, e.spentOn)} ·{" "}
                    {lang === "ar" ? branch(e.branchId)?.nameAr : branch(e.branchId)?.nameEn}
                    {e.recordedBy ? ` · ${e.recordedBy}` : ""}
                    {e.note ? <span dir="auto"> · {e.note}</span> : null}
                  </span>
                </span>
                <Button variant="quiet" disabled={remove.isPending} onClick={() => remove.mutate(e.id)}>
                  {t("staff.remove")}
                </Button>
              </li>
            ))}
          </ul>
        )
      }
    </Async>
  );
}

function CategoryRow({ id, name }: { id: number; name: string }) {
  const { t } = useLang();
  const { saveCategory } = useExpenseEdit();
  const [text, setText] = useState(name);
  const conflict = saveCategory.isError && errorCodeOf(saveCategory.error) === "CONFLICT";
  return (
    <li className="flex items-end gap-2">
      <Field
        label={t("fin.categoryName")}
        dir="auto"
        maxLength={80}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={conflict ? t("staff.duplicate") : null}
      />
      <Button
        variant="secondary"
        disabled={!text.trim() || text === name}
        pending={saveCategory.isPending}
        onClick={() => saveCategory.mutate({ id, name: text.trim() })}
      >
        {t("fin.rename")}
      </Button>
    </li>
  );
}

function Categories({ lists }: { lists: ExpenseCategories }) {
  const { t } = useLang();
  const { saveCategory } = useExpenseEdit();
  const [name, setName] = useState("");
  const conflict = saveCategory.isError && errorCodeOf(saveCategory.error) === "CONFLICT";
  const add = (e: FormEvent) => {
    e.preventDefault();
    saveCategory.mutate({ id: null, name: name.trim() }, { onSuccess: () => setName("") });
  };
  return (
    <Card title={t("fin.categories")}>
      <ul className="grid gap-2">
        {lists.categories.map((c) => (
          <CategoryRow key={`${c.id}-${c.name}`} id={c.id} name={c.name} />
        ))}
      </ul>
      {lists.categories.some((c) => /salar|مرتب|رواتب/i.test(c.name)) ? null : (
        <p className="mt-3 rounded-card bg-attention px-4 py-2 text-on-attention">{t("fin.salariesHint")}</p>
      )}
      <form onSubmit={add} className="mt-4 flex items-end gap-2">
        <Field
          label={t("fin.newCategory")}
          dir="auto"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={conflict ? t("staff.duplicate") : null}
        />
        <Button type="submit" variant="secondary" disabled={!name.trim()}>
          {t("fin.addCategory")}
        </Button>
      </form>
    </Card>
  );
}

export function ExpensesTab({ range }: { range: Range }) {
  const { t } = useLang();
  const lists = useExpenseCategories();
  return (
    <Async query={lists}>
      {(l) => (
        <>
          <Card title={t("fin.recordTitle")}>
            <ExpenseForm lists={l} />
          </Card>
          <ExpenseList range={range} lists={l} />
          <Categories lists={l} />
        </>
      )}
    </Async>
  );
}
