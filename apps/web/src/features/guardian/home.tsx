// Home (ui.md 4, E-Home mock-up): child switcher, the butter hero with this month's topics, next up, one
// primary action (book a visit), and illustrated "for this month" cards.
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { useState, type ReactNode, type UIEvent } from "react";
import { Avatar } from "../../design/art.tsx";
import { ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { BabyScene, CardPicture, HeroWave, ShieldBadge } from "../../design/scenes.tsx";
import { useGrowth } from "../../hooks/use-growth.ts";
import { useDueSoon, useMyChildren, useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { useParentPhones } from "../../hooks/use-parent-phones.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { growthSummary } from "../growth/growth-summary.ts";
import { stageFor } from "./guide.ts";
import { ageText, monthsOld, nextUp, vaccinePath } from "./models.ts";
import { missingParents, ParentPhonesForm } from "./parent-phones.tsx";
import { Async, Page } from "./parts.tsx";
import { selectChild, useSelectedChild } from "./selected-child.ts";

function Switcher({ items, current }: { items: ChildSummary[]; current: ChildSummary }) {
  const { lang } = useLang();
  return (
    <div role="tablist" className="no-scrollbar flex gap-2 overflow-x-auto">
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          role="tab"
          aria-selected={c.id === current.id}
          onClick={() => selectChild(c.id)}
          className={`flex min-h-14 shrink-0 items-center gap-1 rounded-control border-2 bg-surface pe-4 text-lg ${
            c.id === current.id ? "border-text font-black" : "border-transparent font-bold"
          }`}
        >
          <Avatar kind={c.avatar} colour={c.colour} size={52} />
          {childName(lang, c)}
        </button>
      ))}
    </div>
  );
}

/** The butter hero (ui.md 4): this month's guide topics as swipeable slides over a storybook scene. */
function Hero({ child, today }: { child: ChildSummary; today: string }) {
  const { lang, t } = useLang();
  const [slide, setSlide] = useState(0);
  const age = ageText(child.birthDate, today);
  const stage = stageFor(monthsOld(child.birthDate, today));
  const name = childName(lang, child);
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    setSlide(Math.round(Math.abs(el.scrollLeft) / Math.max(el.clientWidth, 1)));
  };
  return (
    <section className="-mx-4">
      <div className="bg-butter px-5 pt-4">
        <div className="flex snap-x snap-mandatory no-scrollbar overflow-x-auto" onScroll={onScroll}>
          {stage.topics.map((topic, i) => (
            <a key={topic.title.en} href="#/guide" className="w-full shrink-0 snap-start">
              <p className="text-sm font-black tracking-wide text-on-attention uppercase">
                {t("home.heroLabel", { name, age: t(age.key, age.vars), n: i + 1, total: stage.topics.length })}
              </p>
              <h1 className="text-2xl leading-tight font-black">
                {t("home.heroTopic", { topic: topic.title[lang], stage: stage.label[lang] })}
              </h1>
            </a>
          ))}
        </div>
        <BabyScene className="h-32 w-full" />
        <div className="flex justify-center gap-1.5 pb-1" aria-hidden="true">
          {stage.topics.map((topic, i) => (
            <span
              key={topic.title.en}
              className={`h-1.5 rounded-full bg-text ${i === slide ? "w-[18px]" : "w-1.5 opacity-30"}`}
            />
          ))}
        </div>
      </div>
      <HeroWave />
    </section>
  );
}

type Next = { what: string; on: string; overdue: boolean; href: string };

/** The next thing to come in for: a due-soon item first, else the next planned vaccine however far away. */
function useNext(dueSoon: DueSoon, child: ChildSummary): Next | null {
  const { t } = useLang();
  const timeline = useVaccineTimeline(child.id);
  const item = nextUp(dueSoon, child.id);
  if (item) {
    const what = item.vaccine
      ? `${item.vaccine.name} · ${t("vaccines.dose", { n: item.vaccine.doseNumber })}`
      : t("home.followUp");
    return { what, on: item.on, overdue: item.overdue, href: item.vaccine ? "#/vaccines" : "#/visits" };
  }
  const stop = timeline.data ? vaccinePath(timeline.data).next : null;
  if (!stop || stop.dose.status === "SKIPPED") return null;
  const what = `${stop.name} · ${t("vaccines.dose", { n: stop.doseNumber })}`;
  return { what, on: stop.dose.on, overdue: stop.dose.status === "OVERDUE", href: "#/vaccines" };
}

