// Pure models for the doctor's vaccine screens (plan B5). No React, no fetch: tested with node --test.

/** One dose rule as the doctor types it: days as text, so a box can be empty while he edits. */
export interface RuleRow {
  recommended: string;
  min: string;
  gap: string;
  max: string;
}

interface Rule {
  doseNumber: number;
  recommendedAgeDays: number;
  minAgeDays: number;
  minGapDays: number | null;
  maxAgeDays: number | null;
}

/** Whole days from what was typed, Arabic digits included; null when empty or not a whole number. */
export function daysOrNull(typed: string): number | null {
  const text = typed.trim().replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (!/^\d{1,5}$/.test(text)) return null;
  return Number(text);
}

export function ruleRowsOf(rules: Rule[]): RuleRow[] {
  const text = (n: number | null) => (n === null ? "" : String(n));
  if (rules.length === 0) return [{ recommended: "", min: "", gap: "", max: "" }];
  return rules.map((r) => ({
    recommended: text(r.recommendedAgeDays),
    min: text(r.minAgeDays),
    gap: text(r.minGapDays),
    max: text(r.maxAgeDays),
  }));
}

/**
 * The rules to save, numbered in order, or null while any row is incomplete or out of order. The minimum age
 * defaults to the recommended one; gap and maximum may stay empty. Minimum <= recommended <= maximum.
 */
export function rulesOf(rows: RuleRow[]): Rule[] | null {
  const rules = rows.map((row, i) => {
    const recommendedAgeDays = daysOrNull(row.recommended);
    const minAgeDays = row.min.trim() ? daysOrNull(row.min) : recommendedAgeDays;
    const minGapDays = row.gap.trim() ? daysOrNull(row.gap) : null;
    const maxAgeDays = row.max.trim() ? daysOrNull(row.max) : null;
    const bad =
      recommendedAgeDays === null ||
      minAgeDays === null ||
      (row.gap.trim() !== "" && minGapDays === null) ||
      (row.max.trim() !== "" && maxAgeDays === null);
    if (bad) return null;
    if (minAgeDays > recommendedAgeDays || (maxAgeDays !== null && maxAgeDays < recommendedAgeDays)) return null;
    return { doseNumber: i + 1, recommendedAgeDays, minAgeDays, minGapDays, maxAgeDays };
  });
  return rules.every((r) => r !== null) ? (rules as Rule[]) : null;
}
