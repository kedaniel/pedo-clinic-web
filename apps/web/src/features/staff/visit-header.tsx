// The visit screen's patient header (Karen, 2026-12-10): stays on screen while the doctor scrolls, never behind a
// tab. Avatar, name and age; the last weight with its day; vaccines given and the next or overdue one; the last
// visit; then the red allergy banner (ui.md 6).
import type { ChildVaccinePlan, VisitDetail } from "@pedo/shared";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { useChildVaccinePlan } from "../../hooks/use-vaccines.ts";
import { useChildVisits } from "../../hooks/use-visits.ts";
import { formatDay, useLang, type T } from "../../i18n/i18n.ts";
import { AllergyBanner, ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0">
      <span className="text-sm font-bold text-text-muted">{label}</span>
      <span className="text-base font-extrabold">{value}</span>
    </div>
  );
}

function weightOf(visit: VisitDetail, t: T, lang: "ar" | "en"): string {
  const kg = (g: number) => (g / 1000).toFixed(1);
  if (visit.weightGrams !== null) return t("header.weightToday", { kg: kg(visit.weightGrams) });
  if (visit.lastWeight)
    return t("header.weightOn", { kg: kg(visit.lastWeight.grams), day: formatDay(lang, visit.lastWeight.on) });
  return t("header.none");
}

function vaccinesOf(plan: ChildVaccinePlan | undefined, t: T, lang: "ar" | "en"): string {
  if (!plan) return "…";
  const doses = plan.products.filter((p) => p.planned).flatMap((p) => p.doses.map((d) => ({ name: p.name, d })));
  const given = doses.filter((x) => x.d.status === "GIVEN").length;
  const overdue = doses.filter((x) => x.d.status === "OVERDUE").length;
  if (overdue > 0) return t("header.vaxOverdue", { given, overdue });
  const next = doses
    .filter((x) => (x.d.status === "DUE" || x.d.status === "UPCOMING") && x.d.on)
    .sort((a, b) => (a.d.on ?? "").localeCompare(b.d.on ?? ""))[0];
  return next?.d.on
    ? t("header.vaxNext", { given, name: next.name, day: formatDay(lang, next.d.on) })
    : t("header.vaxGiven", { given });
}

export function VisitHeader({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const child = useChildProfile(visit.childId);
  const plan = useChildVaccinePlan(visit.childId);
  const visits = useChildVisits(visit.childId);
  const last = visits.data?.visits.find((v) => v.on < visit.on);
  const kind =
    visit.kind === "NEW" ? "staff.kindNew" : visit.kind === "FOLLOW_UP" ? "staff.kindFollowUp" : "staff.kindUnset";
  return (
    <header className="z-20 md:sticky md:top-0 -mx-4 grid gap-3 border-b-2 border-surface-sunken bg-bg px-4 py-3 md:-mx-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {child.data ? (
          <a href={staffHref({ name: "child", id: visit.childId })} className="w-fit">
            <ChildRow child={child.data} today={child.data.today} />
          </a>
        ) : null}
        <p className="text-base text-text-muted">
          {t("visit.title", { day: formatDay(lang, visit.on) })} ·{" "}
          {lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn} · <span className="font-bold">{t(kind)}</span>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-card bg-surface px-4 py-3 md:grid-cols-3">
        <Fact label={t("header.weight")} value={weightOf(visit, t, lang)} />
        <Fact label={t("header.vaccines")} value={vaccinesOf(plan.data, t, lang)} />
        <Fact label={t("header.lastVisit")} value={last ? formatDay(lang, last.on) : t("header.firstVisit")} />
      </div>
      {child.data ? <AllergyBanner allergies={child.data.allergies ?? []} /> : null}
    </header>
  );
}
