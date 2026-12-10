// The printed vaccine card (vaccinations.md 6): the child's schedule on A4 in Arabic or English, with the
// invitation QR when the receptionist has just invited a parent (roles.md 5). The code never leaves this tab:
// the guardians card leaves it in sessionStorage for this child, and the card reads it from there.
import type { ChildProfile, VaccineTimeline } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { QrCode } from "../../design/qr.tsx";
import { useChildProfile, useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { formatDay, translate, useLang, type Lang } from "../../i18n/i18n.ts";
import type { MessageKey } from "../../i18n/messages.ts";
import { monthsOld, pathVisits, vaccinePath, type PathVisit, type Stop } from "../guardian/models.ts";
import { Async } from "../guardian/parts.tsx";
import { codeLink } from "./reception-models.ts";

const STORE = (childId: number) => `card-code:${childId}`;

/** The guardians card calls this right after an invitation, then opens the card. */
export function keepCardCode(childId: number, code: string): void {
  sessionStorage.setItem(STORE(childId), code);
}

type Tr = (key: MessageKey, vars?: Record<string, string | number>) => string;

function statusOf(visit: PathVisit, tr: Tr): string {
  const status = (visit.stops[0] as Stop).dose.status;
  if (status === "GIVEN") return tr("card.given");
  if (status === "SKIPPED") return tr("card.notNeeded");
  return status === "OVERDUE" ? tr("card.waiting") : tr("card.planned");
}

function Rows({ timeline, birthDate, lang, tr }: { timeline: VaccineTimeline; birthDate: string; lang: Lang; tr: Tr }) {
  const { stops, next } = vaccinePath(timeline);
  const visits = pathVisits(stops, next);
  if (!visits.length) return <p>{tr("card.empty")}</p>;
  return (
    <table className="w-full border-collapse text-start text-sm">
      <thead>
        <tr className="border-b-2 border-border text-start">
          {(["card.age", "card.date", "card.vaccines", "card.status"] as const).map((k) => (
            <th key={k} className="py-1 pe-2 text-start">
              {tr(k)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {visits.map((v, i) => {
          const months = v.on ? monthsOld(birthDate, v.on) : null;
          return (
            <tr key={`${v.on}-${i}`} className="border-b border-surface-sunken align-top">
              <td className="py-1.5 pe-2">
                {months === null ? "–" : months === 0 ? tr("card.atBirth") : tr("card.months", { n: months })}
              </td>
              <td className="py-1.5 pe-2">{v.on ? formatDay(lang, v.on) : "–"}</td>
              <td className="py-1.5 pe-2">
                {v.stops.map((s) => (
                  <p key={`${s.productId}-${s.doseNumber}`}>
                    <span dir="ltr">
                      {s.name} {s.doseNumber}
                    </span>
                    {s.programme === "PRIVATE" ? <span className="text-text-muted"> ({tr("card.paid")})</span> : null}
                  </p>
                ))}
              </td>
              <td className="py-1.5 font-bold">{statusOf(v, tr)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function QrBox({ code, tr, name }: { code: string; tr: Tr; name: string }) {
  return (
    <section className="flex items-center gap-4 rounded-card border-2 border-border p-4 break-inside-avoid">
      <QrCode value={codeLink("invite", code, window.location.origin)} label={tr("card.qrTitle")} />
      <div className="grid gap-1">
        <p className="text-lg font-black">{tr("card.qrTitle")}</p>
        <p>{tr("card.qrHint", { name })}</p>
        <p className="text-sm font-bold" dir="auto">
          {tr("card.code", { code })}
        </p>
      </div>
    </section>
  );
}

function Sheet({
  child,
  timeline,
  lang,
  code,
}: {
  child: ChildProfile;
  timeline: VaccineTimeline;
  lang: Lang;
  code: string | null;
}) {
  const tr: Tr = (key, vars) => translate(lang, key, vars);
  const name = lang === "en" && child.nameEn ? child.nameEn : child.nameAr;
  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="grid gap-4 rounded-card bg-surface p-6 print:p-0"
    >
      <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-border pb-3">
        <div>
          <p className="text-xl font-black">{tr("appName")}</p>
          <p>{lang === "en" ? child.branch.nameEn : child.branch.nameAr}</p>
        </div>
        <p className="text-sm text-text-muted">{tr("card.printedOn", { date: formatDay(lang, child.today) })}</p>
      </header>
      <div>
        <h1 className="text-2xl font-black">{tr("card.title")}</h1>
        <p className="text-lg font-bold">{name}</p>
        <p>
          {tr("doc.birth")}: {formatDay(lang, child.birthDate)}
        </p>
      </div>
      <Rows timeline={timeline} birthDate={child.birthDate} lang={lang} tr={tr} />
      <p className="text-sm text-text-muted">{tr("card.note")}</p>
      {code ? <QrBox code={code} tr={tr} name={name} /> : null}
    </article>
  );
}

export function VaccineCardScreen({ childId }: { childId: number }) {
  const { lang, t } = useLang();
  const child = useChildProfile(childId);
  const timeline = useVaccineTimeline(childId);
  const [cardLang, setCardLang] = useState<Lang>(lang);
  const [code] = useState(() => sessionStorage.getItem(STORE(childId)));
  return (
    <div className="grid gap-4">
      <button type="button" onClick={() => history.back()} className="no-print min-h-11 w-fit font-bold text-primary">
        <span aria-hidden="true" className="inline-block rtl:rotate-180">
          ←
        </span>{" "}
        {t("common.back")}
      </button>
      <div className="no-print flex flex-wrap items-center gap-2">
        <span className="font-bold">{t("card.language")}</span>
        {(["ar", "en"] as const).map((l) => (
          <Button key={l} variant={cardLang === l ? "primary" : "secondary"} onClick={() => setCardLang(l)} lang={l}>
            {l === "ar" ? "عربي" : "English"}
          </Button>
        ))}
      </div>
      {code ? null : <p className="no-print text-text-muted">{t("card.noCode")}</p>}
      <Async query={child}>
        {(c) => <Async query={timeline}>{(tl) => <Sheet child={c} timeline={tl} lang={cardLang} code={code} />}</Async>}
      </Async>
      <Button className="no-print" wide onClick={() => window.print()}>
        {t("card.print")}
      </Button>
    </div>
  );
}
