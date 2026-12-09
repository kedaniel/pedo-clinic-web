// The doctor's vaccines (plan B5): each product with its diseases and dose rules, add and edit, and the diseases
// a product protects against (vaccinations.md 1-2).
import type { VaccineCatalogue } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useCatalogueEdit, useVaccineCatalogue } from "../../hooks/use-vaccines.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { ProductForm } from "./product-form.tsx";

type Product = VaccineCatalogue["products"][number];

function DiseaseForm() {
  const { t } = useLang();
  const { addDisease } = useCatalogueEdit();
  const [form, setForm] = useState({ code: "", nameEn: "", nameAr: "" });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    addDisease.mutate(form, { onSuccess: () => setForm({ code: "", nameEn: "", nameAr: "" }) });
  };
  const code = addDisease.isError ? errorCodeOf(addDisease.error) : null;
  const error = code ? t(code === "CONFLICT" ? "staff.duplicate" : "vax.diseaseInvalid") : null;
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-3">
      <Field
        label={t("vax.diseaseCode")}
        hint={t("vax.diseaseCodeHint")}
        value={form.code}
        maxLength={40}
        onChange={(e) => setForm({ ...form, code: e.target.value })}
        error={error}
      />
      <Field
        label={t("vax.nameEn")}
        value={form.nameEn}
        onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
      />
      <Field
        label={t("vax.nameAr")}
        dir="rtl"
        value={form.nameAr}
        onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
      />
      <Button
        type="submit"
        variant="secondary"
        pending={addDisease.isPending}
        disabled={!form.code.trim() || !form.nameEn.trim() || !form.nameAr.trim()}
      >
        {t("vax.addDisease")}
      </Button>
    </form>
  );
}

function ProductRow({ p, catalogue, onEdit }: { p: Product; catalogue: VaccineCatalogue; onEdit: () => void }) {
  const { lang, t } = useLang();
  const diseases = catalogue.diseases.filter((d) => p.diseaseIds.includes(d.id));
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-card bg-surface px-4 py-3 shadow-sm">
      <span className="grid gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-extrabold">{p.name}</span>
          <Pill tone={p.programme === "GOVERNMENT" ? "sky" : "butter"}>
            {t(p.programme === "GOVERNMENT" ? "vaccines.programme" : "vax.private")}
          </Pill>
        </span>
        <span className="text-sm">{diseases.map((d) => (lang === "ar" ? d.nameAr : d.nameEn)).join(" · ")}</span>
        <span className="text-sm text-text-muted">
          {p.rules
            .map((r) => t("vax.ruleShort", { n: r.doseNumber, days: r.recommendedAgeDays, min: r.minAgeDays }))
            .join(" · ")}
        </span>
      </span>
      <Button variant="secondary" onClick={onEdit}>
        {t("med.edit")}
      </Button>
    </li>
  );
}

function CatalogueBody({ catalogue }: { catalogue: VaccineCatalogue }) {
  const { t } = useLang();
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  return (
    <>
      {editing ? (
        <Card title={editing === "new" ? t("vax.add") : t("med.editing", { name: editing.name })}>
          <ProductForm
            product={editing === "new" ? null : editing}
            catalogue={catalogue}
            onDone={() => setEditing(null)}
          />
        </Card>
      ) : (
        <Button onClick={() => setEditing("new")}>{t("vax.add")}</Button>
      )}
      <ul className="grid gap-2">
        {catalogue.products.map((p) => (
          <ProductRow key={p.id} p={p} catalogue={catalogue} onEdit={() => setEditing(p)} />
        ))}
      </ul>
      <Card title={t("vax.diseasesTitle")}>
        <DiseaseForm />
      </Card>
    </>
  );
}

export function VaccineCatalogueScreen() {
  const { t } = useLang();
  const query = useVaccineCatalogue();
  return (
    <Page title={t("vax.title")}>
      <Async query={query}>{(catalogue) => <CatalogueBody catalogue={catalogue} />}</Async>
    </Page>
  );
}
