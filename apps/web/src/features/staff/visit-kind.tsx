// New visit or follow-up as two buttons in the visit header (Karen, 2026-12-11), replacing "Visit type not chosen".
// The kind the follow-up rule suggests is marked; one tap saves it (finance.md 1).
import type { VisitDetail } from "@pedo/shared";
import { useVisitEdit } from "../../hooks/use-visits.ts";
import { useLang } from "../../i18n/i18n.ts";
import { suggestedKind } from "./models.ts";

export function VisitKind({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  const suggested = visit.kind === null ? suggestedKind(visit.on, visit.lastPaidVisitOn) : null;
  const options = [
    { kind: "NEW", label: t("staff.kindNew") },
    { kind: "FOLLOW_UP", label: t("staff.kindFollowUp") },
  ] as const;
  return (
    <fieldset className="flex flex-wrap items-center gap-2" disabled={!visit.editable || update.isPending}>
      <legend className="sr-only">{t("visit.kind")}</legend>
      {options.map((o) => (
        <label
          key={o.kind}
          className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-4 font-extrabold ${visit.kind === o.kind ? "bg-primary text-on-primary" : suggested === o.kind ? "bg-mint ring-2 ring-primary" : "bg-surface-sunken"}`}
        >
          <input
            type="radio"
            className="sr-only"
            checked={visit.kind === o.kind}
            onChange={() => update.mutate({ kind: o.kind })}
          />
          {o.label}
          {suggested === o.kind ? <span className="text-sm font-bold">· {t("visit.suggested")}</span> : null}
        </label>
      ))}
    </fieldset>
  );
}
