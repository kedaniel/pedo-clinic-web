// A child's visits for the doctor, newest first (plan B2, DR-81): date, branch, new or follow-up, the diagnosis and the
// medicines with their doses, read without opening the visit. Each opens the visit screen.
import { doseLineText, type ChildVisits } from "@pedo/shared";
import { Card, Pill } from "../../design/card.tsx";
import { useChildVisits } from "../../hooks/use-visits.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { staffHref } from "./routes.ts";

type Visit = ChildVisits["visits"][number];

function Medicines({ visit }: { visit: Visit }) {
  const { lang, t } = useLang();
  if (visit.medicines.length === 0) return <p className="text-sm text-text-muted">{t("history.noMedicines")}</p>;
  return (
    <ul aria-label={t("history.medicines")} className="grid gap-1">
      {visit.medicines.map((m) => (
        <li key={m.id}>
          <bdi dir="ltr" className="font-bold">
            {m.tradeName} {m.strength}
          </bdi>
          : <bdi>{m.dose ? doseLineText(lang, m.dose) : m.instructions}</bdi>
        </li>
      ))}
    </ul>
  );
}

function VisitEntry({ visit }: { visit: Visit }) {
  const { lang, t } = useLang();
  const kind =
    visit.kind === "NEW" ? "staff.kindNew" : visit.kind === "FOLLOW_UP" ? "staff.kindFollowUp" : "staff.kindUnset";
  return (
    <li>
      <a
        href={staffHref({ name: "visit", id: visit.id })}
        className="grid gap-2 rounded-card bg-surface-sunken px-4 py-3"
      >
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold">{formatDay(lang, visit.on)}</span>
          <Pill tone="surface">{lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}</Pill>
          <Pill tone="surface">{t(kind)}</Pill>
          <span className="text-sm text-text-muted">{t("visit.comments", { n: visit.comments })}</span>
        </span>
        {visit.diagnosis ? (
          <p>
            <span className="text-text-muted">{t("dx.title")}: </span>
            <bdi className="font-extrabold">{visit.diagnosis}</bdi>
            {visit.diagnosisCorrected ? <span className="text-text-muted"> ({t("dx.corrected")})</span> : null}
          </p>
        ) : (
          <p className="text-sm text-text-muted">{t("dx.none")}</p>
        )}
        <Medicines visit={visit} />
      </a>
    </li>
  );
}

export function VisitHistory({ childId }: { childId: number }) {
  const { t } = useLang();
  const query = useChildVisits(childId);
  return (
    <Card title={t("visit.history")}>
      <Async query={query}>
        {({ visits }) =>
          visits.length === 0 ? (
            <p className="text-text-muted">{t("visit.noHistory")}</p>
          ) : (
            <ol className="grid gap-2">
              {visits.map((v) => (
                <VisitEntry key={v.id} visit={v} />
              ))}
            </ol>
          )
        }
      </Async>
    </Card>
  );
}
