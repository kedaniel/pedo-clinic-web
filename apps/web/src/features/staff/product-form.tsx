// Adds or edits a vaccine product: its programme, diseases, notes for parents and one rule per dose, all in days
// (vaccinations.md 1-2). The clinic's own minimum ages and gaps go in here, never in code.
import type { VaccineCatalogue } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useCatalogueEdit } from "../../hooks/use-vaccines.ts";
import { useLang } from "../../i18n/i18n.ts";
import { TextBox } from "./document-form.tsx";
import { daysOrNull, ruleRowsOf, rulesOf, type RuleRow } from "./vaccine-models.ts";

type Product = VaccineCatalogue["products"][number];

const RULE_FIELDS = [
  ["recommended", "vax.recommended"],
  ["min", "vax.minAge"],
  ["gap", "vax.minGap"],
  ["max", "vax.maxAge"],
] as const;

function RulesEditor({ rows, onChange }: { rows: RuleRow[]; onChange: (rows: RuleRow[]) => void }) {
  const { t } = useLang();
  const set = (i: number, key: keyof RuleRow, value: string) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <fieldset className="grid gap-3">
      <legend className="font-bold">{t("vax.rules")}</legend>
      <p className="text-sm text-text-muted">{t("vax.rulesHint")}</p>
      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 rounded-card bg-surface-sunken p-3 sm:grid-cols-4">
          <p className="col-span-full font-extrabold">{t("vaccines.dose", { n: i + 1 })}</p>
          {RULE_FIELDS.map(([key, label]) => (
            <Field
              key={key}
              label={t(label)}
              inputMode="numeric"
              size={5}
              value={row[key]}
              hint={daysOrNull(row[key]) === null ? "\u00a0" : t("vax.months", { n: monthsOf(row[key]) })}
              onChange={(e) => set(i, key, e.target.value)}
            />
          ))}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => onChange([...rows, { recommended: "", min: "", gap: "", max: "" }])}>
          {t("vax.addDose")}
        </Button>
        {rows.length > 1 ? (
          <Button variant="quiet" onClick={() => onChange(rows.slice(0, -1))}>
            {t("vax.removeDose")}
          </Button>
        ) : null}
      </div>
    </fieldset>
  );
}

const monthsOf = (v: string) => (Number(v) / 30.44).toFixed(1);

function DiseasePicker({
  catalogue,
  value,
  onChange,
}: {
  catalogue: VaccineCatalogue;
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  const { lang, t } = useLang();
  return (
    <fieldset className="grid gap-1">
      <legend className="font-bold">{t("vax.diseases")}</legend>
      <div className="flex flex-wrap gap-2">
        {catalogue.diseases.map((d) => (
          <label key={d.id} className="flex min-h-11 items-center gap-2 rounded-control bg-surface-sunken px-3">
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary"
              checked={value.includes(d.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, d.id] : value.filter((x) => x !== d.id))}
            />
            {lang === "ar" ? d.nameAr : d.nameEn}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ProgrammePicker({
  value,
  onChange,
}: {
  value: Product["programme"];
  onChange: (v: Product["programme"]) => void;
}) {
  const { t } = useLang();
  return (
    <label className="grid gap-1">
      <span className="font-bold">{t("vax.programme")}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Product["programme"])}
        className="min-h-12 rounded-control border-2 border-border bg-surface px-4 text-lg"
      >
        <option value="PRIVATE">{t("vax.private")}</option>
        <option value="GOVERNMENT">{t("vaccines.programme")}</option>
      </select>
    </label>
  );
}

interface Draft {
  name: string;
  programme: Product["programme"];
  parentNoteAr: string;
  parentNoteEn: string;
  diseaseIds: number[];
  rows: RuleRow[];
}

function draftOf(p: Product | null): Draft {
  if (!p)
    return { name: "", programme: "PRIVATE", parentNoteAr: "", parentNoteEn: "", diseaseIds: [], rows: ruleRowsOf([]) };
  const { rules, ...rest } = p;
  return { ...rest, rows: ruleRowsOf(rules) };
}

function DraftFields({
  draft,
  set,
  catalogue,
}: {
  draft: Draft;
  set: (d: Partial<Draft>) => void;
  catalogue: VaccineCatalogue;
}) {
  const { t } = useLang();
  return (
    <>
      <Field label={t("vax.name")} value={draft.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
      <ProgrammePicker value={draft.programme} onChange={(programme) => set({ programme })} />
      <DiseasePicker catalogue={catalogue} value={draft.diseaseIds} onChange={(diseaseIds) => set({ diseaseIds })} />
      <TextBox label={t("vax.noteAr")} value={draft.parentNoteAr} onChange={(v) => set({ parentNoteAr: v })} rows={2} />
      <TextBox label={t("vax.noteEn")} value={draft.parentNoteEn} onChange={(v) => set({ parentNoteEn: v })} rows={2} />
      <RulesEditor rows={draft.rows} onChange={(rows) => set({ rows })} />
    </>
  );
}

export function ProductForm({
  product,
  catalogue,
  onDone,
}: {
  product: Product | null;
  catalogue: VaccineCatalogue;
  onDone: () => void;
}) {
  const { t } = useLang();
  const { saveProduct } = useCatalogueEdit();
  const [draft, setDraft] = useState(() => draftOf(product));
  const set = (d: Partial<Draft>) => setDraft((old) => ({ ...old, ...d }));
  const { rows, ...fields } = draft;
  const rules = rulesOf(rows);
  const ready = rules !== null && fields.name.trim() !== "" && fields.diseaseIds.length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (rules) saveProduct.mutate({ id: product?.id ?? null, input: { ...fields, rules } }, { onSuccess: onDone });
  };
  const code = saveProduct.isError ? errorCodeOf(saveProduct.error) : null;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <DraftFields draft={draft} set={set} catalogue={catalogue} />
      {rules === null ? <p className="font-bold">{t("vax.rulesInvalid")}</p> : null}
      {code ? <p role="alert">{t(code === "CONFLICT" ? "vax.duplicate" : "common.error")}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={saveProduct.isPending} disabled={!ready}>
          {t("vax.save")}
        </Button>
        <Button variant="quiet" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
