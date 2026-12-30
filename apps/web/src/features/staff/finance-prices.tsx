// Prices (finance.md 2-3): visit fees per type per branch, the follow-up fee per branch, private vaccine prices per branch and the
// government-vaccine service fee per branch, in pounds, saved as one grid. Only the doctor sets prices.
import type { Prices } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { usePrices, usePricesEdit } from "../../hooks/use-finance.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { piastresOf, priceDraftOf, priceKey, pricesRequestOf } from "./finance-models.ts";

type Draft = Record<string, string>;
type Row = { key: string; label: string; cell: (branchId: number) => string };

function PriceCell({
  cellKey,
  label,
  draft,
  onChange,
}: {
  cellKey: string;
  label: string;
  draft: Draft;
  onChange: (key: string, v: string) => void;
}) {
  const value = draft[cellKey] ?? "";
  const bad = value.trim() !== "" && piastresOf(value) === null;
  return (
    <td className="p-2">
      <input
        aria-label={label}
        inputMode="decimal"
        size={7}
        value={value}
        aria-invalid={bad || undefined}
        onChange={(e) => onChange(cellKey, e.target.value)}
        className={`min-h-11 w-full rounded-control border-2 bg-surface px-3 tabular-nums ${bad ? "border-attention" : "border-border"}`}
      />
    </td>
  );
}

function Grid({
  prices,
  rows,
  draft,
  onChange,
}: {
  prices: Prices;
  rows: Row[];
  draft: Draft;
  onChange: (key: string, v: string) => void;
}) {
  const { lang, t } = useLang();
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className="p-2 text-start">
              <span className="sr-only">{t("fin.line")}</span>
            </th>
            {prices.branches.map((b) => (
              <th key={b.id} scope="col" className="p-2 text-start font-extrabold">
                {lang === "ar" ? b.nameAr : b.nameEn}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t-2 border-surface-sunken">
              <th scope="row" className="p-2 text-start font-bold">
                {row.label}
              </th>
              {prices.branches.map((b) => (
                <PriceCell
                  key={b.id}
                  cellKey={row.cell(b.id)}
                  label={`${row.label} · ${lang === "ar" ? b.nameAr : b.nameEn}`}
                  draft={draft}
                  onChange={onChange}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VisitTypeForm() {
  const { t } = useLang();
  const { addType } = usePricesEdit();
  const [names, setNames] = useState({ nameEn: "", nameAr: "" });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    addType.mutate(names, { onSuccess: () => setNames({ nameEn: "", nameAr: "" }) });
  };
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-3 sm:items-end">
      <Field
        label={t("vax.nameEn")}
        value={names.nameEn}
        maxLength={80}
        onChange={(e) => setNames({ ...names, nameEn: e.target.value })}
      />
      <Field
        label={t("vax.nameAr")}
        dir="rtl"
        value={names.nameAr}
        maxLength={80}
        onChange={(e) => setNames({ ...names, nameAr: e.target.value })}
      />
      <Button
        type="submit"
        variant="secondary"
        pending={addType.isPending}
        disabled={!names.nameEn.trim() || !names.nameAr.trim()}
      >
        {t("fin.addVisitType")}
      </Button>
    </form>
  );
}

function PricesForm({ prices }: { prices: Prices }) {
  const { lang, t } = useLang();
  const { save } = usePricesEdit();
  const [draft, setDraft] = useState(() => priceDraftOf(prices));
  const set = (key: string, v: string) => setDraft((d) => ({ ...d, [key]: v }));
  const request = pricesRequestOf(prices, draft);
  const fees: Row[] = prices.visitTypes.map((v) => ({
    key: `t${v.id}`,
    label: lang === "ar" ? v.nameAr : v.nameEn,
    cell: (b) => priceKey.fee(b, v.id),
  }));
  const followUp: Row[] = [{ key: "follow", label: t("fin.followUpFee"), cell: priceKey.followUp }];
  const vaccines: Row[] = [
    { key: "gov", label: t("fin.governmentFee"), cell: priceKey.government },
    ...prices.products
      .filter((p) => p.programme === "PRIVATE")
      .map((p) => ({ key: `p${p.id}`, label: p.name, cell: (b: number) => priceKey.vaccine(b, p.id) })),
  ];
  return (
    <>
      <Card title={t("fin.visitFees")}>
        <p className="mb-2 text-sm text-text-muted">{t("fin.poundsHint")}</p>
        <Grid prices={prices} rows={fees} draft={draft} onChange={set} />
      </Card>
      <Card title={t("fin.followUpFee")}>
        <p className="mb-2 text-sm text-text-muted">{t("fin.followUpHint")}</p>
        <Grid prices={prices} rows={followUp} draft={draft} onChange={set} />
      </Card>
      <Card title={t("fin.vaccinePrices")}>
        <p className="mb-2 text-sm text-text-muted">{t("fin.vaccineHint")}</p>
        <Grid prices={prices} rows={vaccines} draft={draft} onChange={set} />
      </Card>
      <div className="flex flex-wrap items-center gap-3">
        <Button pending={save.isPending} disabled={!request} onClick={() => request && save.mutate(request)}>
          {t("fin.savePrices")}
        </Button>
        {!request ? <p className="font-bold">{t("fin.amountInvalid")}</p> : null}
        {save.isSuccess ? <p role="status">{t("fin.pricesSaved")}</p> : null}
        {save.isError ? <p role="alert">{t("common.error")}</p> : null}
      </div>
    </>
  );
}

export function PricesTab() {
  const { t } = useLang();
  const query = usePrices();
  return (
    <Async query={query}>
      {(prices) => (
        <>
          <PricesForm key={`${prices.visitTypes.length}-${prices.products.length}`} prices={prices} />
          <Card title={t("fin.visitTypes")}>
            <VisitTypeForm />
          </Card>
        </>
      )}
    </Async>
  );
}
