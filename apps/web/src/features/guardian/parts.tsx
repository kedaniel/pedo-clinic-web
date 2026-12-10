// Small pieces every guardian screen shares: the page frame, loading and error states.
import type { ReactNode } from "react";
import { Button } from "../../design/button.tsx";
import { Callout, Skeleton } from "../../design/card.tsx";
import { useSetLanguage } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { DemoSwitcher } from "../demo/switcher.tsx";

export function Page({ title, back, children }: { title?: ReactNode; back?: string; children: ReactNode }) {
  const { t } = useLang();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {back ? (
        <a href={back} className="no-print min-h-11 font-bold text-primary">
          <span aria-hidden="true" className="inline-block rtl:rotate-180">
            ←
          </span>{" "}
          {t("common.back")}
        </a>
      ) : null}
      {title ? <h1 className="text-2xl font-black">{title}</h1> : null}
      {children}
    </div>
  );
}

/** Loading, failed or ready: every async boundary shows a skeleton and a kind retry. */
export function Async<T>({
  query,
  children,
}: {
  query: { data: T | undefined; isError: boolean; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  const { t } = useLang();
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) {
    return (
      <div className="grid gap-3">
        <Callout>{t("common.error")}</Callout>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {t("common.retry")}
        </Button>
      </div>
    );
  }
  return (
    <div role="status" aria-label={t("common.loading")}>
      <Skeleton />
    </div>
  );
}

/** The small language switch, always at the top right (Karen, 2026-12-10): shows the other language's name. */
function LangButton() {
  const { lang, t } = useLang();
  const setLanguage = useSetLanguage();
  return (
    <button
      type="button"
      lang={lang === "ar" ? "en" : "ar"}
      onClick={() => setLanguage.mutate(lang === "ar" ? "en" : "ar")}
      className="min-h-9 shrink-0 rounded-control bg-surface-sunken px-3 text-sm font-extrabold"
    >
      {t("lang.switch")}
    </button>
  );
}

/** The top row of every screen: optional words on the left, the language switch on the right in both languages. */
export function TopBar({ children, end }: { children?: ReactNode; end?: ReactNode }) {
  return (
    <div dir="ltr" className="no-print flex min-h-9 items-center justify-between gap-2">
      <div dir="auto">{children}</div>
      <div className="flex items-center gap-2">
        <DemoSwitcher />
        {end}
        <LangButton />
      </div>
    </div>
  );
}