function NextUp({ dueSoon, child }: { dueSoon: DueSoon; child: ChildSummary }) {
  const { lang, t } = useLang();
  const next = useNext(dueSoon, child);
  const when = next
    ? next.overdue
      ? t("home.overdue", { date: formatDay(lang, next.on) })
      : formatDay(lang, next.on)
    : "";
  return (
    <a
      href={next?.href ?? "#/vaccines"}
      className={`flex items-center gap-3 rounded-card p-4 shadow-sm ${next?.overdue ? "bg-attention text-on-attention" : "bg-surface"}`}
    >
      <ShieldBadge />
      <span className="grid">
        {next ? <span className="text-sm font-black uppercase">{t("home.nextUpOn", { when })}</span> : null}
        <span className="text-lg font-black">{next?.what ?? t("home.nothingDue")}</span>
      </span>
    </a>
  );
}

const SHAPES = ["rounded-[24px_24px_24px_8px]", "rounded-[24px_24px_8px_24px]"];

function MonthCards({ child, today }: { child: ChildSummary; today: string }) {
  const { lang, t } = useLang();
  const growth = useGrowth(child.id);
  const name = childName(lang, child);
  const stage = stageFor(monthsOld(child.birthDate, today));
  const summary = growth.data ? growthSummary(growth.data) : "none";
  const cards = [
    {
      href: "#/guide",
      tone: "bg-peach",
      art: "blocks",
      title: t("home.guideCard", { stage: stage.label[lang] }),
      sub: t("home.guideSub"),
    },
    {
      href: "#/growth",
      tone: "bg-mint",
      art: "flower",
      title: summary === "none" ? t("growth.parentCard", { name }) : t(`growth.${summary}Title`, { name }),
      sub: t("home.growthSub"),
    },
    { href: "#/profile", tone: "bg-sky", art: "bowl", title: t("profile.title", { name }), sub: t("profile.foods") },
    { href: "#/visits", tone: "bg-butter", art: "folder", title: t("nav.visits"), sub: t("home.visitsSub") },
  ] as const;
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-black">{t("home.forThisMonth", { name })}</h2>
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c, i) => (
          <a key={c.href} href={c.href} className={`grid content-start gap-1 p-3 ${c.tone} ${SHAPES[i % 2]}`}>
            <CardPicture art={c.art} />
            <span className="leading-tight font-black">{c.title}</span>
            <span className="text-sm font-bold">{c.sub}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

/** The parents' numbers are required (roles.md 9): until they are in, home asks for them instead. */
function ParentsFirst({ child, children }: { child: ChildSummary; children: ReactNode }) {
  const phones = useParentPhones(child.id);
  const missing = phones.data ? missingParents(phones.data) : [];
  return missing.length > 0 ? <ParentPhonesForm child={child} missing={missing} /> : <>{children}</>;
}

export function HomeScreen() {
  const { t } = useLang();
  const children = useMyChildren();
  const dueSoon = useDueSoon();
  const current = useSelectedChild(children.data?.children);
  return (
    <Page>
      <Async query={children}>
        {({ today, children: list }) =>
          current ? (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
              <Switcher items={list} current={current} />
              <ParentsFirst child={current}>
                <Hero child={current} today={today} />
                <Async query={dueSoon}>{(due) => <NextUp dueSoon={due} child={current} />}</Async>
                <ButtonLink href="#/book" wide>
                  {t("home.book")}
                </ButtonLink>
                <MonthCards child={current} today={today} />
              </ParentsFirst>
            </div>
          ) : (
            <Card tone="sky">{t("home.noChildren")}</Card>
          )
        }
      </Async>
    </Page>
  );
}
