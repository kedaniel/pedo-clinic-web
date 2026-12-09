// Home (ui.md 4): child switcher, the butter hero with the child's avatar and age, next up, one primary
// action (book a visit), and "for this month" cards.
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { Avatar, HeroScene } from "../../design/art.tsx";
import { ButtonLink } from "../../design/button.tsx";
import { Card, Callout } from "../../design/card.tsx";
import type { ReactNode } from "react";
import { useDueSoon, useMyChildren } from "../../hooks/use-guardian.ts";
import { useParentPhones } from "../../hooks/use-parent-phones.ts";
import { childName, formatDay, useLang, type T } from "../../i18n/i18n.ts";
import { stageFor } from "./guide.ts";
import { ageText, monthsOld, nextUp } from "./models.ts";
import { missingParents, ParentPhonesForm } from "./parent-phones.tsx";
import { Async, Page } from "./parts.tsx";
import { selectChild, useSelectedChild } from "./selected-child.ts";

function Switcher({ items, current }: { items: ChildSummary[]; current: ChildSummary }) {
  const { lang } = useLang();
  if (items.length < 2) return null;
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto">
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          role="tab"
          aria-selected={c.id === current.id}
          onClick={() => selectChild(c.id)}
          className={`flex min-h-12 items-center gap-2 rounded-control pe-4 font-extrabold ${
            c.id === current.id ? "bg-surface shadow-sm ring-2 ring-primary" : "bg-surface-sunken"
          }`}
        >
          <Avatar kind={c.avatar} colour={c.colour} size={44} />
          {childName(lang, c)}
        </button>
      ))}
    </div>
  );
}

function Hero({ child, today }: { child: ChildSummary; today: string }) {
  const { lang, t } = useLang();
  const age = ageText(child.birthDate, today);
  return (
    <div className="relative overflow-hidden rounded-card bg-butter">
      <div className="flex items-center gap-4 p-5 pb-0">
        <Avatar kind={child.avatar} colour={child.colour} size={88} />
        <div>
          <p className="text-3xl font-black">{childName(lang, child)}</p>
          <p className="text-lg font-bold">{t(age.key, age.vars)}</p>
        </div>
      </div>
      <HeroScene className="h-20 w-full" />
    </div>
  );
}

function NextUp({ dueSoon, child }: { dueSoon: DueSoon; child: ChildSummary }) {
  const { lang, t } = useLang();
  const item = nextUp(dueSoon, child.id);
  if (!item) return <Card tone="mint">{t("home.nothingDue")}</Card>;
  const what = item.vaccine
    ? `${item.vaccine.name} · ${t("vaccines.dose", { n: item.vaccine.doseNumber })}`
    : t("home.followUp");
  const when = item.overdue ? t("home.overdue", { date: formatDay(lang, item.on) }) : formatDay(lang, item.on);
  const body = (
    <a href={item.vaccine ? "#/vaccines" : "#/visits"} className="block">
      <p className="text-sm font-bold uppercase">{t("home.nextUp")}</p>
      <p className="text-xl font-black">{what}</p>
      <p className="font-bold">{when}</p>
    </a>
  );
  return item.overdue ? <Callout>{body}</Callout> : <Card tone="sky">{body}</Card>;
}

function MonthCards({ child, today, t }: { child: ChildSummary; today: string; t: T }) {
  const { lang } = useLang();
  const name = childName(lang, child);
  const stage = stageFor(monthsOld(child.birthDate, today));
  const cards = [
    { href: "#/guide", tone: "peach", title: t("guide.title"), sub: stage.label[lang] },
    { href: "#/vaccines", tone: "mint", title: t("nav.vaccines"), sub: t("vaccines.title", { name }) },
    { href: "#/profile", tone: "sky", title: t("profile.title", { name }), sub: t("profile.foods") },
    { href: "#/growth", tone: "butter", title: t("growth.title"), sub: t("growth.parentCard", { name }) },
  ] as const;
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-black">{t("home.forThisMonth", { name })}</h2>
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <a key={c.href} href={c.href} className="block">
            <Card tone={c.tone} className="h-full">
              <p className="text-lg font-black">{c.title}</p>
              <p className="text-sm font-bold">{c.sub}</p>
            </Card>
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
            <div className="grid gap-5">
              <Switcher items={list} current={current} />
              <ParentsFirst child={current}>
                <Hero child={current} today={today} />
                <Async query={dueSoon}>{(due) => <NextUp dueSoon={due} child={current} />}</Async>
                <ButtonLink href="#/book" wide>
                  {t("home.book")}
                </ButtonLink>
                <MonthCards child={current} today={today} t={t} />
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
