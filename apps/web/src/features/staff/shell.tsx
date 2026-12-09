// The staff app (plan B): calm top bar with sections, language and sign out (ui.md 6). Wider than the
// guardian app because the doctor works on a laptop or tablet; still usable at 360 px.
import { can, type Capability, type Role } from "@pedo/shared";
import { useSyncExternalStore, type ReactNode } from "react";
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
    <div className="flex items-center gap-2">
      <button
        type="button"
        lang={lang === "ar" ? "en" : "ar"}
        onClick={() => setLanguage.mutate(lang === "ar" ? "en" : "ar")}
        className="min-h-11 rounded-control bg-surface-sunken px-4 font-extrabold"
      >
        {t("lang.switch")}
      </button>
      <button
        type="button"
        onClick={() => signOut.mutate()}
        disabled={signOut.isPending}
        className="min-h-11 rounded-control px-4 font-extrabold text-primary underline underline-offset-4"
      >
        {t("staff.signOut")}
      </button>
    </div>
  );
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
  if (route.name === "child" || route.name === "register") return "children";
  if (route.name === "visit" || route.name === "print") return "queue";
  if (route.name === "bill") return "desk";
  return route.name;
}

export function StaffApp({ role }: { role: Role }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const { t } = useLang();
  const route = parseStaffRoute(hash);
  const sections = SECTIONS.filter((s) => can(role, s.cap));
  const current = sectionOf(route);
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-5 px-4 pt-3 pb-10">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b-2 border-surface-sunken pb-3">
        <nav aria-label={t("appName")} className="flex flex-wrap items-center gap-2">
          <span className="me-2 text-lg font-black">{t("appName")}</span>
          {sections.map((s) => (
            <a
              key={s.route.name}
              href={staffHref(s.route)}
              aria-current={current === s.route.name ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-control px-4 font-extrabold ${current === s.route.name ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
            >
              {t(s.label)}
            </a>
          ))}
        </nav>
        <AccountButtons />
      </header>
      <main>{screenOf(route, role, <Card>{t("staff.notAllowed")}</Card>)}</main>
    </div>
  );
}
