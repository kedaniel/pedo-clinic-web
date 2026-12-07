// The vaccine sticker path (ui.md 4-5, plan A4): given doses are stickers, the next stop glows with its date,
// later stops are dashed outlines. All text sits on one side of the path. Private vaccines say
// "Optional · paid". A dose given elsewhere can be reported; it counts at once (vaccinations.md 8).
import type { ChildSummary, VaccineTimeline } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Sticker } from "../../design/art.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Callout, Card, Pill } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useMyChildren, useReportDose, useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { childName, formatDay, useLang, type T } from "../../i18n/i18n.ts";
import { reportableDoses, reportDateOk, vaccinePath, type Stop } from "./models.ts";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

function statusLine(stop: Stop, t: T, day: (d: string) => string): string {
  const d = stop.dose;
  if (d.status === "GIVEN") return d.verified ? t("vaccines.given", { date: day(d.on) }) : t("vaccines.reported");
  if (d.status === "SKIPPED") return t("vaccines.skipped");
  if (d.status === "OVERDUE") return t("vaccines.overdue", { date: day(d.on) });
  if (d.status === "DUE") return t("vaccines.due", { date: day(d.on) });
  return t("vaccines.upcoming", { date: day(d.on) });
}

function StopRow({ stop, isNext }: { stop: Stop; isNext: boolean }) {
  const { lang, t } = useLang();
  const state = stop.dose.status === "GIVEN" ? "done" : isNext ? "next" : "later";
  return (
    <li className="relative flex items-start gap-4 pb-6">
      <span className={`z-[1] rounded-full bg-bg p-1 ${isNext ? "ring-4 ring-butter" : ""}`}>
        <Sticker index={stop.sticker} state={state} size={isNext ? 60 : 48} />
      </span>
      <div className={`grid flex-1 gap-1 ${isNext ? "rounded-card bg-butter p-4" : "pt-2"}`}>
        <p className="text-lg font-black">
          {stop.name} · {t("vaccines.dose", { n: stop.doseNumber })}
        </p>
        <p className="font-bold">{statusLine(stop, t, (d) => formatDay(lang, d))}</p>
        {isNext && stop.note[lang] ? <p>{stop.note[lang]}</p> : null}
        <p>
          <Pill tone={stop.programme === "PRIVATE" ? "peach" : "mint"}>
            {t(stop.programme === "PRIVATE" ? "vaccines.optional" : "vaccines.programme")}
          </Pill>
        </p>
      </div>
    </li>
  );
}

function Path({ timeline, child }: { timeline: VaccineTimeline; child: ChildSummary }) {
  const { lang, t } = useLang();
  const { stops, stickers, next } = vaccinePath(timeline);
  if (!stops.length) return <Card tone="sky">{t("vaccines.empty")}</Card>;
  return (
    <>
      <Card tone="mint">
        <p className="text-xl font-black">{t("vaccines.title", { name: childName(lang, child) })}</p>
        <p className="font-bold">{t("vaccines.stickers", { n: stickers })}</p>
      </Card>
      <ol className="relative before:absolute before:inset-y-6 before:start-[1.85rem] before:border-s-4 before:border-dashed before:border-surface-sunken">
        {stops.map((s) => (
          <StopRow key={`${s.productId}-${s.doseNumber}`} stop={s} isNext={s === next} />
        ))}
      </ol>
      <ButtonLink href="#/report-dose" variant="secondary" wide>
        {t("vaccines.report")}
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
