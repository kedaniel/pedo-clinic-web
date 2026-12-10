// The sticker book (ui.md 4, E-Stickers mock-up): one sticker per vaccine visit, the next one dashed with its
// date, later ones "coming soon". "Show full screen" lets the child look at the stickers on the whole screen.
import type { ChildSummary, VaccineTimeline } from "@pedo/shared";
import { useRef } from "react";
import { Avatar, Sticker } from "../../design/art.tsx";
import { Button } from "../../design/button.tsx";
import { useMyChildren, useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { childName, formatDay, useLang, type T } from "../../i18n/i18n.ts";
import { monthsOld, pathVisits, vaccinePath, type PathVisit, type Stop } from "./models.ts";
import { Async } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

const TILES = ["bg-butter", "bg-sky", "bg-peach", "bg-mint"];

function ageLabel(months: number, t: T): string {
  return months === 0 ? t("stickers.atBirth") : t("path.age", { n: months });
}

function Soon() {
  const { t } = useLang();
  return (
    <li className="grid justify-items-center gap-1 rounded-card bg-surface-sunken p-3 text-center">
      <span className="size-20 rounded-full border-[3px] border-dashed border-border" aria-hidden="true" />
      <span className="text-sm font-bold text-text-muted">{t("stickers.soon")}</span>
    </li>
  );
}

function Tile({ visit, i, birthDate }: { visit: PathVisit; i: number; birthDate: string }) {
  const { lang, t } = useLang();
  const first = visit.stops[0] as Stop;
  if (visit.state === "later") return <Soon />;
  const next = visit.state === "next";
  return (
    <li
      className={`grid justify-items-center gap-1 rounded-card p-3 text-center ${next ? "border-2 border-dashed border-on-attention/60 bg-attention" : TILES[i % TILES.length]}`}
    >
      <span className={`flex size-20 items-center justify-center rounded-full bg-surface ${next ? "opacity-60" : ""}`}>
        <Sticker index={first.sticker} state={next ? "next" : "done"} size={60} />
      </span>
      <span className="text-sm font-black">{t(`sticker.${first.sticker % 8}` as "sticker.0")}</span>
      <span className="text-sm">
        {next ? t("path.next", { date: formatDay(lang, visit.on) }) : ageLabel(monthsOld(birthDate, visit.on), t)}
      </span>
    </li>
  );
}

function Book({ child, timeline }: { child: ChildSummary; timeline: VaccineTimeline }) {
  const { lang, t } = useLang();
  const grid = useRef<HTMLDivElement>(null);
  const { stops, next } = vaccinePath(timeline);
  const visits = pathVisits(stops, next).filter((v) => v.stops[0]?.dose.status !== "SKIPPED");
  const done = visits.filter((v) => v.state === "done").length;
  const nextVisit = visits.find((v) => v.state === "next");
  const name = childName(lang, child);
  const line = nextVisit
    ? t("stickers.braveNext", { name, date: formatDay(lang, nextVisit.on) })
    : done > 0
      ? t("stickers.brave", { name })
      : t("stickers.first", { name });
  return (
    <div className="grid gap-4">
      <section className="flex items-center gap-3 rounded-[28px] bg-butter p-4">
        <Avatar kind={child.avatar} colour={child.colour} size={84} />
        <div>
          <p className="text-2xl leading-none font-black">{t("path.stickers", { n: done })}</p>
          <p className="font-bold text-on-attention">{line}</p>
        </div>
      </section>
      <div ref={grid} className="[&:fullscreen]:overflow-auto [&:fullscreen]:bg-bg [&:fullscreen]:p-6">
        <ul className="grid grid-cols-3 gap-2.5">
          {visits.map((v, i) => (
            <Tile key={`${v.on}-${i}`} visit={v} i={i} birthDate={child.birthDate} />
          ))}
          {Array.from({ length: (3 - (visits.length % 3)) % 3 }, (_, i) => (
            <Soon key={`soon-${i}`} />
          ))}
        </ul>
      </div>
      <Button wide onClick={() => void grid.current?.requestFullscreen?.()}>
        {t("stickers.fullScreen", { name })}
      </Button>
    </div>
  );
}

function BookOf({ child }: { child: ChildSummary }) {
  const timeline = useVaccineTimeline(child.id);
  return <Async query={timeline}>{(data) => <Book child={child} timeline={data} />}</Async>;
}

export function StickersScreen() {
  const { lang, t } = useLang();
  const children = useMyChildren();
  const child = useSelectedChild(children.data?.children);
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <a
          href="#/vaccines"
          aria-label={t("common.back")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xl font-black"
        >
          <span aria-hidden="true" className="rtl:rotate-180">
            ‹
          </span>
        </a>
        <h1 className="text-xl font-black">
          {child ? t("stickers.title", { name: childName(lang, child) }) : t("nav.vaccines")}
        </h1>
      </div>
      <Async query={children}>{() => (child ? <BookOf child={child} /> : null)}</Async>
    </div>
  );
}
