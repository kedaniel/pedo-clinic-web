// The staff app (plan B, A-Doctor mock-up): a navy sidebar with the sections, language and sign out, on the
// staff palette (ui.md 6). On a phone the sidebar becomes a top bar; still usable at 360 px.
import { can, type Capability, type Role } from "@pedo/shared";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Card } from "../../design/card.tsx";
import { useSetLanguage, useSignOut } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import type { MessageKey } from "../../i18n/messages.ts";
import { BillScreen } from "./bill.tsx";
import { CallListScreen } from "./call-list.tsx";
import { StaffChildScreen } from "./child.tsx";
import { DeskScreen } from "./desk.tsx";
import { MyExpensesScreen } from "./my-expenses.tsx";
import { RegisterChildScreen } from "./register-child.tsx";
import { FinanceScreen } from "./finance.tsx";
import { MedicinesScreen } from "./medicines.tsx";
import { PrintScreen } from "./print.tsx";
import { QueueScreen } from "./queue.tsx";
import { parseStaffRoute, staffHref, type StaffRoute } from "./routes.ts";
import { SearchScreen } from "./search.tsx";
import { VaccineCardScreen } from "./vaccine-card.tsx";
import { VaccineCatalogueScreen } from "./vaccine-catalogue.tsx";
import { VisitScreen } from "./visit.tsx";

function subscribeHash(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

type Gated = { cap: Capability; screen: () => ReactNode };

/** Screens a role reaches only with a capability; the rest are open to every staff role. */
function gatedScreen(route: StaffRoute): Gated | null {
  switch (route.name) {
    case "visit":
      return { cap: "visit.readClinical", screen: () => <VisitScreen id={route.id} /> };
    case "print":
      return { cap: "document.print", screen: () => <PrintScreen id={route.id} /> };
    case "medicines":
      return { cap: "medicine.manage", screen: () => <MedicinesScreen /> };
    case "finance":
      return { cap: "finance.report", screen: () => <FinanceScreen tab={route.tab} /> };
    case "vaccines":
      return { cap: "vaccine.manageProducts", screen: () => <VaccineCatalogueScreen /> };
    case "desk":
      return { cap: "visit.open", screen: () => <DeskScreen /> };
    case "bill":
      return { cap: "bill.collect", screen: () => <BillScreen visitId={route.id} /> };
    case "calls":
      return { cap: "reminder.dailyList", screen: () => <CallListScreen /> };
    case "register":
      return { cap: "child.register", screen: () => <RegisterChildScreen /> };
    case "vaccine-card":
      return { cap: "vaccine.readTimeline", screen: () => <VaccineCardScreen childId={route.id} /> };
    case "my-expenses":
      return { cap: "expense.record", screen: () => <MyExpensesScreen /> };
    default:
      return null;
  }
}

function screenOf(route: StaffRoute, role: Role, denied: ReactNode): ReactNode {
  if (route.name === "child") return <StaffChildScreen id={route.id} role={role} />;
  if (route.name === "children") return <SearchScreen role={role} />;
  const gated = gatedScreen(route);
  if (gated) return can(role, gated.cap) ? gated.screen() : denied;
  if (can(role, "visit.readClinical")) return <QueueScreen />;
  return can(role, "visit.open") ? <DeskScreen /> : denied;
}

function AccountButtons() {
  const { lang, t } = useLang();
  const setLanguage = useSetLanguage();
  const signOut = useSignOut();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        lang={lang === "ar" ? "en" : "ar"}
        onClick={() => setLanguage.mutate(lang === "ar" ? "en" : "ar")}
        className="min-h-11 rounded-control bg-on-nav/10 px-4 font-bold text-on-nav"
      >
        {t("lang.switch")}
      </button>
      <button
        type="button"
        onClick={() => signOut.mutate()}
        disabled={signOut.isPending}
        className="min-h-11 rounded-control px-3 font-bold text-nav-muted underline underline-offset-4"
      >
        {t("staff.signOut")}
      </button>
    </div>
  );
}

/** The staff palette (ui.md 6) is switched on the root element while the staff app is open. */
function useStaffPalette() {
  useEffect(() => {
    document.documentElement.dataset.app = "staff";
    return () => {
      delete document.documentElement.dataset.app;
    };
  }, []);
}

const SECTIONS: { route: StaffRoute; label: MessageKey; cap: Capability }[] = [
  { route: { name: "queue" }, label: "staff.queue", cap: "visit.readClinical" },
  { route: { name: "desk" }, label: "desk.title", cap: "visit.open" },
  { route: { name: "children" }, label: "staff.children", cap: "child.read" },
  { route: { name: "calls" }, label: "calls.title", cap: "reminder.dailyList" },
  { route: { name: "my-expenses" }, label: "fin.expenses", cap: "expense.record" },
  { route: { name: "medicines" }, label: "med.title", cap: "medicine.manage" },
  { route: { name: "vaccines" }, label: "vax.title", cap: "vaccine.manageProducts" },
  { route: { name: "finance", tab: "report" }, label: "fin.title", cap: "finance.report" },
];

/** Which top-bar section a screen belongs to. */
function sectionOf(route: StaffRoute): StaffRoute["name"] {
  if (route.name === "child" || route.name === "register" || route.name === "vaccine-card") return "children";
  if (route.name === "visit" || route.name === "print") return "queue";
  if (route.name === "bill") return "desk";
  return route.name;
}

export function StaffApp({ role }: { role: Role }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const { t } = useLang();
  useStaffPalette();
  const route = parseStaffRoute(hash);
  const sections = SECTIONS.filter((s) => can(role, s.cap));
  const current = sectionOf(route);
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="no-print flex shrink-0 flex-col gap-3 bg-nav p-4 text-on-nav md:w-56">
        <span className="px-2 text-lg font-bold">{t("appName")}</span>
        <nav aria-label={t("appName")} className="flex gap-1 overflow-x-auto md:flex-col">
          {sections.map((s) => (
            <a
              key={s.route.name}
              href={staffHref(s.route)}
              aria-current={current === s.route.name ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center rounded-control px-3 ${current === s.route.name ? "bg-on-nav/10 font-bold text-on-nav" : "text-nav-muted"}`}
            >
              {t(s.label)}
            </a>
          ))}
        </nav>
        <div className="md:mt-auto">
          <AccountButtons />
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 p-4 pb-10 md:p-6">
        {screenOf(route, role, <Card>{t("staff.notAllowed")}</Card>)}
      </main>
    </div>
  );
}
