// One prescription line (plan B4): pick a medicine, see the weight-based suggestion (medicines.md 3, 5), type the
// dose and instructions, and acknowledge any warning (maximum dose, allergy) before saving (medicines.md 6).
import { suggestDose, type Medicine, type VisitDocuments } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { useMedicineOptions } from "../../hooks/use-staff.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { kgOf, lineWarnings, type LineWarning } from "./models.ts";

export type Line = {
  key: number;
  medicine: Medicine | null;
  dosesPerDay: number;
  dose: string;
  instructions: string;
  ackMax: boolean;
  ackAllergy: boolean;
};

export const doseOf = (line: Line) => (line.dose.trim() ? Number(line.dose.replace(",", ".")) : null);

export function warningsOf(line: Line, ctx: VisitDocuments): LineWarning[] {
  return line.medicine ? lineWarnings(line.medicine, doseOf(line), line.dosesPerDay, ctx.medicineAllergies) : [];
}

/** The weight-based suggestion for the line, kept with the prescription for the doctor (visits.md 6). */
export function suggestedOf(line: Line, ctx: VisitDocuments): number | null {
  const m = line.medicine;
  if (!m || m.dosePerKgMg === null) return null;
  const s = suggestDose({
    ...m,
    dosePerKgMg: m.dosePerKgMg,
    weight: ctx.weight,
    today: ctx.today,
    dosesPerDay: line.dosesPerDay,
  });
  return s.status === "SUGGESTED" && s.doseMg > 0 ? s.doseMg : null;
}

function MedicineSearch({ onPick }: { onPick: (m: Medicine) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const options = useMedicineOptions(text);
  return (
    <div className="grid gap-2">
      <Field label={t("doc.pickMedicine")} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      <ul className="grid max-h-48 gap-1 overflow-y-auto">
        {(options.data?.medicines ?? []).map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPick(m)}
              className="min-h-11 w-full rounded-card px-3 text-start hover:bg-surface-sunken"
            >
              <span className="font-bold">{m.tradeName}</span>{" "}
              <span className="text-sm text-text-muted">
                {m.strength} · {m.group}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Suggestion({ line, ctx, onUse }: { line: Line; ctx: VisitDocuments; onUse: (mg: number) => void }) {
  const { lang, t } = useLang();
  if (line.medicine!.dosePerKgMg === null) return <p className="text-sm text-text-muted">{t("doc.noRule")}</p>;
  const mg = suggestedOf(line, ctx);
  if (mg === null)
    return (
      <p className="rounded-card bg-attention px-3 py-2 text-sm font-bold text-on-attention">{t("doc.needWeight")}</p>
    );
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      {t("doc.suggested", { mg, kg: kgOf(ctx.weight!.grams), day: formatDay(lang, ctx.weight!.on) })}
      <Button variant="quiet" onClick={() => onUse(mg)}>
        {t("doc.useSuggestion", { mg })}
      </Button>
    </p>
  );
}

/**
 * A medicine on the allergy list stops the form with a dialog the doctor must answer (Karen, 2026-12-11): keep it
 * after checking, or remove it. Still a confirmation, not a ban (medicines.md 6).
 */
function AllergyDialog({
  line,
  onChange,
  onRemove,
}: {
  line: Line;
  onChange: (l: Line) => void;
  onRemove: () => void;
}) {
  const { t } = useLang();
  const name = line.medicine ? `${line.medicine.tradeName} ${line.medicine.strength}` : "";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-text/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rx-allergy-title"
        className="grid w-full max-w-md gap-3 rounded-card bg-surface p-5 shadow-lg"
      >
        <h2 id="rx-allergy-title" className="rounded-card bg-danger px-4 py-2 text-lg font-black text-on-danger">
          ⚠ {t("rx.allergyTitle")}
        </h2>
        <p className="font-bold">{t("rx.allergyBody", { medicine: name })}</p>
        <span className="flex flex-wrap gap-2">
          <Button variant="secondary" autoFocus onClick={onRemove}>
            {t("rx.remove")}
          </Button>
          <Button variant="quiet" onClick={() => onChange({ ...line, ackAllergy: true })}>
            {t("rx.keep")}
          </Button>
        </span>
      </div>
    </div>
  );
}

function Warnings({ line, ctx, onChange }: { line: Line; ctx: VisitDocuments; onChange: (l: Line) => void }) {
  const { t } = useLang();
  const warnings = warningsOf(line, ctx);
  if (warnings.length === 0) return null;
  const allergy = warnings.some((w) => w.kind === "ALLERGY");
  const over = warnings.filter((w) => w.kind !== "ALLERGY");
  const box = (checked: boolean, set: (v: boolean) => void) => (
    <label className="flex min-h-11 items-center gap-2 font-bold">
      <input type="checkbox" className="h-5 w-5" checked={checked} onChange={(e) => set(e.target.checked)} />
      {t("doc.ack")}
    </label>
  );
  return (
    <div role="alert" className="grid gap-1 rounded-card bg-danger px-4 py-2 text-on-danger">
      {allergy ? <p className="font-black">⚠ {t("doc.warnAllergy")}</p> : null}
      {allergy && line.ackAllergy ? <p className="font-bold">✓ {t("rx.allergyKept")}</p> : null}
      {over.map((w) => (
        <p key={w.kind} className="font-black">
          ⚠ {t(w.kind === "OVER_MAX_SINGLE" ? "doc.warnSingle" : "doc.warnDaily", { max: "max" in w ? w.max : 0 })}
        </p>
      ))}
      {over.length ? box(line.ackMax, (v) => onChange({ ...line, ackMax: v })) : null}
    </div>
  );
}

function DoseFields({ line, onChange }: { line: Line; onChange: (l: Line) => void }) {
  const { t } = useLang();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field
        label={t("doc.perDay")}
        type="number"
        min={1}
        max={12}
        value={line.dosesPerDay}
        onChange={(e) => onChange({ ...line, dosesPerDay: Math.max(1, Number(e.target.value) || 1) })}
      />
      <Field
        label={t("doc.dose")}
        inputMode="decimal"
        value={line.dose}
        onChange={(e) => onChange({ ...line, dose: e.target.value })}
      />
    </div>
  );
}

export function LineEditor({
  line,
  n,
  ctx,
  onChange,
  onRemove,
}: {
  line: Line;
  n: number;
  ctx: VisitDocuments;
  onChange: (l: Line) => void;
  onRemove: () => void;
}) {
  const { t } = useLang();
  if (!line.medicine) return <MedicineSearch onPick={(m) => onChange({ ...line, medicine: m })} />;
  return (
    <div className="grid gap-3">
      <p className="flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="text-lg font-extrabold">
          {n}. {line.medicine.tradeName} {line.medicine.strength}
        </span>
        <Button variant="quiet" onClick={onRemove}>
          {t("doc.removeLine", { n })}
        </Button>
      </p>
      <DoseFields line={line} onChange={onChange} />
      <Suggestion line={line} ctx={ctx} onUse={(mg) => onChange({ ...line, dose: String(mg) })} />
      <Field
        label={t("doc.instructions")}
        dir="auto"
        value={line.instructions}
        maxLength={300}
        onChange={(e) => onChange({ ...line, instructions: e.target.value })}
      />
      <Warnings line={line} ctx={ctx} onChange={onChange} />
      {warningsOf(line, ctx).some((w) => w.kind === "ALLERGY") && !line.ackAllergy ? (
        <AllergyDialog line={line} onChange={onChange} onRemove={onRemove} />
      ) : null}
    </div>
  );
}
