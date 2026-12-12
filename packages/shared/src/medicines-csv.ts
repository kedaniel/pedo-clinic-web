// The doctor's spreadsheet import (docs/rules/medicines.md 2, 12). Every row is checked; a row with a missing
// strength or dose rule is never imported, and each failed row comes back with its line, column and reason.
import { medicineInputSchema, type MEDICINE_FORMS, type MedicineInput, type MedicineIssue } from "./medicines.ts";

/**
 * The columns, in order. Save the sheet as CSV (UTF-8) with this header row. The dose column is per kg per DAY;
 * it was renamed from dose_per_kg_mg so an older per-dose sheet is refused instead of read wrongly.
 */
export const MEDICINE_CSV_COLUMNS = [
  "generic_name",
  "trade_name",
  "strength",
  "group",
  "dose_per_kg_day_mg",
  "max_single_dose_mg",
  "max_daily_dose_mg",
  "name_ar",
  "form",
  "strength_mg",
  "strength_ml",
  "drops_per_ml",
  "times_per_day",
  "duration_days",
  "fixed_dose",
  "usage_note_ar",
] as const;

type Column = (typeof MEDICINE_CSV_COLUMNS)[number];
type RowError = { line: number; issue: MedicineIssue; column: string | null };

/** Splits one CSV line, honouring double quotes ("a, b" and "" inside quotes). */
function cells(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (quoted && ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i += 1;
    } else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

/** Form names the doctor may type, in English or Arabic. */
const FORM_WORDS: Record<string, (typeof MEDICINE_FORMS)[number]> = {
  syrup: "SYRUP",
  suspension: "SYRUP",
  شراب: "SYRUP",
  drops: "DROPS",
  نقط: "DROPS",
  نقاط: "DROPS",
  tablet: "TABLET",
  tablets: "TABLET",
  أقراص: "TABLET",
  قرص: "TABLET",
  suppository: "SUPPOSITORY",
  لبوس: "SUPPOSITORY",
  other: "OTHER",
  أخرى: "OTHER",
};

class RowProblem extends Error {
  readonly issue: MedicineIssue;
  readonly column: Column | null;
  constructor(issue: MedicineIssue, column: Column | null) {
    super(issue);
    this.issue = issue;
    this.column = column;
  }
}

/** Arabic-Indic digits and a decimal comma are read as plain numbers. */
function numberOf(raw: string, column: Column): number | null {
  if (raw === "") return null;
  const plain = raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[,٫]/, ".");
  const n = Number(plain);
  if (!Number.isFinite(n) || n <= 0) throw new RowProblem("BAD_NUMBER", column);
  return n;
}

function formOf(raw: string) {
  const f = FORM_WORDS[raw.trim().toLowerCase()];
  if (!f) throw new RowProblem("BAD_FORM", "form");
  return f;
}

function rowOf(values: Record<Column, string>) {
  const n = (c: Column) => numberOf(values[c], c);
  const textOrNull = (c: Column) => values[c] || null;
  return {
    genericName: values.generic_name,
    tradeName: values.trade_name,
    nameAr: textOrNull("name_ar"),
    strength: textOrNull("strength"),
    group: values.group,
    form: formOf(values.form),
    strengthMg: n("strength_mg"),
    strengthMl: n("strength_ml"),
    dropsPerMl: n("drops_per_ml"),
    dosePerKgDayMg: n("dose_per_kg_day_mg"),
    maxSingleDoseMg: n("max_single_dose_mg"),
    maxDailyDoseMg: n("max_daily_dose_mg"),
    fixedDose: textOrNull("fixed_dose"),
    timesPerDay: n("times_per_day") ?? 0,
    durationDays: n("duration_days"),
    usageNoteAr: textOrNull("usage_note_ar"),
  };
}

const FIELD_COLUMN: Record<string, Column> = {
  genericName: "generic_name",
  tradeName: "trade_name",
  nameAr: "name_ar",
  strength: "strength",
  group: "group",
  dropsPerMl: "drops_per_ml",
  timesPerDay: "times_per_day",
  durationDays: "duration_days",
  fixedDose: "fixed_dose",
  usageNoteAr: "usage_note_ar",
};

/** One row as an input, or the reason it is refused. */
function checkRow(values: Record<Column, string>): MedicineInput {
  const parsed = medicineInputSchema.safeParse(rowOf(values));
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0]!;
  const field = String(issue.path[0] ?? "");
  const column = FIELD_COLUMN[field] ?? null;
  if (issue.code === "custom") throw new RowProblem(issue.message as MedicineIssue, null);
  if (field === "genericName" || field === "tradeName") throw new RowProblem("MISSING_NAME", column);
  if (field === "timesPerDay" && !values.times_per_day) throw new RowProblem("MISSING_DOSE_RULE", column);
  if (field === "group") throw new RowProblem("MISSING_GROUP", column);
  if (issue.code === "too_big" && issue.origin === "string") throw new RowProblem("TOO_LONG", column);
  throw new RowProblem("BAD_NUMBER", column);
}

/** Parses the import file: each good row becomes an input, each bad row an error with its line number. */
export function parseMedicinesCsv(csv: string): { rows: MedicineInput[]; errors: RowError[] } {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = cells(lines[0] ?? "").map((h) => h.toLowerCase());
  if (MEDICINE_CSV_COLUMNS.some((c, i) => header[i] !== c)) {
    return { rows: [], errors: [{ line: 1, issue: "HEADER", column: null }] };
  }
  const rows: MedicineInput[] = [];
  const errors: RowError[] = [];
  const seen = new Set<string>();
  lines.slice(1).forEach((line, i) => {
    if (!line.trim()) return;
    const raw = cells(line);
    const values = Object.fromEntries(MEDICINE_CSV_COLUMNS.map((c, k) => [c, raw[k] ?? ""])) as Record<Column, string>;
    try {
      const row = checkRow(values);
      const key = `${row.tradeName.toLowerCase()}|${row.strength.toLowerCase()}`;
      if (seen.has(key)) throw new RowProblem("DUPLICATE_IN_FILE", "trade_name");
      seen.add(key);
      rows.push(row);
    } catch (err) {
      if (!(err instanceof RowProblem)) throw err;
      errors.push({ line: i + 2, issue: err.issue, column: err.column });
    }
  });
  return { rows, errors };
}
