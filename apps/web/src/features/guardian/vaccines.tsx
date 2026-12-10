// The vaccine sticker path (ui.md 4-5, plan A4, E-Vaccines mock-up), drawn in vaccine-path.tsx. Private vaccines say
// "Optional · paid". A dose given elsewhere can be reported; it counts at once (vaccinations.md 8).
import type { ChildSummary, VaccineTimeline } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Avatar } from "../../design/art.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Callout, Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useMyChildren, useReportDose, useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { childName, useLang, type T } from "../../i18n/i18n.ts";
import { pathVisits, reportableDoses, reportDateOk, vaccinePath } from "./models.ts";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";
import { VaccineRoad } from "./vaccine-path.tsx";

function Path({ timeline, child }: { timeline: VaccineTimeline; child: ChildSummary }) {
  const { lang, t } = useLang();
  const { stops, next } = vaccinePath(timeline);
  const visits = pathVisits(stops, next);
  const stickers = visits.filter((v) => v.state === "done").length;
  const name = childName(lang, child);
  return (
    <>
      <div className="grid gap-1">
        <div className="flex items-center gap-2">
          <Avatar kind={child.avatar} colour={child.colour} size={48} />
          <h1 className="flex-1 text-2xl font-black">{t("path.title", { name })}</h1>
          <a href="#/stickers" className="flex min-h-11 items-center rounded-control bg-butter px-3 text-sm font-black">
            {t("path.stickers", { n: stickers })}
          </a>
        </div>
        <p className="text-text-muted">{t("path.intro", { name })}</p>
      </div>
      {stops.length ? <VaccineRoad visits={visits} child={child} /> : <Card tone="sky">{t("vaccines.empty")}</Card>}
      <ButtonLink href="#/report-dose" wide>
        {t("path.report")}
      </ButtonLink>
    </>
  );
}

function useCurrentChild(): { child: ChildSummary | null; query: ReturnType<typeof useMyChildren> } {
  const query = useMyChildren();
  return { child: useSelectedChild(query.data?.children), query };
}

function PathOf({ child }: { child: ChildSummary }) {
  const timeline = useVaccineTimeline(child.id);
  return <Async query={timeline}>{(data) => <Path timeline={data} child={child} />}</Async>;
}

export function VaccinesScreen() {
  const { child, query } = useCurrentChild();
  return (
    <Page>
      <Async query={query}>{() => (child ? <PathOf child={child} /> : null)}</Async>
    </Page>
  );
}

function DosePicker({
  options,
  choice,
  onChange,
  t,
}: {
  options: ReturnType<typeof reportableDoses>;
  choice: number;
  onChange: (i: number) => void;
  t: T;
}) {
  return (
    <label className="grid gap-1 font-bold">
      {t("vaccines.reportVaccine")}
      <select
        value={choice}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-h-12 rounded-control border-2 border-border bg-surface px-4 text-lg"
      >
        {options.map((o, i) => (
          <option key={o.productId} value={i}>
            {o.name} · {t("vaccines.dose", { n: o.doseNumber })}
          </option>
        ))}
      </select>
    </label>
  );
}

function ReportDone({ t }: { t: T }) {
  return (
    <div className="grid gap-4">
      <Card tone="mint">{t("vaccines.reportDone")}</Card>
      <ButtonLink href="#/vaccines" wide>
        {t("nav.vaccines")}
      </ButtonLink>
    </div>
  );
}

function ReportForm({ child, timeline }: { child: ChildSummary; timeline: VaccineTimeline }) {
  const { t } = useLang();
  const report = useReportDose(child.id);
  const options = reportableDoses(timeline);
  const [choice, setChoice] = useState(0);
  const [givenOn, setGivenOn] = useState(timeline.today);
  const picked = options[choice];
  const dateOk = reportDateOk(givenOn, child.birthDate, timeline.today);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked && dateOk) report.mutate({ productId: picked.productId, doseNumber: picked.doseNumber, givenOn });
  };
  if (report.isSuccess) return <ReportDone t={t} />;
  if (!options.length) return <Card tone="mint">{t("vaccines.reportNone")}</Card>;
  const failure = report.isError
    ? t(errorCodeOf(report.error) === "CONFLICT" ? "vaccines.reportExists" : "common.error")
    : null;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <p>{t("vaccines.reportIntro")}</p>
      <DosePicker options={options} choice={choice} onChange={setChoice} t={t} />
      <Field
        label={t("vaccines.reportDate")}
        type="date"
        value={givenOn}
        min={child.birthDate}
        max={timeline.today}
        onChange={(e) => setGivenOn(e.target.value)}
        required
      />
      {failure ? <Callout>{failure}</Callout> : null}
      <Button
        type="submit"
        wide
        disabled={!picked || !dateOk}
        pending={report.isPending}
        pendingLabel={t("common.loading")}
      >
        {t("vaccines.reportSave")}
      </Button>
    </form>
  );
}

function ReportOf({ child }: { child: ChildSummary }) {
  const timeline = useVaccineTimeline(child.id);
  return <Async query={timeline}>{(data) => <ReportForm child={child} timeline={data} />}</Async>;
}

export function ReportDoseScreen() {
  const { t } = useLang();
  const { child, query } = useCurrentChild();
  return (
    <Page title={t("vaccines.reportTitle")} back="#/vaccines">
      <Async query={query}>{() => (child ? <ReportOf child={child} /> : null)}</Async>
    </Page>
  );
}
