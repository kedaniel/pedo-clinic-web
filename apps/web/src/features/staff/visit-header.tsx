// The visit screen's patient header (Karen, 2026-12-10, 2026-12-11): stays on screen while the doctor scrolls, never
// behind a tab. Avatar, name and age; new visit or follow-up as two buttons; allergy and condition chips; the weight
// (amber with "Weigh today" when over 30 days old); vaccines and the last visit. On a phone it is one compact line.
import type { ChildVaccinePlan, VisitDetail } from "@pedo/shared";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { useChildVaccinePlan } from "../../hooks/use-vaccines.ts";
import { useChildVisits } from "../../hooks/use-visits.ts";
import { formatDay, isolate, useLang, type T } from "../../i18n/i18n.ts";
import { isWeightStale } from "./models.ts";
import { ChildRow, SafetyChips } from "./parts.tsx";
import { VisitKind } from "./visit-kind.tsx";
import { staffHref } from "./routes.ts";

function Fact({ label, value, amber = false }: { label: string; value: string; amber?: boolean }) {
  return (
    <div className={`grid min-w-0 ${amber ? "rounded-control bg-attention px-3 text-on-attention" : ""}`}>
      <span className={`text-sm font-bold ${amber ? "" : "text-text-muted"}`}>{label}</span>
      <span className="text-base font-extrabold">{value}</span>
    </div>
  );
}

function WeighToday() {
  const { t } = useLang();
  return (
    <a
      href="#measurements"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById("measurements")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }}
      className="flex min-h-9 w-fit items-center rounded-control bg-attention px-3 text-sm font-extrabold text-on-attention"
    >
      {t("header.weighToday")}
    </a>
  );
}

function weightOf(visit: VisitDetail, t: T, lang: "ar" | "en"): string {
  const kg = (g: number) => (g / 1000).toFixed(1);
  if (visit.weightGrams !== null) return t("header.weightToday", { kg: kg(visit.weightGrams) });
  if (visit.lastWeight)
    return t("header.weightOn", { kg: kg(visit.lastWeight.grams), day: formatDay(lang, visit.lastWeight.on) });
  return t("header.none");
}

/** The vaccine summary; `short` is the phone's "Next: MMR · 12 Feb" (Karen, 2026-12-12). */
function vaccinesOf(plan: ChildVaccinePlan | undefined, t: T, lang: "ar" | "en", short = false): string {
  if (!plan) return "…";
  const doses = plan.products.filter((p) => p.planned).flatMap((p) => p.doses.map((d) => ({ name: p.name, d })));
  const given = doses.filter((x) => x.d.status === "GIVEN").length;
  const overdue = doses.filter((x) => x.d.status === "OVERDUE").length;
  if (overdue > 0) return t("header.vaxOverdue", { given, overdue });
  const next = doses
    .filter((x) => (x.d.status === "DUE" || x.d.status === "UPCOMING") && x.d.on)
    .sort((a, b) => (a.d.on ?? "").localeCompare(b.d.on ?? ""))[0];
  if (short && next?.d.on)
    return t("header.vaxNextShort", { name: isolate(next.name), day: formatDay(lang, next.d.on, false) });
  return next?.d.on
    ? t("header.vaxNext", { given, name: isolate(next.name), day: formatDay(lang, next.d.on) })
    : t("header.vaxGiven", { given });
}

export function VisitHeader({ visit }: { visit: VisitDetail }) {
  return (
    <>
      <PatientBar visit={visit} />
      <div className="flex flex-wrap items-center gap-2">
        <VisitKind visit={visit} />
        {isWeightStale(visit.weightGrams, visit.lastWeight, visit.on) && visit.editable ? <WeighToday /> : null}
      </div>
    </>
  );
}

/** The part that stays on screen while scrolling: compact on a phone (name, weight, chips, one summary line). */
function PatientBar({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const child = useChildProfile(visit.childId);
  const plan = useChildVaccinePlan(visit.childId);
  const visits = useChildVisits(visit.childId);
  const last = visits.data?.visits.find((v) => v.on < visit.on);
  const stale = isWeightStale(visit.weightGrams, visit.lastWeight, visit.on);
  const weight = weightOf(visit, t, lang);
  const facts = [
    { label: t("header.vaccines"), value: vaccinesOf(plan.data, t, lang) },
    { label: t("header.lastVisit"), value: last ? formatDay(lang, last.on) : t("header.firstVisit") },
  ];
  return (
    <header className="sticky top-0 z-20 -mx-4 grid gap-2 border-b-2 border-surface-sunken bg-bg px-4 py-2 md:-mx-6 md:gap-3 md:px-6 md:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {child.data ? (
          <a href={staffHref({ name: "child", id: visit.childId })} className="w-fit">
            <ChildRow child={child.data} today={child.data.today} />
          </a>
        ) : null}
        <span
          className={`text-sm font-extrabold md:hidden ${stale ? "rounded-control bg-attention px-2 text-on-attention" : ""}`}
        >
          {weight}
          {stale ? ` · ${t("header.weighToday")}` : ""}
        </span>
        <p className="text-base text-text-muted max-md:hidden">
          {t("visit.title", { day: formatDay(lang, visit.on) })} ·{" "}
          {lang === "ar" ? visit.branch.nameAr : visit.branch.nameEn}
        </p>
      </div>
      {child.data ? <SafetyChips child={child.data} /> : null}
      <p className="text-sm text-text-muted md:hidden">
        {vaccinesOf(plan.data, t, lang, true)} · {facts[1]?.label}: {facts[1]?.value}
      </p>
      <div className="grid grid-cols-3 gap-3 rounded-card bg-surface px-4 py-3 max-md:hidden">
        <Fact
          label={t("header.weight")}
          value={stale ? `${weight} · ${t("header.weighToday")}` : weight}
          amber={stale}
        />
        {facts.map((f) => (
          <Fact key={f.label} label={f.label} value={f.value} />
        ))}
      </div>
    </header>
  );
}
