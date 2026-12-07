// Vaccine timeline and catch-up for one product (docs/rules/vaccinations.md 2-3, 5). Ages and gaps in days.
// After a missed dose each later dose moves so its minimum gap still holds; the doctor can override one date.
import { addDays } from "./days.ts";

export type DoseRuleInput = {
  doseNumber: number;
  recommendedAgeDays: number;
  minAgeDays: number;
  minGapDays: number | null;
  maxAgeDays: number | null;
};

/** A dose already recorded. Rejected guardian reports are left out by the caller. */
type GivenDose = { doseNumber: number; givenOn: string; status: "VERIFIED" | "REPORTED" };

type PlannedDose =
  | { doseNumber: number; status: "GIVEN"; on: string; verified: boolean }
  | { doseNumber: number; status: "DUE" | "OVERDUE" | "UPCOMING"; on: string; overridden: boolean }
  | { doseNumber: number; status: "SKIPPED"; reason: "PAST_MAX_AGE" };

type TimelineInput = {
  birthDate: string;
  today: string;
  rules: DoseRuleInput[];
  given: GivenDose[];
  /** Doctor overrides by dose number: the date replaces the calculated one. */
  overrides: Record<number, string>;
  /** How many days ahead counts as "due" rather than "upcoming" (the reminder window). */
  dueWithinDays: number;
};

function later(a: string, b: string): string {
  return a > b ? a : b;
}

function statusOf(on: string, today: string, dueWithinDays: number): "DUE" | "OVERDUE" | "UPCOMING" {
  if (on < today) return "OVERDUE";
  return on <= addDays(today, dueWithinDays) ? "DUE" : "UPCOMING";
}

export function vaccineTimeline(input: TimelineInput): PlannedDose[] {
  const { birthDate, today, overrides, dueWithinDays } = input;
  const given = new Map(input.given.map((g) => [g.doseNumber, g]));
  const rules = [...input.rules].sort((a, b) => a.doseNumber - b.doseNumber);
  const out: PlannedDose[] = [];
  // The earliest day the previous dose was or can be given: its date if given, else no earlier than today.
  let anchor: string | null = null;
  for (const rule of rules) {
    const done = given.get(rule.doseNumber);
    if (done) {
      out.push({
        doseNumber: rule.doseNumber,
        status: "GIVEN",
        on: done.givenOn,
        verified: done.status === "VERIFIED",
      });
      anchor = done.givenOn;
      continue;
    }
    const override = overrides[rule.doseNumber];
    let on = later(addDays(birthDate, rule.recommendedAgeDays), addDays(birthDate, rule.minAgeDays));
    if (anchor && rule.minGapDays !== null) on = later(on, addDays(anchor, rule.minGapDays));
    if (override) on = override;
    const lastChance = rule.maxAgeDays === null ? null : addDays(birthDate, rule.maxAgeDays);
    if (!override && lastChance !== null && later(on, today) > lastChance) {
      out.push({ doseNumber: rule.doseNumber, status: "SKIPPED", reason: "PAST_MAX_AGE" });
      continue;
    }
    out.push({ doseNumber: rule.doseNumber, status: statusOf(on, today, dueWithinDays), on, overridden: !!override });
    anchor = later(on, today);
  }
  return out;
}
