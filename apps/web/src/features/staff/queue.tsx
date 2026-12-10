// Today's queue across the three branches (plan B1), oldest arrival first, filterable by branch pill.
import { useState } from "react";
import type { Queue } from "@pedo/shared";
import { Card, Pill } from "../../design/card.tsx";
import { useQueue } from "../../hooks/use-staff.ts";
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

function VisitRow({ visit, today }: { visit: Visit; today: string }) {
  const { lang, t } = useLang();
  const time = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(visit.openedAt));
  const kind =
    visit.kind === "NEW" ? "staff.kindNew" : visit.kind === "FOLLOW_UP" ? "staff.kindFollowUp" : "staff.kindUnset";
  return (
    <li>
      <a
        href={staffHref({ name: "visit", id: visit.id })}
        className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-4 py-3 shadow-sm"
      >
        <ChildRow child={visit.child} today={today} />
        <span className="flex flex-wrap items-center gap-2">
          {visit.child.allergyCount > 0 ? (
            <span className="rounded-control bg-danger px-3 py-1 font-extrabold text-on-danger">
              ⚠ {t("staff.hasAllergies")}
            </span>
          ) : null}
          <Pill>{lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}</Pill>
          <Pill>{t(kind)}</Pill>
          <span className="text-sm text-text-muted">{t("staff.openedAt", { time })}</span>
        </span>
      </a>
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
