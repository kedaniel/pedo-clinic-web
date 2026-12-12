// Visit comments for the doctor (visits.md 4-5): doctor-only or shared, editable for 24 hours with every version
// kept, shared one way only, and after the lock a correction comment that points at the one it fixes.
import type { VisitDetail } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { useVisitEdit } from "../../hooks/use-visits.ts";
import { useLang } from "../../i18n/i18n.ts";
import { MotherPreview } from "./mother-preview.tsx";

type Comment = VisitDetail["comments"][number];
type Visibility = Comment["visibility"];

function useTime() {
  const { lang } = useLang();
  const f = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (iso: string) => f.format(new Date(iso));
}

function TextArea({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="grid gap-1">
      <span className="font-bold">{label}</span>
      <textarea
        value={value}
        maxLength={4000}
        rows={4}
        dir="auto"
        onChange={(e) => onChange(e.target.value)}
        className="rounded-card border-2 border-border bg-surface px-4 py-3 text-lg"
      />
    </label>
  );
}

function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  const { t } = useLang();
  const options = [
    { v: "DOCTOR_ONLY", label: t("comment.doctorOnly") },
    { v: "SHARED", label: t("comment.shared") },
  ] as const;
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{t("comment.visibility")}</legend>
      {options.map((o) => (
        <label
          key={o.v}
          className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 font-extrabold ${value === o.v ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
        >
          <input
            type="radio"
            name="comment-visibility"
            value={o.v}
            aria-label={o.label}
            className="sr-only"
            checked={value === o.v}
            onChange={() => onChange(o.v)}
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

function CommentEditor({
  comment,
  edit,
  onDone,
}: {
  comment: Comment;
  edit: ReturnType<typeof useVisitEdit>["editComment"];
  onDone: () => void;
}) {
  const { t } = useLang();
  const [body, setBody] = useState(comment.body);
  return (
    <div className="grid gap-2">
      <TextArea value={body} onChange={setBody} label={t("comment.body")} />
      <div className="flex flex-wrap gap-2">
        <Button
          pending={edit.isPending}
          disabled={!body.trim()}
          onClick={() => edit.mutate({ id: comment.id, body }, { onSuccess: onDone })}
        >
          {t("comment.save")}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}

function CommentActions({
  comment,
  visit,
  onEdit,
  onCorrect,
}: {
  comment: Comment;
  visit: VisitDetail;
  onEdit: () => void;
  onCorrect: (id: number) => void;
}) {
  const { t } = useLang();
  const time = useTime();
  const { editComment } = useVisitEdit(visit.id, visit.childId);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {comment.editable ? (
        <>
          <Button variant="quiet" onClick={onEdit}>
            {t("comment.edit")}
          </Button>
          {comment.visibility === "DOCTOR_ONLY" ? (
            <Button
              variant="quiet"
              pending={editComment.isPending}
              onClick={() => editComment.mutate({ id: comment.id, visibility: "SHARED" })}
            >
              {t("comment.share")}
            </Button>
          ) : null}
          <span className="text-sm text-text-muted">
            {t("comment.lockedAt", { time: time(comment.editableUntil) })}
          </span>
        </>
      ) : null}
      {!comment.editable ? (
        <>
          <span className="text-sm font-bold text-text-muted">🔒 {t("comment.isLocked")}</span>
          <Button variant="quiet" onClick={() => onCorrect(comment.id)}>
            {t("comment.correct")}
          </Button>
        </>
      ) : null}
    </div>
  );
}

function CommentItem({
  comment,
  visit,
  onCorrect,
}: {
  comment: Comment;
  visit: VisitDetail;
  onCorrect: (id: number) => void;
}) {
  const { t } = useLang();
  const time = useTime();
  const { editComment } = useVisitEdit(visit.id, visit.childId);
  const [editing, setEditing] = useState(false);
  return (
    <li className="grid gap-2 rounded-card bg-surface-sunken px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Pill tone={comment.visibility === "SHARED" ? "mint" : "surface"}>
          {t(comment.visibility === "SHARED" ? "comment.shared" : "comment.doctorOnly")}
        </Pill>
        {comment.correctsId ? <Pill tone="attention">{t("comment.correction")}</Pill> : null}
        <span className="text-text-muted">
          {t("comment.by", { name: comment.author ?? "", time: time(comment.createdAt) })}
        </span>
        {comment.revisions > 0 ? (
          <span className="text-text-muted">· {t("comment.edited", { n: comment.revisions })}</span>
        ) : null}
      </div>
      {editing ? (
        <CommentEditor comment={comment} edit={editComment} onDone={() => setEditing(false)} />
      ) : (
        <p dir="auto" className="text-lg whitespace-pre-wrap">
          {comment.body}
        </p>
      )}
      {editing ? null : (
        <CommentActions comment={comment} visit={visit} onEdit={() => setEditing(true)} onCorrect={onCorrect} />
      )}
    </li>
  );
}

type DraftState = { body: string; visibility: Visibility };

function Composer({
  visit,
  correctsId,
  onClearCorrection,
  draft,
  onDraft,
}: {
  visit: VisitDetail;
  correctsId: number | null;
  onClearCorrection: () => void;
  draft: DraftState;
  onDraft: (d: DraftState) => void;
}) {
  const { t } = useLang();
  const { addComment } = useVisitEdit(visit.id, visit.childId);
  const { body, visibility } = draft;
  const setBody = (b: string) => onDraft({ body: b, visibility });
  const setVisibility = (v: Visibility) => onDraft({ body, visibility: v });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const request = { body: body.trim(), visibility, ...(correctsId ? { correctsId } : {}) };
    addComment.mutate(request, {
      onSuccess: () => {
        onDraft({ body: "", visibility: "DOCTOR_ONLY" });
        onClearCorrection();
      },
    });
  };
  return (
    <form onSubmit={submit} className="grid gap-3" id="new-comment">
      {correctsId ? (
        <p className="flex flex-wrap items-center gap-2">
          <Pill tone="attention">{t("comment.corrects")}</Pill>
          <Button variant="quiet" onClick={onClearCorrection}>
            {t("comment.cancelCorrection")}
          </Button>
        </p>
      ) : null}
      <TextArea value={body} onChange={setBody} label={t(correctsId ? "comment.correction" : "comment.new")} />
      <VisibilityPicker value={visibility} onChange={setVisibility} />
      {addComment.isError ? <p role="alert">{t("common.error")}</p> : null}
      <Button type="submit" pending={addComment.isPending} disabled={!body.trim()}>
        {t("comment.add")}
      </Button>
    </form>
  );
}

export function Comments({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const [correctsId, setCorrectsId] = useState<number | null>(null);
  const [draft, setDraft] = useState<DraftState>({ body: "", visibility: "DOCTOR_ONLY" });
  const correct = (id: number) => {
    setCorrectsId(id);
    document.getElementById("new-comment")?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <Card title={t("comment.title")}>
      <div className="grid gap-4">
        {visit.comments.length === 0 ? (
          <p className="text-text-muted">{t("comment.none")}</p>
        ) : (
          <ol className="grid gap-2">
            {visit.comments.map((c) => (
              <CommentItem key={c.id} comment={c} visit={visit} onCorrect={correct} />
            ))}
          </ol>
        )}
        {/* A locked visit takes only a correction note (visits.md 5; Karen, 2026-12-12). */}
        {visit.editable || correctsId ? (
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
            <Composer
              visit={visit}
              correctsId={correctsId}
              onClearCorrection={() => setCorrectsId(null)}
              draft={draft}
              onDraft={setDraft}
            />
            <MotherPreview visit={visit} draft={{ body: draft.body, shared: draft.visibility === "SHARED" }} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}
