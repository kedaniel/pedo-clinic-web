// Adds an allergy: an exact medicine from the list, a food from the shared list, or another food by name
// (medicines.md 6).
import { FOODS, type AddAllergyRequest, type FoodCode } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useMedicalEdit, useMedicineOptions } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";

type Kind = AddAllergyRequest["kind"];

const KINDS = [
  { kind: "MEDICINE", label: "staff.allergyMedicine" },
  { kind: "FOOD", label: "staff.allergyFood" },
  { kind: "OTHER_FOOD", label: "staff.allergyOther" },
] as const;

function MedicinePicker({ value, onChange }: { value: number | null; onChange: (id: number) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const options = useMedicineOptions(text, "active");
  return (
    <div className="grid gap-2">
      <Field label={t("staff.pickMedicine")} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      <ul className="grid max-h-56 gap-1 overflow-y-auto">
        {(options.data?.medicines ?? []).map((m) => (
          <li key={m.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-card px-3 hover:bg-surface-sunken">
              <input
                type="radio"
                name="medicine"
                className="h-5 w-5 accent-primary"
                checked={value === m.id}
                onChange={() => onChange(m.id)}
              />
              <span>
                <span className="font-bold">{m.tradeName}</span>{" "}
                <span className="text-sm text-text-muted">
                  {m.strength} · {m.genericName} · {m.group}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function requestOf(kind: Kind, medicineId: number | null, foodCode: FoodCode, other: string): AddAllergyRequest | null {
  if (kind === "MEDICINE") return medicineId ? { kind, medicineId } : null;
  if (kind === "FOOD") return { kind, foodCode };
  return other.trim() ? { kind, otherFood: other.trim() } : null;
}

function KindPicker({ value, onChange }: { value: Kind; onChange: (kind: Kind) => void }) {
  const { t } = useLang();
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{t("staff.addAllergy")}</legend>
      {KINDS.map((k) => (
        <label
          key={k.kind}
          className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 font-extrabold ${value === k.kind ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
        >
          <input
            type="radio"
            name="kind"
            className="sr-only"
            checked={value === k.kind}
            onChange={() => onChange(k.kind)}
          />
          {t(k.label)}
        </label>
      ))}
    </fieldset>
  );
}

function FoodSelect({ value, onChange }: { value: FoodCode; onChange: (code: FoodCode) => void }) {
  const { lang, t } = useLang();
  return (
    <label className="grid gap-1">
      <span className="font-bold">{t("staff.pickFood")}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as FoodCode)}
        className="min-h-12 rounded-control border-2 border-border bg-surface px-4 text-lg"
      >
        {FOODS.map((f) => (
          <option key={f.code} value={f.code}>
            {f[lang]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AllergyForm({ childId }: { childId: number }) {
  const { t } = useLang();
  const { addAllergy } = useMedicalEdit(childId);
  const [kind, setKind] = useState<Kind>("MEDICINE");
  const [medicineId, setMedicineId] = useState<number | null>(null);
  const [foodCode, setFoodCode] = useState<FoodCode>(FOODS[0].code);
  const [other, setOther] = useState("");
  const request = requestOf(kind, medicineId, foodCode, other);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (request) addAllergy.mutate(request, { onSuccess: () => (setOther(""), setMedicineId(null)) });
  };
  const error = addAllergy.isError
    ? t(errorCodeOf(addAllergy.error) === "CONFLICT" ? "staff.duplicate" : "common.error")
    : null;
  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-card border-2 border-border p-3">
      <KindPicker value={kind} onChange={setKind} />
      {kind === "MEDICINE" ? <MedicinePicker value={medicineId} onChange={setMedicineId} /> : null}
      {kind === "FOOD" ? <FoodSelect value={foodCode} onChange={setFoodCode} /> : null}
      {kind === "OTHER_FOOD" ? (
        <Field
          label={t("staff.otherFoodName")}
          value={other}
          maxLength={100}
          onChange={(e) => setOther(e.target.value)}
        />
      ) : null}
      {error ? (
        <p role="alert" className="rounded-card bg-attention px-4 py-2 font-bold text-on-attention">
          {error}
        </p>
      ) : null}
      <Button type="submit" pending={addAllergy.isPending} disabled={!request}>
        {t("staff.addAllergy")}
      </Button>
    </form>
  );
}
