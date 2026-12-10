// The drawn vaccine path (ui.md 4-5, E-Vaccines mock-up): a winding road with one stop per visit day. Done
// stops are stickers on white, the next stop glows big with a butter card, later stops are dashed circles.
// All text sits on one side of the road.
import type { ChildSummary } from "@pedo/shared";
import { Sticker } from "../../design/art.tsx";
import { Pill } from "../../design/card.tsx";
import { formatDay, useLang, type T } from "../../i18n/i18n.ts";
import { monthsOld, type PathVisit, type Stop } from "./models.ts";

const XS = [34, 74, 40, 78];
const COL = 112;

function xOf(i: number): number {
  return XS[i % XS.length] ?? 40;
}

/** The road through one row: from the midpoint with the row above, through this stop, to the one below. */
function Road({ i, count, done }: { i: number; count: number; done: boolean }) {
  const x = xOf(i);
  const top = i === 0 ? x : (xOf(i - 1) + x) / 2;
  const bottom = i === count - 1 ? x : (x + xOf(i + 1)) / 2;
  const start = i === 0 ? `M${x} 50` : `M${top} 0 C${top} 25 ${x} 25 ${x} 50`;
  const end = i === count - 1 ? "" : ` C${x} 75 ${bottom} 75 ${bottom} 100`;
  const d = start + end;
  return (
    <svg
      viewBox={`0 0 ${COL} 100`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full rtl:-scale-x-100"
    >
      <path
        d={d}
        fill="none"
        className={done ? "stroke-mint" : "stroke-surface-sunken"}
        strokeWidth="16"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        className="stroke-surface"
        strokeWidth="2"
        strokeDasharray="6 6"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Badge({ visit, x }: { visit: PathVisit; x: number }) {
  const first = visit.stops[0] as Stop;
  const size = visit.state === "next" ? 84 : 60;
  const look =
    visit.state === "next"
      ? "bg-butter outline-4 outline-offset-[-10px] outline-dashed outline-on-attention/60"
      : visit.state === "done"
        ? "bg-surface shadow-md"
        : "border-[3px] border-dashed border-border bg-bg";
  return (
    <span
      className={`absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full ${look}`}
      style={{ width: size, height: size, insetInlineStart: x - size / 2 }}
    >
      {visit.state === "later" ? null : (
        <Sticker index={first.sticker} state={visit.state} size={visit.state === "next" ? 62 : 46} />
      )}
    </span>
  );
}

function headline(visit: PathVisit, birthDate: string, t: T, lang: "ar" | "en"): string {
  const first = visit.stops[0] as Stop;
  const status = first.dose.status;
  if (status === "SKIPPED") return t("vaccines.skipped");
  const age = t("path.age", { n: monthsOld(birthDate, visit.on) });
  if (visit.state === "done") return t("path.done", { age });
  if (status === "OVERDUE") return t("path.waiting", { date: formatDay(lang, visit.on) });
  if (visit.state === "next") return t("path.next", { date: formatDay(lang, visit.on) });
  return t("path.later", { age });
}

function Label({ visit, child }: { visit: PathVisit; child: ChildSummary }) {
  const { lang, t } = useLang();
  const next = visit.state === "next";
  const first = visit.stops[0] as Stop;
  const given = first.dose.status === "GIVEN";
  const paid = visit.stops.some((s) => s.programme === "PRIVATE");
  const overdue = first.dose.status === "OVERDUE";
  const box = overdue
    ? "rounded-card bg-attention p-3 text-on-attention"
    : next
      ? "rounded-card bg-butter p-3"
      : "py-2";
  return (
    <div className={`grid gap-0.5 ${box}`}>
      <p className={`text-sm font-black uppercase ${visit.state === "done" ? "text-primary" : ""}`}>
        {headline(visit, child.birthDate, t, lang)}
      </p>
      {visit.stops.map((s) => (
        <p key={`${s.productId}-${s.doseNumber}`} className="text-lg leading-tight font-black">
          {s.name} · {t("vaccines.dose", { n: s.doseNumber })}
        </p>
      ))}
      {visit.state === "later" ? null : (
        <p className="text-sm font-extrabold">{t(`sticker.${first.sticker % 8}` as "sticker.0")}</p>
      )}
      {given ? (
        <p className="text-sm text-text-muted">
          {visit.stops.every((s) => s.dose.status === "GIVEN" && s.dose.verified)
            ? t("vaccines.given", { date: formatDay(lang, visit.on) })
            : t("vaccines.reported")}
        </p>
      ) : null}
      {overdue ? <p className="text-sm font-bold">{t("path.book")}</p> : null}
      {next && first.note[lang] ? <p className="text-sm">{first.note[lang]}</p> : null}
      {paid ? (
        <p>
          <Pill tone="peach">{t("vaccines.optional")}</Pill>
        </p>
      ) : null}
    </div>
  );
}

export function VaccineRoad({ visits, child }: { visits: PathVisit[]; child: ChildSummary }) {
  return (
    <ol className="grid">
      {visits.map((v, i) => (
        <li key={`${v.on}-${i}`} className="grid min-h-28 grid-cols-[112px_1fr] items-center gap-2">
          <div className="relative h-full min-h-28">
            <Road i={i} count={visits.length} done={v.state === "done" && visits[i + 1]?.state === "done"} />
            <Badge visit={v} x={xOf(i)} />
          </div>
          <Label visit={v} child={child} />
        </li>
      ))}
    </ol>
  );
}
