// Today's measurements at a visit: weight for dosing (medicines.md 5) and the growth chart, length or height and
// head circumference for the chart (growth.md 1). One Save sends only what changed.
import type { UpdateVisitRequest, VisitDetail } from "@pedo/shared";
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
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-3 sm:items-start">
      <Field
        label={t("visit.weight")}
        hint={
          last
            ? t("visit.lastWeight", { kg: kgOf(last.grams), day: formatDay(lang, last.on) })
            : t("visit.noLastWeight")
        }
        {...field("weight")}
      />
      <Field label={t("visit.height")} {...field("height")} />
      <Field label={t("visit.head")} {...field("head")} />
      <Button
        type="submit"
        variant="secondary"
        pending={update.isPending}
        disabled={!visit.editable || Object.keys(changes).length === 0}
      >
        {t("common.save")}
      </Button>
    </form>
  );
}
