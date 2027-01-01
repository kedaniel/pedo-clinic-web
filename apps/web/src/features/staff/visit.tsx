// The doctor's visit screen (plan B2, Karen 2026-12-11): the sticky patient header (visit-header.tsx) with new visit
// or follow-up, then in order: measurements with BMI and the growth chart, the diagnosis, notes with the mother
// preview, prescriptions, vaccines due and given, the follow-up date on a paid visit (visits.md 3-5), and one Finish
// visit at the end (visits.md 11).
import { addDays, type VisitDetail } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { Callout, Card } from "../../design/card.tsx";
import { DateField } from "../../design/date-field.tsx";
import { useFinishVisit, useVisit, useVisitEdit } from "../../hooks/use-visits.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { GrowthCard } from "../growth/growth-card.tsx";
import { DiagnosisCard } from "./diagnosis.tsx";
import { Comments } from "./comments.tsx";
import { GiveVaccine } from "./give-vaccine.tsx";
import { DocumentsCard } from "./documents.tsx";
import { MeasurementsForm } from "./measurements.tsx";
import { canSetFollowUp, feeOf, type Fee } from "./models.ts";
import { VaccineHistory } from "./vaccine-history.tsx";
import { VisitHeader } from "./visit-header.tsx";

function FeeNote({ fee }: { fee: Fee }) {
  const { lang, t } = useLang();
  if (fee.status === "FREE_FOLLOW_UP")
    return <Callout>{t("visit.freeFollowUp", { day: formatDay(lang, fee.paidOn) })}</Callout>;
  if (fee.status === "PAID_FOLLOW_UP") return <Callout>{t("visit.paidFollowUp")}</Callout>;
  return null;
}

function FollowUpForm({ visit, fee }: { visit: VisitDetail; fee: Fee }) {
  const { lang, t } = useLang();
  const { update } = useVisitEdit(visit.id, visit.childId);
  const [early, setEarly] = useState(false);
  const save = (day: string) => {
    const tooEarly = day <= visit.on;
    setEarly(tooEarly);
    if (tooEarly) update.reset();
    else update.mutate({ followUpOn: day });
  };
  const failed = update.isError ? t("visit.followUpFailed") : null;
  if (fee.status === "UNMARKED") return null;
  if (!canSetFollowUp(fee)) return <p className="text-text-muted">{t("visit.followUpNotPaid")}</p>;
  return (
    <div className="grid gap-2">
      <DateField
        label={t("visit.followUp")}
        min={addDays(visit.on, 1)}
        value={visit.followUpOn ?? ""}
        disabled={!visit.editable || update.isPending}
        hint={t("visit.followUpHint")}
        error={early ? t("visit.followUpEarly", { day: formatDay(lang, visit.on) }) : failed}
        onChange={(day) => day && save(day)}
      />
      {update.isSuccess && visit.followUpOn ? <p role="status">✓ {t("visit.followUpSaved")}</p> : null}
      {visit.followUpOn && visit.editable ? (
        <Button variant="quiet" onClick={() => update.mutate({ followUpOn: null })}>
          {t("visit.clearFollowUp")}
        </Button>
      ) : null}
    </div>
  );
}

/** The growth chart as soon as this visit has a measurement, with a point per visit and this one marked (DR-74, 75). */
function VisitGrowth({ visit }: { visit: VisitDetail }) {
  const child = useChildProfile(visit.childId).data;
  const measured = visit.weightGrams !== null || visit.heightMm !== null || visit.headMm !== null;
  return child && measured ? <GrowthCard child={child} mode="doctor" markOn={visit.on} /> : null;
}

function FinishVisit({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const finish = useFinishVisit(visit.id);
  if (visit.finished)
    return (
      <Card tone="mint">
        <p role="status" className="grid gap-3 font-bold">
          {t("visit.finished")}
          <a href="#/queue" className="w-fit font-extrabold text-primary underline">
            {t("visit.backToQueue")}
          </a>
        </p>
      </Card>
    );
  return (
    <div className="grid gap-2">
      <Button
        pending={finish.isPending}
        onClick={() => finish.mutate(undefined, { onSuccess: () => void (location.hash = "#/queue") })}
      >
        {t("visit.finish")}
      </Button>
      <p className="text-sm text-text-muted">{t("visit.finishHint")}</p>
      {finish.isError ? <p role="alert">{t("common.error")}</p> : null}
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
      <FeeNote fee={fee} />
      <Card>
        <MeasurementsForm visit={visit} />
      </Card>
      <VisitGrowth visit={visit} />
      <DiagnosisCard visit={visit} />
      <Comments visit={visit} />
      <DocumentsCard visitId={visit.id} childId={visit.childId} locked={!visit.editable} />
      <GiveVaccine visit={visit} />
      <VaccineHistory childId={visit.childId} />
      {fee.status === "UNMARKED" ? null : (
        <Card>
          <FollowUpForm visit={visit} fee={fee} />
        </Card>
      )}
      {visit.editable || visit.finished ? <FinishVisit visit={visit} /> : null}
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
