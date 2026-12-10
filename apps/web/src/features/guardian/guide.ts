// The education guide by age stage (content.md, plan A6). The text is fixed in code and changes by release
// (content.md 1). Until the clinic writes it, each stage has its topics with a placeholder line: no medical
// advice is invented here. The guide opens on the child's current stage.
import type { Tone } from "../../design/card.tsx";
import type { CardArt } from "../../design/scenes.tsx";

type Words = { en: string; ar: string };

type Stage = {
  id: string;
  fromMonths: number;
  label: Words;
  topics: { tone: Tone; art: CardArt; title: Words; body: Words }[];
};

const SOON: Words = { en: "The clinic is writing this page.", ar: "العيادة تكتب هذه الصفحة." };

const TOPICS: { tone: Tone; art: CardArt; title: Words }[] = [
  { tone: "butter", art: "bowl", title: { en: "Feeding", ar: "الرضاعة والأكل" } },
  { tone: "sky", art: "moon", title: { en: "Sleep", ar: "النوم" } },
  { tone: "mint", art: "blocks", title: { en: "Play and growing", ar: "اللعب والنمو" } },
  { tone: "peach", art: "shield", title: { en: "Safety", ar: "الأمان" } },
];

const STAGE_LIST: { id: string; fromMonths: number; label: Words }[] = [
  { id: "newborn", fromMonths: 0, label: { en: "0–1 month", ar: "0–1 شهر" } },
  { id: "1-3m", fromMonths: 1, label: { en: "1–3 months", ar: "1–3 شهور" } },
  { id: "4-6m", fromMonths: 4, label: { en: "4–6 months", ar: "4–6 شهور" } },
  { id: "7-9m", fromMonths: 7, label: { en: "7–9 months", ar: "7–9 شهور" } },
  { id: "10-12m", fromMonths: 10, label: { en: "10–12 months", ar: "10–12 شهر" } },
  { id: "1-2y", fromMonths: 12, label: { en: "1–2 years", ar: "1–2 سنة" } },
  { id: "2-5y", fromMonths: 24, label: { en: "2–5 years", ar: "2–5 سنوات" } },
  { id: "5y+", fromMonths: 60, label: { en: "5 years and up", ar: "5 سنوات فأكثر" } },
];

export const STAGES: Stage[] = STAGE_LIST.map((s) => ({ ...s, topics: TOPICS.map((t) => ({ ...t, body: SOON })) }));

/** The stage a child of `months` completed months is in. */
export function stageFor(months: number): Stage {
  return [...STAGES].reverse().find((s) => months >= s.fromMonths) ?? (STAGES[0] as Stage);
}
