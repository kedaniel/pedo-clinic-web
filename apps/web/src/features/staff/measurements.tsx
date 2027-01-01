// Today's measurements at a visit: weight for dosing (medicines.md 5) and the growth chart, length or height and
// head circumference for the chart (growth.md 1). One row at the top of the visit (Karen, 2026-12-11); one Save
// sends only what changed.
import { bmiOf, type UpdateVisitRequest, type VisitDetail } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { useVisitEdit } from "../../hooks/use-visits.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { gramsOf, kgOf, mmOf } from "./models.ts";

const cmOf = (mm: number | null) => (mm ? String(mm / 10) : "");

type Typed = { weight: string; height: string; head: string };

/** Only the values that are valid and differ from what the visit already has. */
function changesOf(visit: VisitDetail, typed: Typed): UpdateVisitRequest {
  const changes: UpdateVisitRequest = {};
  const weightGrams = gramsOf(typed.weight);
  const heightMm = mmOf(typed.height, 30, 220);
  const headMm = mmOf(typed.head, 25, 65);
  if (weightGrams && weightGrams !== visit.weightGrams) changes.weightGrams = weightGrams;
  if (heightMm && heightMm !== visit.heightMm) changes.heightMm = heightMm;
  if (headMm && headMm !== visit.headMm) changes.headMm = headMm;
  return changes;
}

/** BMI from the saved weight and length, or which of the two is still needed (DR-73). */
function Bmi({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const { weightGrams, heightMm } = visit;
  if (weightGrams && heightMm)
    return <p className="font-extrabold">{t("visit.bmi", { bmi: bmiOf(weightGrams, heightMm).toFixed(1) })}</p>;
  const need = weightGrams ? "visit.bmiNeedsHeight" : heightMm ? "visit.bmiNeedsWeight" : "visit.bmiNeedsBoth";
  return <p className="text-sm text-text-muted">{t(need)}</p>;
}

export function MeasurementsForm({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  const [typed, setTyped] = useState({
    weight: visit.weightGrams ? kgOf(visit.weightGrams) : "",
    height: cmOf(visit.heightMm),
    head: cmOf(visit.headMm),
  });
  const changes = changesOf(visit, typed);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.keys(changes).length) update.mutate(changes);
  };
  const last = visit.lastWeight;
  const field = (key: keyof Typed) => ({
    inputMode: "decimal" as const,
    value: typed[key],
    disabled: !visit.editable,
    onChange: (e: { target: { value: string } }) => setTyped({ ...typed, [key]: e.target.value }),
  });
  return (
    <form id="measurements" onSubmit={submit} className="grid scroll-mt-48 gap-3">
      <h2 className="text-lg font-black">{t("visit.measurements")}</h2>
      <div className="grid items-end gap-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <Field label={t("visit.weight")} {...field("weight")} />
        <Field label={t("visit.height")} {...field("height")} />
        <Field label={t("visit.head")} {...field("head")} />
        {visit.editable ? (
          <Button
            type="submit"
            variant="secondary"
            pending={update.isPending}
            disabled={!visit.editable || Object.keys(changes).length === 0}
          >
            {t("common.save")}
          </Button>
        ) : null}
      </div>
      {update.isError ? <p role="alert">{t("common.error")}</p> : null}
      <Bmi visit={visit} />
      <p className="text-sm text-text-muted">
        {last
          ? t("visit.lastWeight", { kg: kgOf(last.grams), day: formatDay(lang, last.on) })
          : t("visit.noLastWeight")}
      </p>
    </form>
  );
}
