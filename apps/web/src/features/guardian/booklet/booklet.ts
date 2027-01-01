// The mothers' booklet (content.md 4-5): five chapters. Only pages with no open question for the doctor are here;
// docs/rules/booklet-pages.md lists the others and what each one waits for.
import { FEEDING_PAGES } from "./feeding-pages.ts";
import { GROWTH_PAGES } from "./growth-pages.ts";
import { ILLNESS_PAGES } from "./illness-pages.ts";
import { NEWBORN_PAGES } from "./newborn-pages.ts";
import { QUESTION_PAGES } from "./question-pages.ts";
import type { BookletPage, ChapterId, Words } from "./types.ts";

const CHAPTERS: { id: ChapterId; title: Words }[] = [
  { id: "newborn", title: ["حديثو الولادة", "Newborn"] },
  { id: "feeding", title: ["تغذية الطفل", "Feeding"] },
  { id: "growth", title: ["النمو والتطور", "Growth and development"] },
  { id: "illness", title: ["الأمراض والطوارئ", "Illness and emergencies"] },
  { id: "questions", title: ["أسئلة الأمهات", "Mothers' questions"] },
];

export const BOOKLET: BookletPage[] = [
  ...NEWBORN_PAGES,
  ...FEEDING_PAGES,
  ...GROWTH_PAGES,
  ...ILLNESS_PAGES,
  ...QUESTION_PAGES,
];

export const bookletPage = (id: string) => BOOKLET.find((p) => p.id === id);
export const chapterTitle = (id: ChapterId): Words => (CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0]!).title;

/** The pages about the ages `from` to `to` (months, `to` not included), closest fit first; then the rest by chapter. */
export function bookletFor(from: number, to: number) {
  const span = (p: BookletPage) => p.ages.to - p.ages.from;
  const fits = (p: BookletPage) => p.ages.from < to && p.ages.to > from;
  const rest = (id: ChapterId) => BOOKLET.filter((p) => p.chapter === id && !fits(p));
  return {
    now: BOOKLET.filter(fits).sort((a, b) => span(a) - span(b)),
    chapters: CHAPTERS.map((c) => ({ ...c, pages: rest(c.id) })).filter((c) => c.pages.length > 0),
  };
}
