// "What the mother will see" (Karen, 2026-12-10): a small phone beside the notes that shows this visit as the
// mother's app shows it, shared notes only, with the note being typed added live when it is set to shared.
import type { VisitDetail } from "@pedo/shared";
import { formatDay, useLang } from "../../i18n/i18n.ts";

type Draft = { body: string; shared: boolean };

export function MotherPreview({ visit, draft }: { visit: VisitDetail; draft: Draft }) {
  const { lang, t } = useLang();
  const shared = visit.comments.filter((c) => c.visibility === "SHARED").map((c) => c.body);
  const typing = draft.body.trim();
  return (
    <aside aria-label={t("preview.title")} className="grid content-start gap-2">
      <h3 className="font-extrabold">{t("preview.title")}</h3>
      <div className="mx-auto w-full max-w-64 rounded-[32px] border-4 border-text bg-bg p-3 shadow-md">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-border" aria-hidden="true" />
        <div className="grid gap-2 rounded-card bg-surface p-3 text-sm">
          <p className="font-black">{t("preview.visitOn", { day: formatDay(lang, visit.on) })}</p>
          {shared.length === 0 && !(typing && draft.shared) ? (
            <p className="text-text-muted">{t("preview.nothing")}</p>
          ) : null}
          {shared.map((body, i) => (
            <p key={i} dir="auto" className="whitespace-pre-wrap">
              {body}
            </p>
          ))}
          {typing && draft.shared ? (
            <p dir="auto" className="rounded-control bg-mint p-2 whitespace-pre-wrap">
              {typing}
            </p>
          ) : null}
        </div>
      </div>
      {typing && !draft.shared ? <p className="text-sm text-text-muted">{t("preview.onlyYou")}</p> : null}
    </aside>
  );
}
