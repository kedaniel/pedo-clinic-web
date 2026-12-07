// Sign in, join with the invitation code, and set a new password with a reset code (roles.md 6-7, ui.md 8).
import { useState, type FormEvent, type ReactNode } from "react";
import { HeroScene } from "../../design/art.tsx";
import { Button } from "../../design/button.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useSetPassword, useSignIn } from "../../hooks/use-session.ts";
import { useLang, type T } from "../../i18n/i18n.ts";
import type { MessageKey } from "../../i18n/messages.ts";

function AuthFrame({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="grid gap-6">
      <div className="overflow-hidden rounded-card bg-butter">
        <div className="px-6 pt-6">
          <h1 className="text-3xl font-black">{title}</h1>
          {intro ? <p className="mt-2 text-lg">{intro}</p> : null}
        </div>
        <HeroScene className="mt-2 h-24 w-full" />
      </div>
      {children}
    </div>
  );
}

function failureText(t: T, error: unknown, known: MessageKey): string {
  return t(errorCodeOf(error) === "NETWORK" ? "common.error" : known);
}

function SignInLinks({ t }: { t: T }) {
  return (
    <div className="grid gap-2 text-center">
      <a className="min-h-11 font-bold text-primary underline" href="#/join">
        {t("signIn.haveCode")}
      </a>
      <p className="text-text-muted">{t("signIn.forgot")}</p>
      <a className="min-h-11 font-bold text-primary underline" href="#/reset">
        {t("signIn.haveReset")}
      </a>
    </div>
  );
}

export function SignInScreen() {
  const { t } = useLang();
  const signIn = useSignIn();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    signIn.mutate({ login, password }, { onSuccess: () => (window.location.hash = "#/home") });
  };
  return (
    <AuthFrame title={t("signIn.title")}>
      <form onSubmit={submit} className="grid gap-4">
        <Field
          label={t("signIn.login")}
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          inputMode="email"
          dir="ltr"
          required
        />
        <Field
          label={t("signIn.password")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          error={signIn.isError ? failureText(t, signIn.error, "signIn.wrong") : null}
          required
        />
        <Button type="submit" wide pending={signIn.isPending} pendingLabel={t("common.loading")}>
          {t("signIn.submit")}
        </Button>
      </form>
      <SignInLinks t={t} />
    </AuthFrame>
  );
}

/** The code may arrive in the link (the QR on the printed schedule carries it: vaccinations.md 10). */
function codeFromHash(): string {
  return new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("code") ?? "";
}

type Step = "code" | "password";

const WORDS: Record<"join" | "reset", Record<Step, { title: MessageKey; intro: MessageKey }>> = {
  join: {
    code: { title: "join.title", intro: "join.intro" },
    password: { title: "join.passwordTitle", intro: "join.passwordIntro" },
  },
  reset: {
    code: { title: "reset.title", intro: "reset.intro" },
    password: { title: "reset.title", intro: "reset.intro" },
  },
};

function CodeField({
  kind,
  code,
  onChange,
  t,
}: {
  kind: "join" | "reset";
  code: string;
  onChange: (v: string) => void;
  t: T;
}) {
  return (
    <Field
      label={t(kind === "join" ? "join.code" : "reset.code")}
      value={code}
      onChange={(e) => onChange(e.target.value.toUpperCase())}
      autoComplete="one-time-code"
      autoCapitalize="characters"
      dir="ltr"
      className="font-extrabold tracking-widest"
      minLength={10}
      required
    />
  );
}

/**
 * Join: the code, then her own password (two steps, ui.md 8). Reset: code and password together. Both sign
 * her in on success; joining ends on the welcome screen with her child.
 */
export function SetPasswordScreen({ kind }: { kind: "join" | "reset" }) {
  const { t } = useLang();
  const setPassword = useSetPassword(kind);
  const [code, setCode] = useState(codeFromHash);
  const [step, setStep] = useState<Step>(kind === "join" && !code ? "code" : "password");
  const [password, setPasswordValue] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step === "code") return setStep("password");
    const next = kind === "join" ? "#/welcome" : "#/home";
    setPassword.mutate({ token: code, password }, { onSuccess: () => (window.location.hash = next) });
  };
  const bad = kind === "join" ? "join.badCode" : "reset.badCode";
  const failure = setPassword.isError ? failureText(t, setPassword.error, bad) : null;
  const words = WORDS[kind][step];
  return (
    <AuthFrame title={t(words.title)} intro={t(words.intro)}>
      <form onSubmit={submit} className="grid gap-4">
        {step === "code" || kind === "reset" ? <CodeField kind={kind} code={code} onChange={setCode} t={t} /> : null}
        {step === "password" ? (
          <Field
            label={t("join.password")}
            hint={kind === "reset" ? t("join.passwordIntro") : undefined}
            type="password"
            value={password}
            onChange={(e) => setPasswordValue(e.target.value)}
            autoComplete="new-password"
            minLength={10}
            error={failure}
            required
          />
        ) : null}
        <Button type="submit" wide pending={setPassword.isPending} pendingLabel={t("common.loading")}>
          {step === "code" ? t("join.next") : t("common.save")}
        </Button>
      </form>
      {failure && kind === "join" ? (
        <Button variant="quiet" onClick={() => setStep("code")}>
          {t("join.code")}
        </Button>
      ) : null}
      <a className="min-h-11 text-center font-bold text-primary underline" href="#/sign-in">
        {t("signIn.submit")}
      </a>
    </AuthFrame>
  );
}
