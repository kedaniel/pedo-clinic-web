// Sign-in, joining with an invitation code, resetting with a reset code and signing out. Each success stores
// the session. The language she was using on this device wins and is saved on the account, which prints
// documents in it by default (visits.md 9).
import { sessionSchema, sessionUserSchema, type Session } from "@pedo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { apiSend } from "../api/client.ts";
import { getSession, setSession, setSessionUser, subscribeSession } from "../api/session.ts";
import { applyLang, currentLang, type Lang } from "../i18n/i18n.ts";

export function useSession(): Session | null {
  return useSyncExternalStore(subscribeSession, getSession, () => null);
}

function started(session: Session): void {
  setSession(session);
  const language = currentLang() === "en" ? "EN" : "AR";
  if (session.user.language !== language) {
    apiSend(sessionUserSchema, "PATCH", "/me", { language }).then(setSessionUser, () => undefined);
  }
}

export function useSignIn() {
  return useMutation({
    mutationFn: (input: { login: string; password: string }) => apiSend(sessionSchema, "POST", "/auth/login", input),
    onSuccess: started,
  });
}

/** Joining (invitation code) and resetting (reset code) both set a password and sign in. */
export function useSetPassword(kind: "join" | "reset") {
  const path = kind === "join" ? "/auth/invites/accept" : "/auth/password-reset/confirm";
  return useMutation({
    mutationFn: (input: { token: string; password: string }) => apiSend(sessionSchema, "POST", path, input),
    onSuccess: started,
  });
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const session = getSession();
      if (session) await apiSend(z.undefined(), "POST", "/auth/logout", { refreshToken: session.refreshToken });
    },
    // Signed out on this device even if the server could not be reached.
    onSettled: () => {
      window.location.hash = "#/sign-in";
      setSession(null);
      client.clear();
    },
  });
}

/** Switches the language here at once and saves it on the account for print defaults. */
export function useSetLanguage() {
  return useMutation({
    mutationFn: (lang: Lang) => {
      applyLang(lang);
      return getSession()
        ? apiSend(sessionUserSchema, "PATCH", "/me", { language: lang === "en" ? "EN" : "AR" })
        : Promise.resolve(null);
    },
    onSuccess: (user) => {
      if (user) setSessionUser(user);
    },
  });
}
