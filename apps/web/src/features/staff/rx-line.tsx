// One prescription line (plans B4, RX): pick a medicine, see the weight-based calculation (medicines.md 3, 5, 10,
// 11), set the amount, times and duration, read the line as it prints, and acknowledge any warning (maximum dose,
// allergy) before saving (medicines.md 6).
import { DURATION_KINDS, doseLineText, doseUnitOf, type VisitDocuments } from "@pedo/shared";
import { Button } from "../../design/button.tsx";
import { Field, SelectField } from "../../design/field.tsx";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { MedicinePicker } from "./rx-picker.tsx";
import {
  doseLineOf,
  doseMgOf,
  lineFor,
  needsConfirm,
  numberOf,
  suggestionOf,
  warningsOf,
  withAmount,
  withTimes,
  type Line,
} from "./rx-models.ts";

type Change = (l: Line) => void;

function Calculation({ line, ctx, onChange }: { line: Line; ctx: VisitDocuments; onChange: Change }) {
  const { lang, t } = useLang();
  const m = line.medicine!;
  if (m.form === "OTHER")
    return (
      <p className="text-sm font-bold">
        {t("rx.fixed", { dose: "" })}
        <bdi dir="auto">{m.fixedDose}</bdi>
      </p>
    );
  const s = suggestionOf(line, ctx);
  if (!s || s.status === "NO_RULE") return <p className="text-sm text-text-muted">{t("doc.noRule")}</p>;
  if (s.status === "NEEDS_TODAY_WEIGHT")
    return (
      <p className="rounded-card bg-attention px-3 py-2 text-sm font-bold text-on-attention">{t("doc.needWeight")}</p>
    );
  const unit = t(`rx.unit.${doseUnitOf(m.form!)!}`);
  if (s.status === "TOO_SMALL") return <p className="text-sm font-bold">{t("rx.tooSmall", { mg: s.exactMg, unit })}</p>;
  const calc = {
    kg: s.kg,
    perKg: m.dosePerKgDayMg ?? 0,
    day: s.dayMg,
    times: line.timesPerDay,
    exact: s.exactMg,
    on: formatDay(lang, ctx.weight!.on),
  };
  return (
    <div className="grid gap-2 rounded-card bg-surface-sunken px-3 py-2 text-sm">
      <p>{t("rx.calc", calc)}</p>
      {numberOf(line.amount) === s.amount ? null : (
        <Button variant="quiet" className="w-fit" onClick={() => onChange(withAmount(line, String(s.amount)))}>
          {t("rx.use", { amount: s.amount, unit, mg: s.doseMg })}
        </Button>
      )}
    </div>
  );
}

/** The dose box: it starts with the calculated amount, marked "to confirm" until he confirms or changes it. */
function AmountField({ line, onChange }: { line: Line; onChange: Change }) {
  const { t } = useLang();
  const unit = doseUnitOf(line.medicine!.form!);
  const mg = doseMgOf(line);
  if (!unit) return null;
  const waiting = needsConfirm(line);
  return (
    <div className={`grid content-start gap-2 ${waiting ? "rounded-card bg-attention p-3 text-on-attention" : ""}`}>
      <Field
        label={t(`rx.amount.${unit}`)}
        inputMode="decimal"
        dir="ltr"
        className="text-text"
        value={line.amount}
        hint={mg === null ? undefined : t("rx.amountMg", { mg })}
        onChange={(e) => onChange(withAmount(line, e.target.value))}
      />
      {waiting ? (
        <span className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" className="text-text" onClick={() => onChange({ ...line, confirmed: true })}>
            {t("rx.confirm")}
          </Button>
          <span className="font-bold">{t("rx.toConfirm")}</span>
        </span>
      ) : null}
    </div>
  );
}

