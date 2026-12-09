// The doctor's own medicines list (docs/rules/medicines.md 2): contracts and the one-time spreadsheet import.
import { z } from "zod";

const mg = z.number().positive().max(100_000).nullable();
const text = (max: number) => z.string().trim().min(1).max(max);

const medicineSchema = z.object({
  id: z.number(),
  genericName: z.string(),
  tradeName: z.string(),
  strength: z.string(),
  group: z.string(),
  dosePerKgMg: z.number().nullable(),
  maxSingleDoseMg: z.number().nullable(),
  maxDailyDoseMg: z.number().nullable(),
});

export const medicineListSchema = z.object({ medicines: z.array(medicineSchema), groups: z.array(z.string()) });

export const medicineInputSchema = z.object({
  genericName: text(100),
  /** As written on the box; never translated (visits.md 9). */
  tradeName: text(100),
  strength: text(60),
  group: text(60),
  dosePerKgMg: mg,
  maxSingleDoseMg: mg,
  maxDailyDoseMg: mg,
});

export const importRequestSchema = z.object({ csv: z.string().min(1).max(90_000) });

export const importResultSchema = z.object({
  created: z.number(),
  updated: z.number(),
  errors: z.array(z.object({ line: z.number(), message: z.string() })),
});

/** The spreadsheet columns, in order. Save the sheet as CSV (UTF-8) with this header row. */
export const MEDICINE_CSV_COLUMNS = [
  "generic_name",
  "trade_name",
  "strength",
  "group",
  "dose_per_kg_mg",
  "max_single_dose_mg",
  "max_daily_dose_mg",
] as const;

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

const numberOrNull = (raw: string) => (raw === "" ? null : Number(raw.replace(",", ".")));

export type MedicineInput = z.infer<typeof medicineInputSchema>;

/** Parses the import file: each good row becomes an input, each bad row an error with its line number. */
export function parseMedicinesCsv(csv: string): { rows: MedicineInput[]; errors: { line: number; message: string }[] } {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = cells(lines[0] ?? "").map((h) => h.toLowerCase());
  if (MEDICINE_CSV_COLUMNS.some((c, i) => header[i] !== c)) {
    return { rows: [], errors: [{ line: 1, message: `The first row must be: ${MEDICINE_CSV_COLUMNS.join(",")}` }] };
  }
  const rows: MedicineInput[] = [];
  const errors: { line: number; message: string }[] = [];
  lines.slice(1).forEach((line, i) => {
    if (!line.trim()) return;
    const [genericName, tradeName, strength, group, perKg = "", single = "", daily = ""] = cells(line);
    const parsed = medicineInputSchema.safeParse({
      genericName,
      tradeName,
      strength,
      group,
      dosePerKgMg: numberOrNull(perKg),
      maxSingleDoseMg: numberOrNull(single),
      maxDailyDoseMg: numberOrNull(daily),
    });
    if (parsed.success) rows.push(parsed.data);
    else {
      const issue = parsed.error.issues[0];
      errors.push({ line: i + 2, message: `${issue?.path.join(".") ?? ""}: ${issue?.message ?? "invalid"}` });
    }
  });
  return { rows, errors };
}

export type Medicine = z.infer<typeof medicineSchema>;
export type MedicineList = z.infer<typeof medicineListSchema>;
export type ImportResult = z.infer<typeof importResultSchema>;
