// The printed prescription on A5 (visits.md 16), after the clinic's bronchial asthma sheet: the doctor beside a box
// with the child, one row per medicine with the duration underlined, the diagnosis, the doctor's logo with room to
// sign and stamp, then the WhatsApp QR code, the clinic logo and the branches. The layout is the one Karen approved
// on 2026-12-30; its colours are still open, so it prints in black and grey through the paper-* tokens.
import { doseLineParts, type Letterhead, type PrintableDocument } from "@pedo/shared";
import type { ReactNode } from "react";
import { QrCode } from "../../design/qr.tsx";
import { useLetterhead } from "../../hooks/use-letterhead.ts";
import { formatDay, translate, type Lang } from "../../i18n/i18n.ts";
import { ageText } from "./models.ts";

type Tr = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) => string;

const linesOf = (text: string) => text.split("\n").filter((l) => l.trim());

/** Always in Arabic, as on the clinic's sheet, whatever the print language. */
function DoctorBlock({ doc, head }: { doc: PrintableDocument; head: Letterhead | null }) {
  return (
    <div lang="ar" dir="rtl" className="min-w-0 flex-1 basis-52">
      <p className="text-2xl leading-tight font-black">{head?.nameAr ?? translate("ar", "appName")}</p>
      {(head ? linesOf(head.titles) : [doc.branch.nameAr]).map((title) => (
        <p key={title} className="text-xs leading-relaxed text-paper-muted">
          {title}
        </p>
      ))}
    </div>
  );
}

function ChildBox({ doc, lang, tr }: { doc: PrintableDocument; lang: Lang; tr: Tr }) {
  const age = ageText(doc.child.birthDate, doc.issuedOn);
  const rows: [string, ReactNode][] = [
    [tr("sheet.name"), lang === "en" && doc.child.nameEn ? doc.child.nameEn : doc.child.nameAr],
    [tr("sheet.age"), tr(age.key, age.vars)],
    [tr("sheet.weight"), doc.weightGrams === null ? "" : tr("sheet.kg", { n: doc.weightGrams / 1000 })],
    [tr("sheet.length"), doc.heightMm === null ? "" : tr("sheet.cm", { n: doc.heightMm / 10 })],
    [tr("sheet.file"), doc.child.id],
    [tr("sheet.date"), formatDay(lang, doc.issuedOn)],
  ];
  return (
    <dl
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="grid flex-1 basis-52 grid-cols-[auto_1fr] content-start gap-x-4 gap-y-0.5 rounded-card border border-dashed border-paper-line bg-paper-fill px-4 py-2 text-sm"
    >
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-paper-muted">{label}</dt>
          <dd className="font-extrabold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MedicineRow({ item, lang }: { item: PrintableDocument["items"][number]; lang: Lang }) {
  const parts = item.dose ? doseLineParts(lang, item.dose) : null;
  const form = item.form && item.form !== "OTHER" ? translate("en", `med.form.${item.form}`).toLowerCase() : "";
  return (
    <li className="grid grid-cols-2 items-center gap-3 border-b border-dashed border-paper-line py-2 break-inside-avoid print:py-1.5">
      <div className={`text-sm ${lang === "en" ? "order-last" : ""}`}>
        {parts ? (
          <p>
            {parts.dose}{" "}
            {parts.duration ? <span className="underline underline-offset-4">{parts.duration}</span> : null}
          </p>
        ) : null}
        {item.instructions ? (
          <p className="text-xs">
            <bdi>{item.instructions}</bdi>
          </p>
        ) : null}
      </div>
      <div dir="ltr" className="flex items-center gap-3">
        <span className="text-lg font-black">R/</span>
        <div className="min-w-0">
          <p className="font-extrabold wrap-break-word">{item.tradeName}</p>
          <p className="text-xs">
            {item.strength} {form}
          </p>
        </div>
      </div>
    </li>
  );
}

/** "Nozha: 1 Example St." with the branch underlined, as on the clinic's sheet; a short "Tel:" is not. */
function ContactLine({ text }: { text: string }) {
  const at = text.indexOf(":");
  if (at < 4) return <p>{text}</p>;
  return (
    <p>
      <span className="underline underline-offset-2">{text.slice(0, at)}</span>
      {text.slice(at)}
    </p>
  );
}

/** The logo, room to sign and stamp, and the doctor's name in English. */
function SignatureArea({ head, tr }: { head: Letterhead | null; tr: Tr }) {
  return (
    <div dir="rtl" className="flex min-h-24 items-center justify-between gap-4 py-1">
      {head?.doctorLogo ? <img src={head.doctorLogo} alt={tr("sheet.doctorLogo")} className="h-22 w-auto" /> : <span />}
      {head ? (
        <p dir="ltr" className="text-lg font-extrabold">
          {head.nameEn}
        </p>
      ) : (
        <p className="text-xs text-paper-muted">{tr("doc.signature")}</p>
      )}
    </div>
  );
}

function Footer({ doc, head, tr }: { doc: PrintableDocument; head: Letterhead | null; tr: Tr }) {
  const typed = head ? linesOf(head.contacts) : [];
  return (
    <footer
      dir="rtl"
      className="flex items-end justify-between gap-4 border-t border-dashed border-paper-line pt-2 text-xs leading-normal"
    >
      <div lang="ar" className="min-w-0">
        {(typed.length ? typed : [`${doc.branch.nameAr}: ${doc.branch.addressAr}`]).map((line) => (
          <ContactLine key={line} text={line} />
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {head?.clinicLogo ? (
          <img src={head.clinicLogo} alt={tr("sheet.clinicLogo")} className="h-16 w-auto max-w-24 object-contain" />
        ) : null}
        {head?.whatsappPhone ? (
          <QrCode value={`https://wa.me/${head.whatsappPhone.slice(1)}`} label={tr("sheet.whatsapp")} size={72} />
        ) : null}
      </div>
    </footer>
  );
}

export function PrescriptionSheet({ doc, lang }: { doc: PrintableDocument; lang: Lang }) {
  const head = useLetterhead().data ?? null;
  const tr: Tr = (key, vars) => translate(lang, key, vars);
  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="print-a5 mx-auto flex w-full max-w-[148mm] flex-col rounded-card bg-paper p-5 text-on-paper sm:min-h-[210mm] print:min-h-[185mm] print:max-w-none print:rounded-none print:p-0"
    >
      <header dir="rtl" className="flex flex-wrap gap-4">
        <DoctorBlock doc={doc} head={head} />
        <ChildBox doc={doc} lang={lang} tr={tr} />
      </header>
      <ol className="mt-3">
        {doc.items.map((item) => (
          <MedicineRow key={item.position} item={item} lang={lang} />
        ))}
      </ol>
      {doc.diagnosis ? (
        <p className="border-b border-dashed border-paper-line py-2 text-sm">
          <span className="underline underline-offset-4">{tr("sheet.diagnosis")}</span>:{" "}
          <bdi className="font-bold">{doc.diagnosis}</bdi>
        </p>
      ) : null}
      {doc.notes ? (
        <p dir="auto" className="pt-2 text-sm whitespace-pre-line">
          {doc.notes}
        </p>
      ) : null}
      <div className="mt-auto break-inside-avoid">
        <SignatureArea head={head} tr={tr} />
        <Footer doc={doc} head={head} tr={tr} />
      </div>
    </article>
  );
}
