// The guardian app: routes, the sign-in gate, the top bar with the language switch, and bottom navigation.
import { useSyncExternalStore, type ReactNode } from "react";
import { BottomNav, type NavItem } from "../../design/nav.tsx";
import { useSession } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { CataloguePage } from "../../pages/catalogue.tsx";
import { SetPasswordScreen, SignInScreen } from "./auth-screens.tsx";
import { BookScreen } from "./book.tsx";
import { BookletPageScreen } from "./booklet/booklet-screen.tsx";
import { GrowthChartScreen, GrowthScreen } from "./growth.tsx";
import { HomeScreen } from "./home.tsx";
import { GuideScreen } from "./guide-screen.tsx";
import { MeScreen, WelcomeScreen } from "./more.tsx";
import { ProfileScreen } from "./profile.tsx";
import { TopBar } from "./parts.tsx";
import { PUBLIC_ROUTES, parseRoute, type Route } from "./routes.ts";
import { StickersScreen } from "./stickers.tsx";
import { ReportDoseScreen, VaccinesScreen } from "./vaccines.tsx";
import { DocumentScreen, VisitsScreen } from "./visits.tsx";

function subscribeHash(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

const SCREENS: Record<Exclude<Route["name"], "document" | "booklet">, () => ReactNode> = {
  "sign-in": () => <SignInScreen />,
  join: () => <SetPasswordScreen kind="join" />,
  reset: () => <SetPasswordScreen kind="reset" />,
  welcome: () => <WelcomeScreen />,
  profile: () => <ProfileScreen />,
  book: () => <BookScreen />,
  vaccines: () => <VaccinesScreen />,
  "report-dose": () => <ReportDoseScreen />,
  visits: () => <VisitsScreen />,
  guide: () => <GuideScreen />,
  growth: () => <GrowthScreen />,
  "growth-chart": () => <GrowthChartScreen />,
  stickers: () => <StickersScreen />,
  me: () => <MeScreen />,
  catalogue: () => <CataloguePage />,
  home: () => <HomeScreen />,
};

function screenOf(route: Route): ReactNode {
  if (route.name === "booklet") return <BookletPageScreen key={route.id} id={route.id} />;
  return route.name === "document" ? <DocumentScreen id={route.id} /> : SCREENS[route.name]();
}

const TABS = [
  { name: "home", icon: "home", label: "nav.home" },
  { name: "vaccines", icon: "vaccines", label: "nav.vaccines" },
  { name: "growth", icon: "growth", label: "nav.growth" },
  { name: "guide", icon: "guide", label: "nav.guide" },
  { name: "me", icon: "me", label: "nav.me" },
] as const;

/** Which tab a screen belongs to, for the highlighted icon. */
const TAB_OF: Partial<Record<Route["name"], (typeof TABS)[number]["name"]>> = {
  profile: "home",
  book: "home",
  welcome: "home",
  "growth-chart": "growth",
  stickers: "vaccines",
  visits: "me",
  "report-dose": "vaccines",
  document: "me",
  booklet: "guide",
};

export function GuardianApp() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const session = useSession();
  const { t } = useLang();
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
      <TopBar>{signedIn ? null : <span className="text-lg font-black">{t("appName")}</span>}</TopBar>
      <main>{screenOf(route)}</main>
      {signedIn ? <BottomNav items={items} label={t("appName")} /> : null}
    </div>
  );
}
