// Visits a guardian may see (plan A3): shared comments and final documents only (visits.md 4, 6, 7), and the
// printable document in the language it was issued in (visits.md 9).
import { doseLineText, type PrintableDocument, type SharedVisits } from "@pedo/shared";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { useDocument, useMyChildren, useSharedVisits } from "../../hooks/use-guardian.ts";
import { childName, formatDay, translate, useLang, type Lang } from "../../i18n/i18n.ts";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

function VisitList({ data }: { data: SharedVisits }) {
  const { lang, t } = useLang();
  if (!data.visits.length) return <Card tone="sky">{t("visits.empty")}</Card>;
  return (
    <ol className="grid gap-4">
      {data.visits.map((v, i) => (
        <li key={v.id}>
          <Card tone={i % 2 ? "peach" : "mint"}>
            <p className="text-lg font-black">{formatDay(lang, v.on)}</p>
            <p className="text-sm font-bold">{lang === "en" ? v.branch.nameEn : v.branch.nameAr}</p>
            {v.comments.map((c) => (
              <p key={c.id} className="mt-3 rounded-card bg-surface p-3 whitespace-pre-line">
                {c.body}
              </p>
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              {v.documents.map((d) => (
                <ButtonLink key={d.id} href={`#/documents/${d.id}`} variant="secondary">
                  {t(d.kind === "PRESCRIPTION" ? "visits.prescription" : "visits.schoolReport")}
                </ButtonLink>
              ))}
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}

function VisitsOf({ id }: { id: number }) {
  const visits = useSharedVisits(id);
  return <Async query={visits}>{(data) => <VisitList data={data} />}</Async>;
}

export function VisitsScreen() {
  const { lang, t } = useLang();
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return (
    <Page title={current ? `${t("visits.title")} · ${childName(lang, current)}` : t("visits.title")}>
      <Async query={children}>{() => (current ? <VisitsOf id={current.id} /> : null)}</Async>
    </Page>
  );
}

/** The A4 sheet: letterhead with the visit's branch, the child, the content, a signature space (Q14). */
export function DocumentSheet({ doc }: { doc: PrintableDocument }) {
  const lang: Lang = doc.language === "EN" ? "en" : "ar";
  const tr = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(lang, key, vars);
  const name = lang === "en" && doc.child.nameEn ? doc.child.nameEn : doc.child.nameAr;
  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="grid gap-4 rounded-card bg-surface p-6 print:p-0"
    >
      <header className="border-b-2 border-border pb-3">
        <p className="text-xl font-black">{tr("appName")}</p>
        <p>{lang === "en" ? doc.branch.nameEn : doc.branch.nameAr}</p>
        <p className="text-sm text-text-muted">{lang === "en" ? doc.branch.addressEn : doc.branch.addressAr}</p>
      </header>
      <div className="flex flex-wrap justify-between gap-2">
        <h1 className="text-2xl font-black">
          {tr(doc.kind === "PRESCRIPTION" ? "visits.prescription" : "visits.schoolReport")}
        </h1>
        <Pill>{tr("doc.issued", { date: formatDay(lang, doc.issuedOn), id: doc.id })}</Pill>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="font-bold">{tr("doc.child")}</dt>
        <dd>{name}</dd>
        <dt className="font-bold">{tr("doc.birth")}</dt>
        <dd>{formatDay(lang, doc.child.birthDate)}</dd>
      </dl>
      {doc.items.length ? (
        <ol className="grid gap-3">
          {doc.items.map((item) => (
            <li key={item.position} className="border-b border-surface-sunken pb-2">
              <p className="font-extrabold" dir="ltr">
                {item.position}. {item.tradeName} {item.strength}
              </p>
              {item.dose ? <p className="font-bold">{doseLineText(lang, item.dose)}</p> : null}
              {item.instructions ? <p dir="auto">{item.instructions}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {doc.reportText ? <p className="whitespace-pre-line">{doc.reportText}</p> : null}
      {doc.notes ? <p className="whitespace-pre-line text-text-muted">{doc.notes}</p> : null}
      <footer className="mt-10 border-t-2 border-dashed border-border pt-2 text-sm">{tr("doc.signature")}</footer>
    </article>
  );
}

export function DocumentScreen({ id }: { id: number }) {
  const { t } = useLang();
  const doc = useDocument(id);
  return (
    <Page back="#/visits">
      <Async query={doc}>
        {(data) => (
          <>
            <DocumentSheet doc={data} />
            <Button className="no-print" wide onClick={() => window.print()}>
              {t("doc.print")}
            </Button>
          </>
        )}
      </Async>
    </Page>
  );
}
