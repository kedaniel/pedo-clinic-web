// The diagnosis of a visit in its own field (visits.md 14, DR-80): editable for 24 hours like the rest of the visit,
// then locked; a later fix is a correction kept beside the original. A visit can be finished without one.
import type { VisitDetail } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { useVisitEdit } from "../../hooks/use-visits.ts";
import { useLang } from "../../i18n/i18n.ts";

function DiagnosisForm({
  label,
  start,
  pending,
  failed,
  onSave,
}: {
  label: string;
  start: string;
  pending: boolean;
  failed: boolean;
  onSave: (text: string) => void;
}) {
  const { t } = useLang();
  const [text, setText] = useState(start);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(text.trim());
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <label className="grid gap-1">
        <span className="font-bold">{label}</span>
        <textarea
          dir="auto"
          rows={2}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="rounded-card border-2 border-border bg-surface px-4 py-3 text-lg"
        />
      </label>
      {failed ? (
        <p role="alert" className="font-bold">
          {t("dx.failed")}
        </p>
      ) : null}
      <Button type="submit" variant="secondary" className="w-fit" pending={pending} disabled={text.trim() === start}>
        {t("common.save")}
      </Button>
    </form>
  );
}

/** The original, then each correction with who and when. */
function Recorded({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const time = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const replaced = visit.diagnosisCorrections.length > 0;
  return (
    <>
      {visit.diagnosis ? (
        <p dir="auto" className={`text-lg whitespace-pre-wrap ${replaced ? "text-text-muted" : "font-bold"}`}>
          {visit.diagnosis}
        </p>
      ) : (
        <p className="text-text-muted">{t("dx.none")}</p>
      )}
      {visit.diagnosisCorrections.map((c) => (
        <div key={c.id} className="grid gap-1 rounded-card bg-surface-sunken px-4 py-3">
          <p className="text-sm text-text-muted">
            {t("dx.correction", { name: c.author ?? "", time: time.format(new Date(c.createdAt)) })}
          </p>
          <p dir="auto" className="text-lg font-bold whitespace-pre-wrap">
            {c.body}
          </p>
        </div>
      ))}
    </>
  );
}

function LockedDiagnosis({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const { correctDiagnosis } = useVisitEdit(visit.id, visit.childId);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Recorded visit={visit} />
      {open ? (
        <DiagnosisForm
          label={t("dx.correctLabel")}
          start=""
          pending={correctDiagnosis.isPending}
          failed={correctDiagnosis.isError}
          onSave={(text) => correctDiagnosis.mutate(text, { onSuccess: () => setOpen(false) })}
        />
      ) : (
        <Button variant="quiet" className="w-fit" onClick={() => setOpen(true)}>
          {t("dx.correct")}
        </Button>
      )}
    </>
  );
}

function OpenDiagnosis({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  return (
    <>
      <p className="text-sm text-text-muted">{t("dx.hint")}</p>
      <DiagnosisForm
        label={t("dx.label")}
        start={visit.diagnosis ?? ""}
        pending={update.isPending}
        failed={update.isError}
        onSave={(text) => update.mutate({ diagnosis: text || null })}
      />
      {update.isSuccess ? <p role="status">✓ {t("dx.saved")}</p> : null}
    </>
  );
}

export function DiagnosisCard({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  return (
    <Card title={t("dx.title")}>
      <div className="grid gap-3">
        {visit.editable ? <OpenDiagnosis visit={visit} /> : <LockedDiagnosis visit={visit} />}
      </div>
    </Card>
  );
}
