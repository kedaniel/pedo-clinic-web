// The documents of a visit for the doctor (plan B4): status of each (editable, locked, replaced), and writing,
// editing, replacing and printing them (visits.md 6-7).
import type { VisitDocuments } from "@pedo/shared";
import { useState } from "react";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { useEveryMedicine } from "../../hooks/use-staff.ts";
import { useSendDocument, useVisitDocuments } from "../../hooks/use-visits.ts";
import { formatDay, useLang, type Lang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { DocumentForm, type FormTarget } from "./document-form.tsx";

type Doc = VisitDocuments["documents"][number];

const timeOf = (lang: Lang, at: Date) =>
  new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(at);

function Status({ doc }: { doc: Doc }) {
  const { lang, t } = useLang();
  const until = new Date(Date.parse(doc.createdAt) + 24 * 3_600_000);
  const time = timeOf(lang, until);
  if (doc.replacedById) return <Pill tone="sunken">{t("doc.replaced", { id: doc.replacedById })}</Pill>;
  if (doc.editable) return <Pill tone="mint">{t("doc.editableUntil", { time })}</Pill>;
  return <Pill tone="sunken">🔒 {t("doc.locked")}</Pill>;
}

/** Send, or when it was sent (visits.md 15). The family sees nothing before Send. */
function SendState({ doc, visitId }: { doc: Doc; visitId: number }) {
  const { lang, t } = useLang();
  const send = useSendDocument(visitId);
  if (doc.sentAt) return <Pill tone="mint">✓ {t("doc.sentAt", { time: timeOf(lang, new Date(doc.sentAt)) })}</Pill>;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Pill tone="attention">{t("doc.notSent")}</Pill>
      <Button pending={send.isPending} onClick={() => send.mutate(doc.id)}>
        {t("doc.send")}
      </Button>
      {send.isError ? <span role="alert">{t("common.error")}</span> : null}
    </span>
  );
}

type RowProps = { doc: Doc; visitId: number; onEdit: () => void; onReplace: () => void };

function DocRow({ doc, visitId, onEdit, onReplace }: RowProps) {
  const { lang, t } = useLang();
  return (
    <li className="grid gap-2 rounded-card bg-surface-sunken px-4 py-3">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-extrabold">
          {t(doc.kind === "PRESCRIPTION" ? "doc.rx" : "doc.report", { id: doc.id })}
        </span>
        <span className="text-sm text-text-muted">{formatDay(lang, doc.issuedOn)}</span>
        <Status doc={doc} />
        {doc.replacesId ? <Pill tone="attention">{t("doc.replaces", { id: doc.replacesId })}</Pill> : null}
      </p>
      {doc.items.length ? (
        <ul dir="ltr" className="text-sm">
          {doc.items.map((i) => (
            <li key={i.position}>
              {i.tradeName} {i.strength}
              {i.doseMg ? ` · ${i.doseMg} mg` : ""} · <span dir="auto">{i.instructions}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {doc.replacedById ? null : <SendState doc={doc} visitId={visitId} />}
        {doc.editable ? (
          <Button variant="secondary" onClick={onEdit}>
            {t("doc.edit")}
          </Button>
        ) : null}
        {!doc.editable && !doc.replacedById ? (
          <Button variant="secondary" onClick={onReplace}>
            {t("doc.replace")}
          </Button>
        ) : null}
        {!doc.replacedById ? (
          <ButtonLink variant="quiet" href={`#/print/${doc.id}`}>
            {t("doc.open")}
          </ButtonLink>
        ) : null}
      </div>
    </li>
  );
}

function DocumentsBody({
  visitId,
  childId,
  ctx,
  locked,
}: {
  visitId: number;
  childId: number;
  ctx: VisitDocuments;
  locked: boolean;
}) {
  const { t } = useLang();
  const [target, setTarget] = useState<FormTarget | null>(null);
  const medicinesReady = useEveryMedicine() !== undefined;
  if (target && medicinesReady)
    return (
      <DocumentForm visitId={visitId} childId={childId} ctx={ctx} target={target} onDone={() => setTarget(null)} />
    );
  return (
    <div className="grid gap-3">
      {ctx.documents.length === 0 ? <p className="text-text-muted">{t("doc.none")}</p> : null}
      <ol className="grid gap-2">
        {ctx.documents.map((d) => (
          <DocRow
            key={d.id}
            doc={d}
            visitId={visitId}
            onEdit={() => setTarget({ kind: d.kind, edit: d, replaces: null })}
            onReplace={() => setTarget({ kind: d.kind, edit: null, replaces: d })}
          />
        ))}
      </ol>
      {locked ? null : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setTarget({ kind: "PRESCRIPTION", edit: null, replaces: null })}>
            {t("doc.newRx")}
          </Button>
          <Button variant="secondary" onClick={() => setTarget({ kind: "SCHOOL_REPORT", edit: null, replaces: null })}>
            {t("doc.newReport")}
          </Button>
        </div>
      )}
    </div>
  );
}

/** `locked`: the visit is past its 24 hours, so no new document; a locked one can still be replaced (visits.md 7). */
export function DocumentsCard({
  visitId,
  childId,
  locked = false,
}: {
  visitId: number;
  childId: number;
  locked?: boolean;
}) {
  const { t } = useLang();
  const query = useVisitDocuments(visitId);
  return (
    <Card title={t("doc.title")}>
      <Async query={query}>
        {(ctx) => <DocumentsBody visitId={visitId} childId={childId} ctx={ctx} locked={locked} />}
      </Async>
    </Card>
  );
}
