// Today's queue across the three branches (plan B1), oldest arrival first, filterable by branch pill. Each row
// shows the reason, urgent and allergy flags, and waiting or in room with Call in (visits.md 10).
import { useState } from "react";
import type { Queue } from "@pedo/shared";
import { Card, Pill } from "../../design/card.tsx";
import { Button } from "../../design/button.tsx";
import { useCallIn, useQueue } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

type Visit = Queue["visits"][number];

function Branches({
  visits,
  value,
  onChange,
}: {
  visits: Visit[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const { lang, t } = useLang();
  const branches = [...new Map(visits.map((v) => [v.branch.id, v.branch])).values()];
  const pill = (id: number | null, label: string) => (
    <button
      key={id ?? "all"}
      type="button"
      aria-pressed={value === id}
      onClick={() => onChange(id)}
      className={`min-h-11 rounded-control px-4 font-extrabold ${value === id ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {pill(null, t("staff.allBranches"))}
      {branches.map((b) => pill(b.id, lang === "ar" ? b.nameAr : b.nameEn))}
    </div>
  );
}

function Status({ visit }: { visit: Visit }) {
  const { t } = useLang();
  const callIn = useCallIn();
  if (visit.calledInAt)
    return (
      <span className="w-fit">
        <Pill tone="mint">{t("desk.inRoom")}</Pill>
      </span>
    );
  return (
    <span className="flex items-center gap-2">
      <Pill tone="sky">{t("desk.waiting")}</Pill>
      <Button variant="secondary" pending={callIn.isPending} onClick={() => callIn.mutate(visit.id)}>
        {t("queue.callIn")}
      </Button>
    </span>
  );
}

/** One child in the queue: who, why, urgent and allergy flags up front, then status and the Call in button. */
function VisitRow({ visit, today }: { visit: Visit; today: string }) {
  const { lang, t } = useLang();
  const time = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(visit.openedAt));
  const kind =
    visit.kind === "NEW" ? "staff.kindNew" : visit.kind === "FOLLOW_UP" ? "staff.kindFollowUp" : "staff.kindUnset";
  const reason = visit.reason ? (visit.reasonNote ?? t(`reason.${visit.reason}`)) : null;
  return (
    <li
      className={`grid gap-3 rounded-card bg-surface px-4 py-3 shadow-sm ${visit.visitType.urgent ? "border-s-8 border-butter" : ""}`}
    >
      <a href={staffHref({ name: "visit", id: visit.id })} className="grid gap-2">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <ChildRow child={visit.child} today={today} />
          <span className="flex flex-wrap items-center gap-2">
            {visit.visitType.urgent ? (
              <span className="rounded-control bg-butter px-3 py-1 font-extrabold text-text">{t("queue.urgent")}</span>
            ) : null}
            {visit.child.allergyCount > 0 ? (
              <span className="rounded-control bg-danger px-3 py-1 font-extrabold text-on-danger">
                ⚠ {t("staff.hasAllergies")}
              </span>
            ) : null}
          </span>
        </span>
        {reason ? (
          <span dir="auto" className="text-lg font-extrabold">
            {reason}
          </span>
        ) : null}
        <span className="flex flex-wrap items-center gap-2 text-base text-text-muted">
          <Pill>{lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}</Pill>
          {visit.kind ? <Pill>{t(kind)}</Pill> : null}
          <span>{t("staff.openedAt", { time })}</span>
        </span>
      </a>
      <Status visit={visit} />
    </li>
  );
}

export function QueueScreen() {
  const { t } = useLang();
  const query = useQueue();
  const [branch, setBranch] = useState<number | null>(null);
  return (
    <Page title={t("staff.queue")}>
      <Async query={query}>
        {(queue) => {
          const shown = queue.visits.filter((v) => branch === null || v.branch.id === branch);
          return (
            <>
              <Branches visits={queue.visits} value={branch} onChange={setBranch} />
              {shown.length === 0 ? (
                <Card>{t("staff.queueEmpty")}</Card>
              ) : (
                <ol className="grid gap-2">
                  {shown.map((v) => (
                    <VisitRow key={v.id} visit={v} today={queue.today} />
                  ))}
                </ol>
              )}
            </>
          );
        }}
      </Async>
    </Page>
  );
}
