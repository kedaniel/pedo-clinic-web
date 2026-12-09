// The staff app (plan B): calm top bar with sections, language and sign out (ui.md 6). Wider than the
// guardian app because the doctor works on a laptop or tablet; still usable at 360 px.
import { can, type Role } from "@pedo/shared";
import { useSyncExternalStore, type ReactNode } from "react";
import { Card } from "../../design/card.tsx";
import { useSetLanguage, useSignOut } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { StaffChildScreen } from "./child.tsx";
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

function screenOf(route: StaffRoute, role: Role, denied: ReactNode): ReactNode {
  if (route.name === "child") return <StaffChildScreen id={route.id} />;
  if (route.name === "visit") return <VisitScreen id={route.id} />;
  if (route.name === "print") return <PrintScreen id={route.id} />;
  if (route.name === "children") return <SearchScreen />;
  if (route.name === "medicines") return can(role, "medicine.manage") ? <MedicinesScreen /> : denied;
  if (route.name === "finance") return can(role, "finance.report") ? <FinanceScreen tab={route.tab} /> : denied;
  if (route.name === "vaccines") return can(role, "vaccine.manageProducts") ? <VaccineCatalogueScreen /> : denied;
  return can(role, "visit.readClinical") ? <QueueScreen /> : denied;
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

export function StaffApp({ role }: { role: Role }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const { t } = useLang();
  const route = parseStaffRoute(hash);
  const sections = [
    ...(can(role, "visit.readClinical") ? [{ name: "queue", label: t("staff.queue") } as const] : []),
    { name: "children", label: t("staff.children") } as const,
    ...(can(role, "medicine.manage") ? [{ name: "medicines", label: t("med.title") } as const] : []),
    ...(can(role, "vaccine.manageProducts") ? [{ name: "vaccines", label: t("vax.title") } as const] : []),
    ...(can(role, "finance.report") ? [{ name: "finance", label: t("fin.title") } as const] : []),
  ];
  const current =
    route.name === "child" ? "children" : route.name === "visit" || route.name === "print" ? "queue" : route.name;
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-5 px-4 pt-3 pb-10">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b-2 border-surface-sunken pb-3">
        <nav aria-label={t("appName")} className="flex flex-wrap items-center gap-2">
          <span className="me-2 text-lg font-black">{t("appName")}</span>
          {sections.map((s) => (
            <a
              key={s.name}
              href={s.name === "finance" ? staffHref({ name: "finance", tab: "report" }) : staffHref({ name: s.name })}
              aria-current={current === s.name ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-control px-4 font-extrabold ${current === s.name ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <AccountButtons />
      </header>
      <main>{screenOf(route, role, <Card>{t("staff.notAllowed")}</Card>)}</main>
    </div>
  );
}
