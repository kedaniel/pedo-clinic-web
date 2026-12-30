// The dose line the app writes for a prescription line, in the print language (docs/rules/medicines.md 14):
// amount, times per day and duration. Arabic first; digits stay Latin like the rest of the app.
import { z } from "zod";
import type { DoseUnit } from "./rules/dose.ts";

export const DURATION_KINDS = ["DAYS", "WHEN_NEEDED", "UNTIL_FINISHED"] as const;
export type DurationKind = (typeof DURATION_KINDS)[number];

/** What a printed line needs; never the mg or the calculation, which stay doctor-only (visits.md 6). */
export const doseLineSchema = z.object({
  /** Amount in the unit, or null for a fixed-dose medicine. */
  amount: z.number().nullable(),
  unit: z.enum(["ML", "DROP", "TABLET", "SUPPOSITORY"]).nullable(),
  /** "1 sachet": the medicine's fixed dose when there is no amount. */
  fixedDose: z.string().nullable(),
  timesPerDay: z.number(),
  durationKind: z.enum(DURATION_KINDS),
  durationDays: z.number().nullable(),
});

export type DoseLine = z.infer<typeof doseLineSchema>;

/** 0.5 → "½", 1.5 → "1½"; other numbers as they are (2.5 ml stays "2.5"). */
function halves(n: number): string {
  const whole = Math.floor(n);
  if (n - whole !== 0.5) return String(n);
  return whole === 0 ? "½" : `${whole}½`;
}

function arAmount(amount: number, unit: DoseUnit): string {
  if (unit === "ML") return `${amount} مل`;
  if (unit === "TABLET") return `${halves(amount)} قرص`;
  if (unit === "SUPPOSITORY") return `${amount} لبوسة`;
  if (amount === 1) return "نقطة واحدة";
  if (amount === 2) return "نقطتين";
  return `${amount} ${amount <= 10 ? "نقاط" : "نقطة"}`;
}

function enAmount(amount: number, unit: DoseUnit): string {
  const many = amount > 1;
  if (unit === "ML") return `${amount} ml`;
  if (unit === "TABLET") return `${halves(amount)} ${many ? "tablets" : "tablet"}`;
  if (unit === "SUPPOSITORY") return `${amount} ${many ? "suppositories" : "suppository"}`;
  return `${amount} ${many ? "drops" : "drop"}`;
}

function arTimes(n: number): string {
  if (n === 1) return "مرة واحدة يوميًا";
  if (n === 2) return "مرتين يوميًا";
  return `${n} ${n <= 10 ? "مرات" : "مرة"} يوميًا`;
}

function enTimes(n: number): string {
  if (n === 1) return "once a day";
  if (n === 2) return "twice a day";
  return `${n} times a day`;
}

function arDays(n: number): string {
  if (n === 1) return "لمدة يوم واحد";
  if (n === 2) return "لمدة يومين";
  return `لمدة ${n} ${n <= 10 ? "أيام" : "يومًا"}`;
}

/**
 * Keeps a fixed dose typed in the other language in its own direction inside the line (Unicode isolates). The Arabic
 * comma after it keeps the times apart: without it "1 sachet" and "3 times" show side by side as "3 1 sachet".
 */
const isolate = (ar: boolean, text: string) => `\u2068${text}\u2069${ar ? "،" : ""}`;

/** The dose, and the duration apart because the print underlines it (visits.md 16); null when it is "when needed". */
export function doseLineParts(lang: "ar" | "en", d: DoseLine): { dose: string; duration: string | null } {
  const ar = lang === "ar";
  const dose =
    d.amount !== null && d.unit !== null
      ? (ar ? arAmount : enAmount)(d.amount, d.unit)
      : isolate(ar, d.fixedDose ?? "");
  const times = (ar ? arTimes : enTimes)(d.timesPerDay);
  if (d.durationKind === "WHEN_NEEDED") {
    return {
      dose: ar ? `${dose} عند اللزوم، بحد أقصى ${times}` : `${dose} when needed, up to ${times}`,
      duration: null,
    };
  }
  const until = d.durationKind === "UNTIL_FINISHED" || d.durationDays === null;
  const days = d.durationDays ?? 0;
  const enDays = `for ${days} ${days === 1 ? "day" : "days"}`;
  const duration = ar ? (until ? "حتى نهاية العبوة" : arDays(days)) : until ? "until the pack is finished" : enDays;
  return { dose: `${dose} ${times}`, duration };
}

export function doseLineText(lang: "ar" | "en", d: DoseLine): string {
  const { dose, duration } = doseLineParts(lang, d);
  return duration ? `${dose} ${duration}` : dose;
}