function DoseFields({ line, ctx, onChange }: { line: Line; ctx: VisitDocuments; onChange: Change }) {
  const { t } = useLang();
  return (
    <div className="grid items-start gap-3 sm:grid-cols-2">
      <AmountField line={line} onChange={onChange} />
      <Field
        label={t("rx.times")}
        type="number"
        min={1}
        max={12}
        dir="ltr"
        value={line.timesPerDay}
        onChange={(e) => onChange(withTimes(line, Math.min(12, Math.max(1, Number(e.target.value) || 1)), ctx))}
      />
      <SelectField
        label={t("rx.duration")}
        value={line.durationKind}
        onChange={(v) => onChange({ ...line, durationKind: v as Line["durationKind"] })}
        options={DURATION_KINDS.map((k) => ({ value: k, label: t(`rx.duration.${k}`) }))}
      />
      {line.durationKind === "DAYS" ? (
        <Field
          label={t("rx.days")}
          inputMode="numeric"
          dir="ltr"
          value={line.durationDays}
          onChange={(e) => onChange({ ...line, durationDays: e.target.value })}
        />
      ) : null}
    </div>
  );
}

/** The line as it will print, in the prescription's language. */
function Preview({ line, printLang }: { line: Line; printLang: "ar" | "en" }) {
  const { t } = useLang();
  const dose = doseLineOf(line);
  return (
    <div className="grid gap-1 rounded-card border-2 border-dashed border-border px-3 py-2">
      <span className="text-sm font-bold text-text-muted">{t("rx.preview")}</span>
      {dose ? (
        <p lang={printLang} dir={printLang === "ar" ? "rtl" : "ltr"} className="font-extrabold">
          {doseLineText(printLang, dose)}
        </p>
      ) : (
        <p className="text-sm">{t("rx.fillIn")}</p>
      )}
      {line.instructions.trim() ? <p dir="auto">{line.instructions}</p> : null}
    </div>
  );
}

/**
 * A medicine on the allergy list stops the form with a dialog the doctor must answer (Karen, 2026-12-11): keep it
 * after checking, or remove it. Still a confirmation, not a ban (medicines.md 6).
 */
function AllergyDialog({ line, onChange, onRemove }: { line: Line; onChange: Change; onRemove: () => void }) {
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

function Warnings({ line, ctx, onChange }: { line: Line; ctx: VisitDocuments; onChange: Change }) {
  const { t } = useLang();
  const warnings = warningsOf(line, ctx);
  if (warnings.length === 0) return null;
  const allergy = warnings.some((w) => w.kind === "ALLERGY");
  const over = warnings.filter((w) => w.kind !== "ALLERGY");
  return (
    <div role="alert" className="grid gap-1 rounded-card bg-danger px-4 py-2 text-on-danger">
      {allergy ? <p className="font-black">⚠ {t("doc.warnAllergy")}</p> : null}
      {allergy && line.ackAllergy ? <p className="font-bold">✓ {t("rx.allergyKept")}</p> : null}
      {over.map((w) => (
        <p key={w.kind} className="font-black">
          ⚠ {t(w.kind === "OVER_MAX_SINGLE" ? "doc.warnSingle" : "doc.warnDaily", { max: "max" in w ? w.max : 0 })}
        </p>
      ))}
      {over.length ? (
        <label className="flex min-h-11 items-center gap-2 font-bold">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={line.ackMax}
            onChange={(e) => onChange({ ...line, ackMax: e.target.checked })}
          />
          {t("doc.ack")}
        </label>
      ) : null}
    </div>
  );
}

export function LineEditor({
  line,
  n,
  ctx,
  printLang,
  onChange,
  onRemove,
}: {
  line: Line;
  n: number;
  ctx: VisitDocuments;
  printLang: "ar" | "en";
  onChange: Change;
  onRemove: () => void;
}) {
  const { t } = useLang();
  if (!line.medicine?.form) return <MedicinePicker onPick={(m) => onChange(lineFor(m, ctx, line))} />;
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
      <Calculation line={line} ctx={ctx} onChange={onChange} />
      <DoseFields line={line} ctx={ctx} onChange={onChange} />
      <Field
        label={t("rx.extra")}
        dir="auto"
        value={line.instructions}
        maxLength={300}
        onChange={(e) => onChange({ ...line, instructions: e.target.value })}
      />
      <Preview line={line} printLang={printLang} />
      <Warnings line={line} ctx={ctx} onChange={onChange} />
      {warningsOf(line, ctx).some((w) => w.kind === "ALLERGY") && !line.ackAllergy ? (
        <AllergyDialog line={line} onChange={onChange} onRemove={onRemove} />
      ) : null}
    </div>
  );
}
