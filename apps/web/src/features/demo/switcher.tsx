// Testing only: switch between the fake demo accounts in one tap (doctor, mothers, receptionist), like the
// switcher in the earlier project. It signs in through the normal login with the public demo password, so the
// server has no back door; it renders only where DEMO_SWITCHER is on (src/config.ts).
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DEMO_SWITCHER } from "../../config.ts";
import { useSession, useSignIn } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import type { MessageKey } from "../../i18n/messages.ts";

/** Fake accounts made by apps/backend/scripts/demo-data.ts. Not secrets: the repo is public on purpose. */
const DEMO_PASSWORD = "demo-password-123";
const ACCOUNTS: { login: string; label: MessageKey; home: string }[] = [
  { login: "doctor@demo.pedo.test", label: "demo.doctor", home: "#/queue" },
  { login: "+201000000101", label: "demo.mona", home: "#/home" },
  { login: "+201000000202", label: "demo.karim", home: "#/home" },
  { login: "+201000000301", label: "demo.samira", home: "#/home" },
  { login: "reception@demo.pedo.test", label: "demo.reception", home: "#/children" },
];

/** Signs in as a demo account, drops the previous account's cached data and opens its home screen. */
function useDemoSwitch(onDone: () => void) {
  const signIn = useSignIn();
  const client = useQueryClient();
  const pick = (login: string, home: string) =>
    signIn.mutate(
      { login, password: DEMO_PASSWORD },
      {
        onSuccess: () => {
          client.clear();
          window.location.hash = home;
          onDone();
        },
      },
    );
  return { pick, pending: signIn.isPending, failed: signIn.isError };
}

function Switcher() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const session = useSession();
  const current = session?.user.email ?? session?.user.phone ?? null;
  const { pick, pending, failed } = useDemoSwitch(() => setOpen(false));
  return (
    <div className="no-print fixed end-3 bottom-24 z-50 grid justify-items-end gap-2">
      {open ? (
        <ul
          className="grid gap-1 rounded-card border-2 border-border bg-surface p-2 shadow-lg"
          aria-label={t("demo.title")}
        >
          {ACCOUNTS.map((a) => (
            <li key={a.login}>
              <button
                type="button"
                disabled={pending}
                aria-current={current === a.login ? "true" : undefined}
                onClick={() => pick(a.login, a.home)}
                className={`min-h-11 w-full rounded-control px-4 text-start font-bold ${current === a.login ? "bg-primary text-on-primary" : "hover:bg-surface-sunken"}`}
              >
                {t(a.label)}
              </button>
            </li>
          ))}
          {failed ? <li className="px-2 text-sm font-bold">{t("demo.failed")}</li> : null}
        </ul>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-11 rounded-control border-2 border-border bg-attention px-4 font-extrabold text-on-attention shadow-lg"
      >
        {t("demo.title")}
      </button>
    </div>
  );
}

export function DemoSwitcher() {
  return DEMO_SWITCHER ? <Switcher /> : null;
}
