// Welcome after joining (ui.md 8), the guide by age stage (plan A6) and the "Me" screen.
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../../design/art.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { ThemeToggle } from "../../design/theme-toggle.tsx";
import { useMyChildren } from "../../hooks/use-guardian.ts";
import { useSession, useSetLanguage, useSignOut } from "../../hooks/use-session.ts";
import { childName, useLang } from "../../i18n/i18n.ts";
import { STAGES, stageFor } from "./guide.ts";
import { monthsOld } from "./models.ts";
import { Async, Page } from "./parts.tsx";
import { RemindersCard } from "./reminders-card.tsx";
import { useSelectedChild } from "./selected-child.ts";

export function WelcomeScreen() {
  const { lang, t } = useLang();
  const children = useMyChildren();
  return (
    <Page>
      <Async query={children}>
        {({ children: list }) => {
          const names = list.map((c) => childName(lang, c)).join(" · ");
          return (
            <div className="grid gap-5 text-center">
              <p className="text-lg font-bold">{t("join.done")}</p>
              <div className="flex flex-wrap justify-center gap-4 rounded-card bg-butter p-6">
                {list.map((c) => (
                  <Avatar key={c.id} kind={c.avatar} colour={c.colour} size={120} />
                ))}
              </div>
              <h1 className="text-3xl font-black">{t("welcome.title", { name: names })}</h1>
              <p className="text-lg">{t("welcome.intro", { name: names })}</p>
              <ButtonLink href="#/home" wide>
                {t("welcome.go")}
              </ButtonLink>
            </div>
          );
        }}
      </Async>
    </Page>
  );
}

function Guide({ startMonths }: { startMonths: number }) {
  const { lang, t } = useLang();
  const [stageId, setStageId] = useState(stageFor(startMonths).id);
  const stage = STAGES.find((s) => s.id === stageId) ?? stageFor(startMonths);
  const chosen = useRef<HTMLButtonElement>(null);
  // Opens on the child's stage: bring its chip into view once.
  useEffect(() => {
    chosen.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  return (
    <Page title={t("guide.title")}>
      <p className="text-text-muted">{t("guide.intro")}</p>
      <div role="tablist" aria-label={t("guide.stage")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === stage.id}
            ref={s.id === stage.id ? chosen : undefined}
            onClick={() => setStageId(s.id)}
            className={`min-h-12 shrink-0 rounded-control px-4 font-extrabold ${
              s.id === stage.id ? "bg-primary text-on-primary" : "bg-surface-sunken"
            }`}
          >
            {s.label[lang]}
          </button>
        ))}
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {stage.topics.map((topic) => (
          <Card key={topic.title.en} tone={topic.tone} className="min-h-48 w-[78%] shrink-0 snap-center">
            <Pill tone="surface">{stage.label[lang]}</Pill>
            <p className="mt-3 text-2xl font-black">{topic.title[lang]}</p>
            <p className="mt-2">{topic.body[lang]}</p>
          </Card>
        ))}
      </div>
    </Page>
  );
}

export function GuideScreen() {
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return (
    <Async query={children}>
      {(data) => <Guide startMonths={current ? monthsOld(current.birthDate, data.today) : 0} />}
    </Async>
  );
}

export function MeScreen() {
  const { lang, t } = useLang();
  const session = useSession();
  const setLanguage = useSetLanguage();
  const signOut = useSignOut();
  return (
    <Page title={t("me.title")}>
      <Card tone="peach">
        <p className="text-xl font-black">{session?.user.name}</p>
        <p dir="ltr" className="text-start font-bold">
          {session?.user.phone ?? session?.user.email}
        </p>
      </Card>
      <RemindersCard />
      <Card title={t("me.language")}>
        <div className="flex gap-2">
          {(["ar", "en"] as const).map((l) => (
            <Button
              key={l}
              variant={lang === l ? "primary" : "secondary"}
              onClick={() => setLanguage.mutate(l)}
              lang={l}
            >
              {l === "ar" ? "عربي" : "English"}
            </Button>
          ))}
        </div>
      </Card>
      <Card title={t("me.theme")}>
        <ThemeToggle light={t("me.light")} dark={t("me.dark")} />
      </Card>
      <Button
        variant="secondary"
        wide
        pending={signOut.isPending}
        pendingLabel={t("common.loading")}
        onClick={() => signOut.mutate()}
      >
        {t("me.signOut")}
      </Button>
    </Page>
  );
}
