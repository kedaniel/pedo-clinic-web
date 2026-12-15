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

const AR_FORMS = ["one", "two", "few", "many", "other"];
const arPlural = new Intl.PluralRules("ar");

/**
 * Picks the Arabic plural form of {n:one|two|few|many|other}; "#" in a form is the number, so 1 and 2 can drop
 * it ("شهر", "شهران", "3 شهور", "11 شهرًا"). Zero uses "other".
 */
function plural(n: number, forms: string): string {
  const list = forms.split("|");
  const at = AR_FORMS.indexOf(arPlural.select(n));
  return (list[at < 0 ? 4 : at] ?? list.at(-1) ?? "").replace("#", String(n));
}

/** Fills {name} placeholders and {name:one|two|few|many|other} plurals. Exported for tests. */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template
    .replace(/\{(\w+):([^}]+)\}/g, (_, k: string, forms: string) => plural(Number(vars[k]), forms))
    .replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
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

/** The first name alone ("Ali" of "Ali Mina"), for friendly sentences such as "Ali was within the usual range". */
export function childFirstName(lang: Lang, child: { nameAr: string; nameEn: string | null }): string {
  return childName(lang, child).split(" ")[0] ?? "";
}

/** Keeps a Latin name in one piece inside an Arabic sentence (Unicode first-strong isolate). */
export function isolate(text: string): string {
  return `\u2068${text}\u2069`;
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

/** Money with its sign, for profit that can go below zero (Karen, 2026-12-11): "+EGP 1,200" or "−EGP 19,950". */
export function formatSignedMoney(lang: Lang, piastres: number): string {
  const sign = piastres < 0 ? "−" : piastres > 0 ? "+" : "";
  return sign + formatMoney(lang, Math.abs(piastres));
}
