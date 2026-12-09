// Welcome after joining (ui.md 8) and the "Me" screen.
import { Avatar } from "../../design/art.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { ThemeToggle } from "../../design/theme-toggle.tsx";
import { useMyChildren } from "../../hooks/use-guardian.ts";
import { useSession, useSetLanguage, useSignOut } from "../../hooks/use-session.ts";
import { childName, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "./parts.tsx";
import { RemindersCard } from "./reminders-card.tsx";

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
      <ButtonLink href="#/visits" variant="secondary" wide>
        {t("me.visits")}
      </ButtonLink>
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
