// The doctor's visit screen (plan B2, A-Doctor mock-up): the child with the red allergy banner, new visit or follow-up with the
// free-window rule, today's weight, the follow-up date on a paid visit, and comments (visits.md 3-5).
import { addDays, type VisitDetail } from "@pedo/shared";
import { Button } from "../../design/button.tsx";
import { Callout, Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { useVisit, useVisitEdit } from "../../hooks/use-visits.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { Comments } from "./comments.tsx";
import { GiveVaccine } from "./give-vaccine.tsx";
import { DocumentsCard } from "./documents.tsx";
import { MeasurementsForm } from "./measurements.tsx";
import { canSetFollowUp, feeOf, type Fee } from "./models.ts";
import { AllergyBanner, ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

/** The A-Doctor header: the child, the visit day and branch, the visit type, then the red allergy banner. */
function VisitHeader({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const child = useChildProfile(visit.childId);
  const kind =
    visit.kind === "NEW"
      ? t("staff.kindNew")
      : visit.kind === "FOLLOW_UP"
        ? t("staff.kindFollowUp")
        : t("staff.kindUnset");
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          {child.data ? (
            <a href={staffHref({ name: "child", id: visit.childId })} className="w-fit">
              <ChildRow child={child.data} today={child.data.today} />
            </a>
          ) : null}
          <h1 className="text-sm text-text-muted">
            {t("visit.title", { day: formatDay(lang, visit.on) })} ·{" "}
            {lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}
          </h1>
        </div>
        <div className="rounded-card bg-surface px-4 py-2 text-sm">
          <p className="text-text-muted">{t("visit.kind")}</p>
          <p className="text-base font-bold text-success">{kind}</p>
        </div>
      </div>
      {child.data ? <AllergyBanner allergies={child.data.allergies ?? []} /> : null}
    </div>
  );
}

function FeeNote({ fee }: { fee: Fee }) {
  const { lang, t } = useLang();
  if (fee.status === "FREE_FOLLOW_UP")
    return <Callout>{t("visit.freeFollowUp", { day: formatDay(lang, fee.paidOn) })}</Callout>;
  if (fee.status === "PAID_FOLLOW_UP") return <Callout>{t("visit.paidFollowUp")}</Callout>;
  return null;
}

function KindPicker({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  const options = [
    { kind: "NEW", label: t("staff.kindNew") },
    { kind: "FOLLOW_UP", label: t("staff.kindFollowUp") },
  ] as const;
  return (
    <fieldset className="grid gap-2" disabled={!visit.editable || update.isPending}>
      <legend className="mb-1 font-bold">{t("visit.kind")}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.kind}
            className={`flex min-h-12 cursor-pointer items-center rounded-control px-5 font-extrabold ${visit.kind === o.kind ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
          >
            <input
              type="radio"
              className="sr-only"
              checked={visit.kind === o.kind}
              onChange={() => update.mutate({ kind: o.kind })}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FollowUpForm({ visit, fee }: { visit: VisitDetail; fee: Fee }) {
  const { t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  if (fee.status === "UNMARKED") return null;
  if (!canSetFollowUp(fee)) return <p className="text-text-muted">{t("visit.followUpNotPaid")}</p>;
  return (
    <div className="grid gap-2">
      <Field
        label={t("visit.followUp")}
        type="date"
        min={addDays(visit.on, 1)}
        value={visit.followUpOn ?? ""}
        disabled={!visit.editable || update.isPending}
        hint={t("visit.followUpHint")}
        onChange={(e) => e.target.value && update.mutate({ followUpOn: e.target.value })}
      />
      {visit.followUpOn && visit.editable ? (
        <Button variant="quiet" onClick={() => update.mutate({ followUpOn: null })}>
          {t("visit.clearFollowUp")}
        </Button>
      ) : null}
    </div>
  );
}

function VisitBody({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const fee = feeOf(visit.kind, visit.on, visit.lastPaidVisitOn);
  return (
    <>
      <VisitHeader visit={visit} />
      {!visit.editable ? <Callout>{t("visit.locked")}</Callout> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid gap-4">
          <Comments visit={visit} />
          <DocumentsCard visitId={visit.id} />
        </div>
        <div className="grid gap-4">
          <Card>
            <div className="grid gap-4">
              <KindPicker visit={visit} />
              <FeeNote fee={fee} />
              <FollowUpForm visit={visit} fee={fee} />
            </div>
          </Card>
          <Card>
            <MeasurementsForm visit={visit} />
          </Card>
          <GiveVaccine visit={visit} />
        </div>
      </div>
    </>
  );
}

export function VisitScreen({ id }: { id: number }) {
  const query = useVisit(id);
  return (
    <Page back="#/queue">
      <Async query={query}>{(visit) => <VisitBody visit={visit} />}</Async>
    </Page>
  );
}
