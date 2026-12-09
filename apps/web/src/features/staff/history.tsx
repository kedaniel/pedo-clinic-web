// A child's visits for the doctor, newest first, each opening the visit screen (plan B2).
import { Card, Pill } from "../../design/card.tsx";
import { useChildVisits } from "../../hooks/use-visits.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { staffHref } from "./routes.ts";

export function VisitHistory({ childId }: { childId: number }) {
  const { lang, t } = useLang();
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
                <li key={v.id}>
                  <a
                    href={staffHref({ name: "visit", id: v.id })}
                    className="flex min-h-12 flex-wrap items-center gap-2 rounded-card bg-surface-sunken px-4 py-2"
                  >
                    <span className="font-extrabold">{formatDay(lang, v.on)}</span>
                    <Pill tone="surface">{lang === "ar" ? v.branch.nameAr : v.branch.nameEn}</Pill>
                    <Pill tone="surface">
                      {t(
                        v.kind === "NEW"
                          ? "staff.kindNew"
                          : v.kind === "FOLLOW_UP"
                            ? "staff.kindFollowUp"
                            : "staff.kindUnset",
                      )}
                    </Pill>
                    <span className="text-sm text-text-muted">{t("visit.comments", { n: v.comments })}</span>
                  </a>
                </li>
              ))}
            </ol>
          )
        }
      </Async>
    </Card>
  );
}
