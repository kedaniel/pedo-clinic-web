// The month guide (plan A6, ui.md 4, E-Guide mock-up): age chips, picture-book cards for each topic, and this
// month's list of things to do, then the booklet's pages for that age (content.md 4). Opens on the child's stage. Topic text waits for the clinic (guide.ts).
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { useEffect, useRef, useState, type UIEvent } from "react";
import { Pill } from "../../design/card.tsx";
import { CardPicture } from "../../design/scenes.tsx";
import { useChildProfile, useDueSoon, useMyChildren } from "../../hooks/use-guardian.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { BookletList } from "./booklet/booklet-screen.tsx";
import { STAGES, stageFor } from "./guide.ts";
import { monthsOld, nextUp } from "./models.ts";
import { Async } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

const TONE_BG = { butter: "bg-butter", sky: "bg-sky", mint: "bg-mint", peach: "bg-peach" } as Record<string, string>;

function Chips({ stageId, onPick }: { stageId: string; onPick: (id: string) => void }) {
  const { lang, t } = useLang();
  const chosen = useRef<HTMLButtonElement>(null);
  // Opens on the child's stage: bring its chip into view once.
  useEffect(() => {
    chosen.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  return (
    <div
      role="tablist"
      aria-label={t("guide.stage")}
      className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
    >
      {STAGES.map((s) => (
        <button
          key={s.id}
          type="button"
          role="tab"
          aria-selected={s.id === stageId}
          ref={s.id === stageId ? chosen : undefined}
          onClick={() => onPick(s.id)}
          className={`min-h-12 shrink-0 rounded-control border-2 px-4 font-extrabold ${
            s.id === stageId ? "border-text bg-butter" : "border-transparent bg-surface-sunken"
          }`}
        >
          {s.id === stageId ? "✓ " : ""}
          {s.label[lang]}
        </button>
      ))}
    </div>
  );
}

function Cards({ stage }: { stage: (typeof STAGES)[number] }) {
  const { lang, t } = useLang();
  const [slide, setSlide] = useState(0);
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const card = el.firstElementChild?.clientWidth ?? el.clientWidth;
    setSlide(Math.round(Math.abs(el.scrollLeft) / Math.max(card + 12, 1)));
  };
  return (
    <div className="grid gap-2">
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4" onScroll={onScroll}>
        {stage.topics.map((topic, i) => (
          <article
            key={topic.title.en}
            className={`grid min-h-72 w-[82%] shrink-0 snap-center content-center justify-items-center gap-2 rounded-[28px] p-5 text-center ${TONE_BG[topic.tone]}`}
          >
            <CardPicture art={topic.art} size={110} />
            <p className="text-sm font-black uppercase">
              {t("guide.topicOf", { n: i + 1, total: stage.topics.length })}
            </p>
            <h2 className="text-2xl leading-tight font-black">{topic.title[lang]}</h2>
            <p>{topic.body[lang]}</p>
          </article>
        ))}
      </div>
      <div className="flex justify-center gap-1.5" aria-hidden="true">
        {stage.topics.map((topic, i) => (
          <span
            key={topic.title.en}
            className={`h-1.5 rounded-full bg-text ${i === slide ? "w-[18px]" : "w-1.5 opacity-30"}`}
          />
        ))}
      </div>
    </div>
  );
}

function MonthList({ child, dueSoon }: { child: ChildSummary; dueSoon: DueSoon | undefined }) {
  const { lang, t } = useLang();
  const profile = useChildProfile(child.id);
  const item = dueSoon ? nextUp(dueSoon, child.id) : null;
  const tried = profile.data?.foodsTried?.length ?? 0;
  const rows = [
    item?.vaccine
      ? {
          href: "#/vaccines",
          dot: "bg-sky",
          text: `${item.vaccine.name} · ${formatDay(lang, item.on)}`,
          tag: t("nav.vaccines"),
          tone: "sky" as const,
        }
      : null,
    {
      href: "#/profile",
      dot: "bg-mint",
      text: t("guide.foods"),
      tag: t("guide.tried", { n: tried }),
      tone: "mint" as const,
    },
    {
      href: "#/growth",
      dot: "bg-peach",
      text: t("guide.growth", { name: childName(lang, child) }),
      tag: t("nav.growth"),
      tone: "peach" as const,
    },
  ].filter((r) => r !== null);
  return (
    <section className="grid gap-2">
      <h2 className="text-xl font-black">{t("guide.list")}</h2>
      <ul className="divide-y divide-surface-sunken rounded-card bg-surface px-4 shadow-sm">
        {rows.map((r) => (
          <li key={r.href}>
            <a href={r.href} className="flex min-h-14 items-center gap-3 py-2">
              <span className={`size-7 shrink-0 rounded-full ${r.dot}`} aria-hidden="true" />
              <span className="flex-1 font-bold">{r.text}</span>
              <Pill tone={r.tone}>{r.tag}</Pill>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Guide({ child, today }: { child: ChildSummary | null; today: string }) {
  const { lang, t } = useLang();
  const dueSoon = useDueSoon();
  const start = stageFor(child ? monthsOld(child.birthDate, today) : 0);
  const [stageId, setStageId] = useState(start.id);
  const stage = STAGES.find((s) => s.id === stageId) ?? start;
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <a
          href="#/home"
          aria-label={t("common.back")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xl font-black"
        >
          <span aria-hidden="true" className="rtl:rotate-180">
            ‹
          </span>
        </a>
        <h1 className="text-xl font-black">
          {child ? t("guide.childTitle", { name: childName(lang, child), stage: stage.label[lang] }) : t("guide.title")}
        </h1>
      </div>
      <Chips stageId={stage.id} onPick={setStageId} />
      <Cards key={stage.id} stage={stage} />
      <BookletList
        from={stage.fromMonths}
        to={STAGES[STAGES.indexOf(stage) + 1]?.fromMonths ?? 216}
        label={stage.label[lang]}
      />
      {child ? <MonthList child={child} dueSoon={dueSoon.data} /> : null}
    </div>
  );
}

export function GuideScreen() {
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return <Async query={children}>{(data) => <Guide child={current} today={data.today} />}</Async>;
}
