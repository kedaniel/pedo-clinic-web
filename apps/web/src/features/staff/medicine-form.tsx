// Add or edit one medicine (medicines.md 2). Dose rules are optional: without them no dose is suggested and no
// maximum warning shows.
import type { Medicine, MedicineInput } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useMedicineEdit } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";

type Draft = Record<keyof MedicineInput, string>;

const EMPTY: Draft = {
  genericName: "",
  tradeName: "",
  strength: "",
  group: "",
  dosePerKgMg: "",
  maxSingleDoseMg: "",
  maxDailyDoseMg: "",
};

function draftOf(m: Medicine | null): Draft {
  if (!m) return EMPTY;
  const n = (v: number | null) => (v === null ? "" : String(v));
  const { genericName, tradeName, strength, group } = m;
  return {
    genericName,
    tradeName,
    strength,
    group,
    dosePerKgMg: n(m.dosePerKgMg),
    maxSingleDoseMg: n(m.maxSingleDoseMg),
    maxDailyDoseMg: n(m.maxDailyDoseMg),
  };
}

/** The typed form as a request, or null while a required field is empty or a number is not a number. */
function inputOf(d: Draft): MedicineInput | null {
  const mg = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const doses = [mg(d.dosePerKgMg), mg(d.maxSingleDoseMg), mg(d.maxDailyDoseMg)];
  if (doses.some((x) => x !== null && !(x > 0))) return null;
  const texts = [d.genericName, d.tradeName, d.strength, d.group].map((x) => x.trim());
  if (texts.some((x) => !x)) return null;
  const [genericName, tradeName, strength, group] = texts as [string, string, string, string];
  return {
    genericName,
    tradeName,
    strength,
    group,
    dosePerKgMg: doses[0]!,
    maxSingleDoseMg: doses[1]!,
    maxDailyDoseMg: doses[2]!,
  };
}

const FIELDS = [
  ["tradeName", "med.trade"],
  ["genericName", "med.generic"],
  ["strength", "med.strength"],
  ["group", "med.group"],
  ["dosePerKgMg", "med.perKg"],
  ["maxSingleDoseMg", "med.maxSingle"],
  ["maxDailyDoseMg", "med.maxDaily"],
] as const;

function DraftFields({ draft, groups, onChange }: { draft: Draft; groups: string[]; onChange: (d: Draft) => void }) {
  const { t } = useLang();
  return (
    <>
      {FIELDS.map(([key, label]) => (
        <Field
          key={key}
          label={t(label)}
          value={draft[key]}
          inputMode={key.endsWith("Mg") ? "decimal" : undefined}
          list={key === "group" ? "medicine-groups" : undefined}
          hint={key === "group" ? t("med.groupHint") : key.endsWith("Mg") ? t("med.optional") : undefined}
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
  const input = inputOf(draft);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (input) save.mutate({ id: medicine?.id ?? null, input }, { onSuccess: onDone });
  };
  const error = save.isError ? t(errorCodeOf(save.error) === "CONFLICT" ? "med.duplicate" : "common.error") : null;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <DraftFields draft={draft} groups={groups} onChange={setDraft} />
      {error ? (
        <p role="alert" className="rounded-card bg-attention px-4 py-2 font-bold text-on-attention sm:col-span-2">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" pending={save.isPending} disabled={!input}>
          {t("common.save")}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
