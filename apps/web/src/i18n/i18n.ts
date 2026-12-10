// Language store (hand-rolled, no library): Arabic or English, right to left for Arabic (docs/rules/visits.md 9,
// ui.md 5). The <html> lang and dir follow it. The server keeps the choice too (PATCH /me) for print defaults.
import { useSyncExternalStore } from "react";
import { ar, en, type MessageKey } from "./messages.ts";

export type Lang = "ar" | "en";

const listeners = new Set<() => void>();

export function currentLang(): Lang {
  return document.documentElement.lang === "en" ? "en" : "ar";
}

export function applyLang(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  localStorage.setItem("lang", lang);
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Fills {name} placeholders. Exported for tests. */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  return format((lang === "ar" ? ar : en)[key], vars);
}

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function useLang(): { lang: Lang; t: T; setLang: (lang: Lang) => void } {
  const lang = useSyncExternalStore(subscribe, currentLang, () => "ar" as Lang);
  return { lang, t: (key, vars) => translate(lang, key, vars), setLang: applyLang };
}

/** A calendar day ("YYYY-MM-DD") for people: "15 Dec 2026" or its Arabic form. Days never shift by time zone. */
export function formatDay(lang: Lang, day: string, withYear = true): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", timeZone: "UTC" };
  if (withYear) opts.year = "numeric";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", opts).format(
    new Date(`${day}T00:00:00Z`),
  );
}

/** A short weekday and day ("Tue 8 Dec"), for picking a preferred day. */
export function formatWeekday(lang: Lang, day: string, weekday: "short" | "long" = "short"): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    weekday,
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/** A child's name in the current language: Arabic is always stored, English is optional. */
export function childName(lang: Lang, child: { nameAr: string; nameEn: string | null }): string {
  return lang === "en" && child.nameEn ? child.nameEn : child.nameAr;
}

/** Piastres as Egyptian pounds ("EGP 500", "500 ج.م."), with piastres only when there are any. */
export function formatMoney(lang: Lang, piastres: number): string {
  return new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: piastres % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(piastres / 100);
}
