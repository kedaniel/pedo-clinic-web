// Add or edit one medicine (medicines.md 2, 9-11). The fields follow the form: strength in numbers and a dose
// rule for syrups, drops, tablets and suppositories; a fixed dose for "other". The first gap is named in words.
import { MEDICINE_FORMS, type Medicine, type MedicineFormKind } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Field, SelectField } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useMedicineEdit } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { draftOf, fieldsFor, inputOf, isNumberField, type Draft, type DraftKey } from "./medicine-draft.ts";

const LABELS = {
  tradeName: "med.trade",
  nameAr: "med.nameAr",
  genericName: "med.generic",
  group: "med.group",
  strength: "med.strengthLabel",
  strengthMg: "med.strengthMg",
  strengthMl: "med.strengthMl",
  dropsPerMl: "med.dropsPerMl",
  dosePerKgDayMg: "med.perKgDay",
  maxSingleDoseMg: "med.maxSingle",
  maxDailyDoseMg: "med.maxDaily",
  fixedDose: "med.fixedDose",
  timesPerDay: "med.timesPerDay",
  durationDays: "med.durationDays",
  usageNoteAr: "med.usageNoteAr",
} as const satisfies Record<DraftKey, string>;

const ARABIC: DraftKey[] = ["nameAr", "usageNoteAr"];

function DraftFields({ draft, groups, onChange }: { draft: Draft; groups: string[]; onChange: (d: Draft) => void }) {
  const { t } = useLang();
  return (
    <>
      <SelectField
        label={t("med.form")}
        value={draft.form}
        onChange={(v) => onChange({ ...draft, form: v as MedicineFormKind })}
        options={MEDICINE_FORMS.map((f) => ({ value: f, label: t(`med.form.${f}`) }))}
      />
      {fieldsFor(draft.form).map((key) => (
        <Field
          key={key}
          label={t(LABELS[key])}
          value={draft[key]}
          dir={ARABIC.includes(key) ? "rtl" : isNumberField(key) ? "ltr" : "auto"}
          inputMode={isNumberField(key) ? "decimal" : undefined}
          list={key === "group" ? "medicine-groups" : undefined}
          hint={key === "group" ? t("med.groupHint") : undefined}
          onChange={(e) => onChange({ ...draft, [key]: e.target.value })}
        />
      ))}
      <datalist id="medicine-groups">
        {groups.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
    </>
  );
}

export function MedicineForm({
  medicine,
  groups,
  onDone,
}: {
  medicine: Medicine | null;
  groups: string[];
  onDone: () => void;
}) {
  const { t } = useLang();
  const { save } = useMedicineEdit();
  const [draft, setDraft] = useState<Draft>(draftOf(medicine));
  const result = inputOf(draft);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if ("input" in result) save.mutate({ id: medicine?.id ?? null, input: result.input }, { onSuccess: onDone });
  };
  const error = save.isError ? t(errorCodeOf(save.error) === "CONFLICT" ? "med.duplicate" : "common.error") : null;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <DraftFields draft={draft} groups={groups} onChange={setDraft} />
      {"issue" in result ? (
        <p className="text-sm font-bold text-text-muted sm:col-span-2">{t(`med.issue.${result.issue}`)}</p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-card bg-attention px-4 py-2 font-bold text-on-attention sm:col-span-2">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" pending={save.isPending} disabled={!("input" in result)}>
          {t("common.save")}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
