// The doctor's visit screen (plan B2): the child with the red allergy banner, new visit or follow-up with the
// free-window rule, today's weight, the follow-up date on a paid visit, and comments (visits.md 3-5).
import { addDays, type VisitDetail } from "@pedo/shared";
import { useState, type FormEvent } from "react";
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
import { canSetFollowUp, feeOf, gramsOf, kgOf, type Fee } from "./models.ts";
import { AllergyBanner, ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

function ChildHeader({ childId }: { childId: number }) {
  const child = useChildProfile(childId);
  if (!child.data) return null;
  return (
    <div className="grid gap-3">
      <a href={staffHref({ name: "child", id: childId })} className="w-fit">
        <ChildRow child={child.data} today={child.data.today} />
      </a>
      <AllergyBanner allergies={child.data.allergies ?? []} />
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

function WeightForm({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  const [typed, setTyped] = useState(visit.weightGrams ? kgOf(visit.weightGrams) : "");
  const grams = gramsOf(typed);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (grams) update.mutate({ weightGrams: grams });
  };
  const last = visit.lastWeight;
  return (
    <form onSubmit={submit} className="grid gap-2">
      <Field
        label={t("visit.weight")}
        inputMode="decimal"
        value={typed}
        disabled={!visit.editable}
        hint={
          last
            ? t("visit.lastWeight", { kg: kgOf(last.grams), day: formatDay(lang, last.on) })
            : t("visit.noLastWeight")
        }
        onChange={(e) => setTyped(e.target.value)}
      />
      <Button
        type="submit"
        variant="secondary"
        pending={update.isPending}
        disabled={!visit.editable || !grams || grams === visit.weightGrams}
      >
        {t("common.save")}
      </Button>
    </form>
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
  const { lang, t } = useLang();
  const fee = feeOf(visit.kind, visit.on, visit.lastPaidVisitOn);
  return (
    <>
      <h1 className="text-2xl font-black">
        {t("visit.title", { day: formatDay(lang, visit.on) })} ·{" "}
        {lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}
      </h1>
      <ChildHeader childId={visit.childId} />
      {!visit.editable ? <Callout>{t("visit.locked")}</Callout> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="grid gap-4">
            <KindPicker visit={visit} />
            <FeeNote fee={fee} />
            <FollowUpForm visit={visit} fee={fee} />
          </div>
        </Card>
        <Card>
          <WeightForm visit={visit} />
        </Card>
      </div>
      <Comments visit={visit} />
      <GiveVaccine visit={visit} />
      <DocumentsCard visitId={visit.id} />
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
