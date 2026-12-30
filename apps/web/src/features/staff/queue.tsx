// Today's queue across the three branches (plan B1), oldest arrival first, filterable by branch pill. Each row
// shows the reason, urgent and allergy flags, and waiting or in room with Call in (visits.md 10).
import { useState } from "react";
import type { Queue } from "@pedo/shared";
import { Card, Pill } from "../../design/card.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { useCallIn, useQueue } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { BranchChips } from "./branch-chips.tsx";
import { branchBg } from "./branch-colour.ts";
import { ChildRow } from "./parts.tsx";
import { matchesFilter, queueCounts } from "./queue-models.ts";
import { useSelectedBranch } from "./selected-branch.ts";
import { WelcomeBand, type QueueFilter } from "./welcome-band.tsx";
import { staffHref } from "./routes.ts";

type Visit = Queue["visits"][number];

function Status({ visit }: { visit: Visit }) {
  const { t } = useLang();
  const callIn = useCallIn();
  if (visit.finished)
    return (
      <span className="w-fit">
        <Pill tone="sunken">{t("queue.finished")}</Pill>
      </span>
    );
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
          <span className={`rounded-control px-3 py-1 text-sm font-bold text-text ${branchBg(visit.branch.code)}`}>
            {lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}
          </span>
          {visit.kind ? <Pill>{t(kind)}</Pill> : null}
          <span>{t("staff.openedAt", { time })}</span>
        </span>
      </a>
      <Status visit={visit} />
    </li>
  );
}

function QueueBody({ queue }: { queue: Queue }) {
  const { lang, t } = useLang();
  const chosen = useSelectedBranch();
  const [filter, setFilter] = useState<QueueFilter | null>(null);
  const branches = queue.branches;
  const branch = branches.find((b) => b.id === chosen?.id) ?? null;
  const inBranch = queue.visits.filter((v) => branch === null || v.branch.id === branch.id);
  const shown = inBranch.filter((v) => matchesFilter(v, filter));
  const branchLabel = branch ? (lang === "ar" ? branch.nameAr : branch.nameEn) : t("staff.allBranches");
  return (
    <>
      <WelcomeBand
        today={queue.today}
        branch={branchLabel}
        counts={queueCounts(inBranch)}
        filter={filter}
        onFilter={setFilter}
      />
      <h1 className="text-2xl font-black">{t("staff.queue")}</h1>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={staffHref({ name: "children" })} variant="secondary">
          {t("desk.checkIn")}
        </ButtonLink>
        <ButtonLink href={staffHref({ name: "register" })} variant="secondary">
          {t("reg.title")}
        </ButtonLink>
      </div>
      <BranchChips branches={branches} value={branch?.id ?? null} />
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
}

export function QueueScreen() {
  const query = useQueue();
  return (
    <Page>
      <Async query={query}>{(queue) => <QueueBody queue={queue} />}</Async>
    </Page>
  );
}
