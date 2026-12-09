// Write, edit or replace a prescription or a school report (plan B4, visits.md 6-9). The print language starts
// at the family's app language; the doctor can switch it.
import type { DocumentRequest, Medicine, VisitDocuments } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { useMedicineOptions } from "../../hooks/use-staff.ts";
import { useSaveDocument } from "../../hooks/use-visits.ts";
import { useLang } from "../../i18n/i18n.ts";
import { doseOf, LineEditor, suggestedOf, warningsOf, type Line } from "./rx-line.tsx";

type Doc = VisitDocuments["documents"][number];
type Kind = Doc["kind"];
export type FormTarget = { kind: Kind; edit: Doc | null; replaces: Doc | null };

let nextKey = 1;
const blankLine = (): Line => ({
  key: nextKey++,
  medicine: null,
  dosesPerDay: 3,
  dose: "",
  instructions: "",
  ackMax: false,
  ackAllergy: false,
});

function linesOf(doc: Doc | null, medicines: Medicine[]): Line[] {
  if (!doc?.items.length) return [blankLine()];
  return doc.items.map((i) => ({
    ...blankLine(),
    medicine: medicines.find((m) => m.id === i.medicineId) ?? null,
    dose: i.doseMg === null ? "" : String(i.doseMg),
    instructions: i.instructions,
    ackMax: i.maxDoseAcknowledged,
    ackAllergy: i.allergyAcknowledged,
  }));
}

function requestOf(
  kind: Kind,
  language: "AR" | "EN",
  notes: string,
  text: string,
  lines: Line[],
  ctx: VisitDocuments,
  replacesId?: number,
): DocumentRequest | null {
  const base = { language, notes: notes.trim() || null, ...(replacesId ? { replacesId } : {}) };
  if (kind === "SCHOOL_REPORT") return text.trim() ? { kind, reportText: text.trim(), ...base } : null;
  const ready = lines.filter((l) => l.medicine);
  const blocked = ready.some((l) => {
    const w = warningsOf(l, ctx);
    return (
      !l.instructions.trim() ||
      (w.some((x) => x.kind === "ALLERGY") && !l.ackAllergy) ||
      (w.some((x) => x.kind !== "ALLERGY") && !l.ackMax)
    );
  });
  if (!ready.length || blocked) return null;
  const items = ready.map((l) => {
    const dose = doseOf(l);
    return {
      medicineId: l.medicine!.id,
      doseMg: dose && dose > 0 ? dose : null,
      suggestedDoseMg: suggestedOf(l, ctx),
      dosesPerDay: l.dosesPerDay,
      instructions: l.instructions.trim(),
      acknowledgeMaxDose: l.ackMax,
      acknowledgeAllergy: l.ackAllergy,
    };
  });
  return { kind, items, ...base };
}

function LanguagePicker({ value, onChange }: { value: "AR" | "EN"; onChange: (v: "AR" | "EN") => void }) {
  const { t } = useLang();
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="me-2 font-bold">{t("doc.language")}</legend>
      {(["AR", "EN"] as const).map((l) => (
        <label
          key={l}
          className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 font-extrabold ${value === l ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
        >
          <input type="radio" className="sr-only" checked={value === l} onChange={() => onChange(l)} />
          {t(l === "AR" ? "doc.arabic" : "doc.english")}
        </label>
      ))}
    </fieldset>
  );
}

export function TextBox({
  label,
  value,
  onChange,
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
}) {
  return (
    <label className="grid gap-1">
      <span className="font-bold">{label}</span>
      <textarea
        dir="auto"
        rows={rows}
        maxLength={4000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-card border-2 border-border bg-surface px-4 py-3 text-lg"
      />
    </label>
  );
}

function LinesEditor({ lines, ctx, onChange }: { lines: Line[]; ctx: VisitDocuments; onChange: (l: Line[]) => void }) {
  const { t } = useLang();
  return (
    <section className="grid gap-3" aria-label={t("doc.lines")}>
      {lines.map((line, i) => (
        <div key={line.key} className="rounded-card border-2 border-border p-3">
          <LineEditor
            line={line}
            n={i + 1}
            ctx={ctx}
            onChange={(l) => onChange(lines.map((x) => (x.key === l.key ? l : x)))}
            onRemove={() => onChange(lines.filter((x) => x.key !== line.key))}
          />
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...lines, blankLine()])}>
        {t("doc.addLine")}
      </Button>
    </section>
  );
}

export function DocumentForm({
  visitId,
  ctx,
  target,
  onDone,
}: {
  visitId: number;
  ctx: VisitDocuments;
  target: FormTarget;
  onDone: () => void;
}) {
  const { t } = useLang();
  const save = useSaveDocument(visitId);
  const all = useMedicineOptions("", true).data?.medicines ?? [];
  const source = target.edit ?? target.replaces;
  const [language, setLanguage] = useState(source?.language ?? ctx.defaultLanguage);
  const [notes, setNotes] = useState(source?.notes ?? "");
  const [text, setText] = useState(source?.reportText ?? "");
  const [lines, setLines] = useState<Line[]>(() => linesOf(source, all));
  const body = requestOf(target.kind, language, notes, text, lines, ctx, target.replaces?.id);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (body) save.mutate({ id: target.edit?.id ?? null, body }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <LanguagePicker value={language} onChange={setLanguage} />
      {target.kind === "PRESCRIPTION" ? (
        <LinesEditor lines={lines} ctx={ctx} onChange={setLines} />
      ) : (
        <TextBox label={t("doc.reportText")} value={text} onChange={setText} rows={6} />
      )}
      <TextBox label={t("doc.notes")} value={notes} onChange={setNotes} rows={3} />
      {save.isError ? (
        <p role="alert" className="font-bold">
          {t("common.error")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={save.isPending} disabled={!body}>
          {t("doc.save")}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
