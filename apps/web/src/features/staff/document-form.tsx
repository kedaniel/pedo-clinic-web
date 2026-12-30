// Write, edit or replace a prescription or a school report (plan B4, visits.md 6-9). The document keeps the
// family's app language; the doctor switches the print language when printing (print.tsx).
import type { DocumentRequest, Medicine, VisitDocuments } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { useEveryMedicine } from "../../hooks/use-staff.ts";
import { useSaveDocument } from "../../hooks/use-visits.ts";
import { useLang } from "../../i18n/i18n.ts";
import { LineEditor } from "./rx-line.tsx";
import { MissingList, NoReadyMedicine } from "./rx-missing.tsx";
import { blankLine, isUntouched, itemRequestOf, lineOf, moveLine, type Line } from "./rx-models.ts";

type Doc = VisitDocuments["documents"][number];
type Kind = Doc["kind"];
export type FormTarget = { kind: Kind; edit: Doc | null; replaces: Doc | null };

function linesOf(doc: Doc | null, medicines: Medicine[]): Line[] {
  return doc?.items.length ? doc.items.map((i) => lineOf(i, medicines)) : [blankLine()];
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
  const items = lines.filter((l) => !isUntouched(l)).map((l) => itemRequestOf(l, ctx));
  if (!items.length || items.some((i) => i === null)) return null;
  return { kind, items: items as NonNullable<(typeof items)[number]>[], ...base };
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

function MoveButtons({ n, count, onMove }: { n: number; count: number; onMove: (by: -1 | 1) => void }) {
  const { t } = useLang();
  const arrow = (by: -1 | 1, label: string, glyph: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={n + by < 1 || n + by > count}
      onClick={() => onMove(by)}
      className="grid min-h-11 min-w-11 place-items-center rounded-control bg-surface-sunken text-lg font-black disabled:opacity-40"
    >
      <span aria-hidden="true">{glyph}</span>
    </button>
  );
  if (count < 2) return null;
  return (
    <span className="flex gap-2">
      {arrow(-1, t("rx.moveUp", { n }), "↑")}
      {arrow(1, t("rx.moveDown", { n }), "↓")}
    </span>
  );
}

function LinesEditor({
  lines,
  ctx,
  printLang,
  onChange,
}: {
  lines: Line[];
  ctx: VisitDocuments;
  printLang: "ar" | "en";
  onChange: (l: Line[]) => void;
}) {
  const { t } = useLang();
  return (
    <section className="grid gap-3" aria-label={t("doc.lines")}>
      {lines.map((line, i) => (
        <div key={line.key} className="grid gap-2 rounded-card border-2 border-border p-3">
          <MoveButtons n={i + 1} count={lines.length} onMove={(by) => onChange(moveLine(lines, i, by))} />
          <LineEditor
            line={line}
            n={i + 1}
            ctx={ctx}
            printLang={printLang}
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

/** Why nothing was saved: the save failed, or something is still missing. */
function Problems({
  failed,
  missing,
  lines,
  ctx,
}: {
  failed: boolean;
  missing: boolean;
  lines: Line[] | null;
  ctx: VisitDocuments;
}) {
  const { t } = useLang();
  return (
    <>
      {failed ? (
        <p role="alert" className="font-bold">
          {t("doc.saveFailed")}
        </p>
      ) : null}
      {missing ? <MissingList lines={lines} ctx={ctx} /> : null}
    </>
  );
}

function FormButtons({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" pending={pending}>
        {t("doc.save")}
      </Button>
      <Button variant="secondary" onClick={onCancel}>
        {t("common.cancel")}
      </Button>
    </div>
  );
}

export function DocumentForm({
  visitId,
  childId,
  ctx,
  target,
  onDone,
}: {
  visitId: number;
  childId: number;
  ctx: VisitDocuments;
  target: FormTarget;
  onDone: () => void;
}) {
  const { t } = useLang();
  const save = useSaveDocument(visitId, childId);
  const all = useEveryMedicine() ?? [];
  const source = target.edit ?? target.replaces;
  // The print language is chosen at the print step (Karen, 2026-12-11); this stays the family's language.
  const language = source?.language ?? ctx.defaultLanguage;
  const [notes, setNotes] = useState(source?.notes ?? "");
  const [text, setText] = useState(source?.reportText ?? "");
  const [lines, setLines] = useState<Line[]>(() => linesOf(source, all));
  const [tried, setTried] = useState(false);
  const isRx = target.kind === "PRESCRIPTION";
  const body = requestOf(target.kind, language, notes, text, lines, ctx, target.replaces?.id);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (body) save.mutate({ id: target.edit?.id ?? null, body }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {isRx ? <NoReadyMedicine medicines={all} /> : null}
      {isRx ? (
        <LinesEditor lines={lines} ctx={ctx} printLang={language === "EN" ? "en" : "ar"} onChange={setLines} />
      ) : (
        <TextBox label={t("doc.reportText")} value={text} onChange={setText} rows={6} />
      )}
      <TextBox label={t("doc.notes")} value={notes} onChange={setNotes} rows={3} />
      <Problems failed={save.isError} missing={tried && !body} lines={isRx ? lines : null} ctx={ctx} />
      <FormButtons pending={save.isPending} onCancel={onDone} />
    </form>
  );
}
