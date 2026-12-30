// The staff app (plan B): the mothers' storybook look and a sidebar with the brand block and the sections; sign out
// sits beside the language switch at the top right (Karen, 2026-12-10). On a phone a 56 px top bar carries the brand
// and those buttons above the section tabs (Karen, 2026-12-11). A stripe shows the chosen branch's colour.
import { can, type Capability, type Role } from "@pedo/shared";
import { useSyncExternalStore, type ReactNode } from "react";
import { Card } from "../../design/card.tsx";
import { useSignOut } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { TopBar } from "../guardian/parts.tsx";
import type { MessageKey } from "../../i18n/messages.ts";
import { BillScreen } from "./bill.tsx";
import { CallListScreen } from "./call-list.tsx";
import { StaffChildScreen } from "./child.tsx";
import { DeskScreen } from "./desk.tsx";
import { LetterheadScreen } from "./letterhead.tsx";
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
import { BrandBlock, BranchStripe } from "./brand.tsx";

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
    case "letterhead":
      return { cap: "letterhead.edit", screen: () => <LetterheadScreen /> };
    case "medicines":
      return { cap: "medicine.manage", screen: () => <MedicinesScreen /> };
    case "finance":
      return { cap: "finance.report", screen: () => <FinanceScreen tab={route.tab} /> };
    case "vaccines":
      return { cap: "vaccine.manageProducts", screen: () => <VaccineCatalogueScreen /> };
    case "desk":
      return { cap: "bill.collect", screen: () => <DeskScreen /> };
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
  return can(role, "bill.collect") ? <DeskScreen /> : denied;
}

/** Sign out: a word on a laptop, a round icon in the phone's top bar where space is short (still named for readers). */
function SignOutButton({ icon = false }: { icon?: boolean }) {
  const { t } = useLang();
  const signOut = useSignOut();
  return (
    <button
      type="button"
      onClick={() => signOut.mutate()}
      disabled={signOut.isPending}
      aria-label={icon ? t("staff.signOut") : undefined}
      title={icon ? t("staff.signOut") : undefined}
      className={`min-h-9 shrink-0 rounded-control bg-surface-sunken text-sm font-extrabold ${icon ? "grid size-9 place-items-center" : "px-3"}`}
    >
      {icon ? (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2">
          <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
        </svg>
      ) : (
        t("staff.signOut")
      )}
    </button>
  );
}

const SECTIONS: { route: StaffRoute; label: MessageKey; cap: Capability }[] = [
  { route: { name: "queue" }, label: "staff.queue", cap: "visit.readClinical" },
  { route: { name: "desk" }, label: "desk.title", cap: "bill.collect" },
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
  if (route.name === "visit" || route.name === "print" || route.name === "letterhead") return "queue";
  if (route.name === "bill") return "desk";
  return route.name;
}

export function StaffApp({ role }: { role: Role }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const { t } = useLang();
  const route = parseStaffRoute(hash);
  // The doctor records expenses inside Finances, so the separate expenses entry is the receptionist's only.
  const sections = SECTIONS.filter(
    (s) => can(role, s.cap) && !(s.route.name === "my-expenses" && can(role, "finance.report")),
  );
  const current = sectionOf(route);
  return (
    <div className="flex min-h-dvh flex-col">
      <BranchStripe />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="no-print flex shrink-0 flex-col gap-3 border-surface-sunken bg-surface p-4 max-md:border-b-2 max-md:pt-2 md:w-60 md:border-e-2">
          <div className="hidden md:block">
            <BrandBlock />
          </div>
          <div className="flex min-h-14 items-center justify-between gap-2 md:hidden">
            <BrandBlock compact />
            <TopBar end={<SignOutButton icon />} />
          </div>
          <nav aria-label={t("appName")} className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col">
            {sections.map((s) => (
              <a
                key={s.route.name}
                href={staffHref(s.route)}
                aria-current={current === s.route.name ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-control px-4 font-extrabold ${current === s.route.name ? "bg-mint text-primary" : "text-text-muted"}`}
              >
                {t(s.label)}
              </a>
            ))}
          </nav>
        </aside>
        <main className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 content-start gap-2 p-4 pb-10 md:p-6">
          <div className="max-md:hidden">
            <TopBar end={<SignOutButton />} />
          </div>
          {screenOf(route, role, <Card>{t("staff.notAllowed")}</Card>)}
        </main>
      </div>
    </div>
  );
}
