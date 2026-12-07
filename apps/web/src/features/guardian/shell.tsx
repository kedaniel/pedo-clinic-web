// The guardian app: routes, the sign-in gate, the top bar with the language switch, and bottom navigation.
import { useSyncExternalStore, type ReactNode } from "react";
import { BottomNav, type NavItem } from "../../design/nav.tsx";
import { useSession, useSetLanguage } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { CataloguePage } from "../../pages/catalogue.tsx";
import { SetPasswordScreen, SignInScreen } from "./auth-screens.tsx";
import { BookScreen } from "./book.tsx";
import { HomeScreen } from "./home.tsx";
import { GuideScreen, MeScreen, WelcomeScreen } from "./more.tsx";
import { ProfileScreen } from "./profile.tsx";
import { PUBLIC_ROUTES, parseRoute, type Route } from "./routes.ts";
import { ReportDoseScreen, VaccinesScreen } from "./vaccines.tsx";
import { DocumentScreen, VisitsScreen } from "./visits.tsx";

function subscribeHash(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function screenOf(route: Route): ReactNode {
  switch (route.name) {
    case "sign-in":
      return <SignInScreen />;
    case "join":
      return <SetPasswordScreen kind="join" />;
    case "reset":
      return <SetPasswordScreen kind="reset" />;
    case "welcome":
      return <WelcomeScreen />;
    case "profile":
      return <ProfileScreen />;
    case "book":
      return <BookScreen />;
    case "vaccines":
      return <VaccinesScreen />;
    case "report-dose":
      return <ReportDoseScreen />;
    case "visits":
      return <VisitsScreen />;
    case "document":
      return <DocumentScreen id={route.id} />;
    case "guide":
      return <GuideScreen />;
    case "me":
      return <MeScreen />;
    case "catalogue":
      return <CataloguePage />;
    case "home":
      return <HomeScreen />;
  }
}

const TABS = [
  { name: "home", icon: "home", label: "nav.home" },
  { name: "vaccines", icon: "vaccines", label: "nav.vaccines" },
  { name: "visits", icon: "visits", label: "nav.visits" },
  { name: "guide", icon: "guide", label: "nav.guide" },
  { name: "me", icon: "me", label: "nav.me" },
] as const;

/** Which tab a screen belongs to, for the highlighted icon. */
const TAB_OF: Partial<Record<Route["name"], (typeof TABS)[number]["name"]>> = {
  profile: "home",
  book: "home",
  welcome: "home",
  "report-dose": "vaccines",
  document: "visits",
};

export function GuardianApp() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const session = useSession();
  const { lang, t } = useLang();
  const setLanguage = useSetLanguage();
  const parsed = parseRoute(hash);
  const route: Route = !session && !PUBLIC_ROUTES.has(parsed.name) ? { name: "sign-in" } : parsed;
  const signedIn = Boolean(session) && !PUBLIC_ROUTES.has(route.name);
  const activeTab = TAB_OF[route.name] ?? route.name;
  const items: NavItem[] = TABS.map((tab) => ({
    href: `#/${tab.name}`,
    label: t(tab.label),
    icon: tab.icon,
    active: tab.name === activeTab,
  }));
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pt-3 pb-24">
      <header className="no-print flex items-center justify-between">
        <a href="#/home" className="text-lg font-black">
          {t("appName")}
        </a>
        <button
          type="button"
          lang={lang === "ar" ? "en" : "ar"}
          onClick={() => setLanguage.mutate(lang === "ar" ? "en" : "ar")}
          className="min-h-11 rounded-control bg-surface-sunken px-4 font-extrabold"
        >
          {t("lang.switch")}
        </button>
      </header>
      <main>{screenOf(route)}</main>
      {signedIn ? <BottomNav items={items} label={t("appName")} /> : null}
    </div>
  );
}
