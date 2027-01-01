// The parts every booklet page is made of (content.md 4). Words are kept apart from how they look, so the design can
// change in Release 3 without touching a word, and a new card fits without a new design (BK-10).

/** The same words in Arabic, then English. */
export type Words = readonly [ar: string, en: string];

/** `picture` is a file under public/booklet, only where the card's picture teaches something (BK-03). */
export type Group = { title: Words; list: Words[]; picture?: string };

export type Block = {
  title: Words;
  /** "warn" is for warning signs and things to avoid. */
  tone?: "warn";
  text?: Words[];
  list?: Words[];
  ordered?: boolean;
  groups?: Group[];
  /** The line the card sets apart under the block. */
  foot?: Words;
};

export type ChapterId = "newborn" | "feeding" | "growth" | "illness" | "questions";

export type BookletPage = {
  /** Part of the address, so it never changes. */
  id: string;
  chapter: ChapterId;
  title: Words;
  subtitle?: Words;
  /** The ages in months the page is about: it is listed first for them. */
  ages: { from: number; to: number };
  intro?: Words[];
  blocks: Block[];
  closing?: Words[];
  /** The card carries the doctor's name: shown from the letterhead, never written here (BK-09). */
  signed?: boolean;
  /** The series and number printed on the card. */
  source: Words;
};
