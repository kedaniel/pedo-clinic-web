// The booklet in the Guide (content.md 4-5): the list by age and chapter, and one page. A plain look on purpose
// until the content is settled (Karen, 2026-12-30): headings, lists and warnings, no animation, no decoration.
import { useEffect } from "react";
import { Callout } from "../../../design/card.tsx";
import { useLetterhead } from "../../../hooks/use-letterhead.ts";
import { useLang } from "../../../i18n/i18n.ts";
import { Page } from "../parts.tsx";
import { bookletFor, bookletPage, chapterTitle } from "./booklet.ts";
import type { Block, BookletPage, Group, Words } from "./types.ts";

function useWords() {
  const { lang } = useLang();
  return (words: Words) => words[lang === "ar" ? 0 : 1];
}

function PageLinks({ title, pages }: { title: string; pages: BookletPage[] }) {
  const w = useWords();
  if (!pages.length) return null;
  return (
    <div className="grid gap-1">
      <h3 className="font-bold text-text-muted">{title}</h3>
      <ul className="divide-y divide-surface-sunken rounded-card bg-surface px-4 shadow-sm">
        {pages.map((p) => (
          <li key={p.id}>
            <a href={`#/guide/${p.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2 font-bold">
              {w(p.title)}
              <span aria-hidden="true" className="rtl:rotate-180">
                ›
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The pages for the chosen age first, then every other page under its chapter. */
export function BookletList({ from, to, label }: { from: number; to: number; label: string }) {
  const { t } = useLang();
  const w = useWords();
  const { now, chapters } = bookletFor(from, to);
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-black">{t("guide.booklet")}</h2>
      <PageLinks title={t("guide.bookletAge", { stage: label })} pages={now} />
      {chapters.map((c) => (
        <PageLinks key={c.id} title={w(c.title)} pages={c.pages} />
      ))}
    </section>
  );
}

function Lines({ items, ordered }: { items: Words[]; ordered?: boolean }) {
  const w = useWords();
  const List = ordered ? "ol" : "ul";
  return (
    <List className={`grid gap-2 ps-6 ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((line) => (
        <li key={line[1]}>{w(line)}</li>
      ))}
    </List>
  );
}

function GroupPart({ group }: { group: Group }) {
  const w = useWords();
  return (
    <div className="grid gap-1">
      <h3 className="font-bold">{w(group.title)}</h3>
      {group.picture ? (
        <img
          src={group.picture}
          alt={w(group.title)}
          width={200}
          height={150}
          loading="lazy"
          className="rounded-card"
        />
      ) : null}
      <Lines items={group.list} />
    </div>
  );
}

function BlockCard({ block }: { block: Block }) {
  const w = useWords();
  return (
    <section
      className={`grid gap-3 rounded-card p-5 ${block.tone === "warn" ? "bg-attention text-on-attention" : "bg-surface"}`}
    >
      <h2 className="text-lg font-extrabold">{w(block.title)}</h2>
      {block.text?.map((line) => (
        <p key={line[1]}>{w(line)}</p>
      ))}
      {block.list ? <Lines items={block.list} ordered={block.ordered} /> : null}
      {block.groups?.map((g) => (
        <GroupPart key={g.title[1]} group={g} />
      ))}
      {block.foot ? <p className="font-bold">{w(block.foot)}</p> : null}
    </section>
  );
}

/** The doctor's name and titles, typed in the app and never kept in this code (BK-09). */
function Signature() {
  const { lang } = useLang();
  const head = useLetterhead().data;
  if (!head) return null;
  return (
    <div className="rounded-card bg-surface-sunken p-4">
      <p className="font-extrabold">{lang === "ar" ? head.nameAr : head.nameEn}</p>
      <p lang="ar" dir="rtl" className="whitespace-pre-line text-start">
        {head.titles}
      </p>
    </div>
  );
}

export function BookletPageScreen({ id }: { id: string }) {
  const { t } = useLang();
  const w = useWords();
  const page = bookletPage(id);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  if (!page) {
    return (
      <Page back="#/guide">
        <Callout>{t("guide.noPage")}</Callout>
      </Page>
    );
  }
  return (
    <Page back="#/guide">
      <header className="grid gap-1">
        <p className="text-sm font-bold text-text-muted">{w(chapterTitle(page.chapter))}</p>
        <h1 className="text-2xl font-black">{w(page.title)}</h1>
        {page.subtitle ? <p>{w(page.subtitle)}</p> : null}
      </header>
      {page.intro?.map((line) => (
        <p key={line[1]}>{w(line)}</p>
      ))}
      {page.blocks.map((b) => (
        <BlockCard key={b.title[1]} block={b} />
      ))}
      {page.closing?.map((line) => (
        <p key={line[1]} className="font-bold">
          {w(line)}
        </p>
      ))}
      {page.signed ? <Signature /> : null}
      <p className="text-sm text-text-muted">{t("guide.source", { source: w(page.source) })}</p>
    </Page>
  );
}
