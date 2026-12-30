// A prescription line as the doctor edits it, and what it becomes (docs/rules/medicines.md 10-14). Pure, so the
// rules are tested apart from the screen.
import {
  doseUnitOf,
  mgOfAmount,
  suggestDose,
  type DocumentRequest,
  type DoseLine,
  type DoseSuggestion,
  type DurationKind,
  type Medicine,
  type VisitDocuments,
} from "@pedo/shared";
import { lineWarnings, type LineWarning } from "./models.ts";

export type Line = {
  key: number;
  medicine: Medicine | null;
  timesPerDay: number;
  durationKind: DurationKind;
  /** Typed text; a whole number of days when the kind is DAYS. */
  durationDays: string;
  /** Typed text, in the medicine's unit (ml, drops, tablets, suppositories). */
  amount: string;
  /** The doctor confirmed the calculated amount, or typed his own (medicines.md 15). */
  confirmed: boolean;
  /** Extra instructions, starting with the medicine's Arabic usage note. */
  instructions: string;
  ackMax: boolean;
  ackAllergy: boolean;
};

type Item = VisitDocuments["documents"][number]["items"][number];
type ItemRequest = Extract<DocumentRequest, { kind: "PRESCRIPTION" }>["items"][number];

let nextKey = 1;

export function blankLine(): Line {
  return {
    key: nextKey++,
    medicine: null,
    timesPerDay: 3,
    durationKind: "DAYS",
    durationDays: "",
    amount: "",
    confirmed: false,
    instructions: "",
    ackMax: false,
    ackAllergy: false,
  };
}

/** The calculated amount in the box, waiting for the doctor to confirm it; empty when nothing can be calculated. */
function withCalculated(line: Line, ctx: VisitDocuments): Line {
  const s = suggestionOf(line, ctx);
  return { ...line, amount: s?.status === "SUGGESTED" ? String(s.amount) : "", confirmed: false };
}

/** The amount the doctor typed counts as confirmed; emptying the box does not. */
export function withAmount(line: Line, amount: string): Line {
  return { ...line, amount, confirmed: amount.trim() !== "" };
}

/** Other times a day change the calculated amount, so it is worked out again; an amount he typed himself stays. */
export function withTimes(line: Line, timesPerDay: number, ctx: VisitDocuments): Line {
  const s = suggestionOf(line, ctx);
  const calculated = s?.status === "SUGGESTED" && numberOf(line.amount) === s.amount;
  const next = { ...line, timesPerDay };
  return calculated ? withCalculated(next, ctx) : next;
}

/** Whether the box holds a calculated amount nobody has confirmed yet. */
export function needsConfirm(line: Line): boolean {
  return line.amount !== "" && !line.confirmed;
}

/**
 * A new line for the picked medicine: times, duration and usage note start from its defaults (medicines.md 14), and
 * the dose box holds the calculated amount to confirm (medicines.md 15).
 */
export function lineFor(m: Medicine, ctx: VisitDocuments, line: Line = blankLine()): Line {
  const picked: Line = {
    ...line,
    medicine: m,
    timesPerDay: m.timesPerDay ?? 3,
    durationKind: "DAYS",
    durationDays: m.durationDays === null ? "" : String(m.durationDays),
    instructions: m.usageNoteAr ?? "",
    ackMax: false,
    ackAllergy: false,
  };
  return withCalculated(picked, ctx);
}

/** An existing line, back in the form. Lines from before 2026-12-12 keep their text as the instructions. */
export function lineOf(item: Item, medicines: Medicine[]): Line {
  return {
    ...blankLine(),
    medicine: medicines.find((m) => m.id === item.medicineId) ?? null,
    timesPerDay: item.dosesPerDay ?? 3,
    durationKind: item.durationKind ?? "DAYS",
    durationDays: item.durationDays === null ? "" : String(item.durationDays),
    amount: item.doseAmount === null ? "" : String(item.doseAmount),
    confirmed: true,
    instructions: item.instructions,
    ackMax: item.maxDoseAcknowledged,
    ackAllergy: item.allergyAcknowledged,
  };
}

const ARABIC_DIGITS = /[٠-٩]/g;

/** A typed number, reading Arabic-Indic digits and a decimal comma; null when empty or not a number. */
export function numberOf(text: string): number | null {
  const plain = text
    .trim()
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/, ".");
  if (!plain) return null;
  const n = Number(plain);
  return Number.isFinite(n) ? n : null;
}

/** The weight-based suggestion for the line with its calculation (medicines.md 3, 5, 10, 11). */
export function suggestionOf(line: Line, ctx: VisitDocuments): DoseSuggestion | null {
  const m = line.medicine;
  if (!m?.form) return null;
  return suggestDose({
    medicine: { ...m, form: m.form },
    weight: ctx.weight,
    today: ctx.today,
    timesPerDay: line.timesPerDay,
  });
}

/** The mg one dose gives, from the typed amount and the strength. */
export function doseMgOf(line: Line): number | null {
  const m = line.medicine;
  const amount = numberOf(line.amount);
  if (!m?.form || amount === null || amount <= 0) return null;
  return mgOfAmount({ ...m, form: m.form }, amount);
}

export function warningsOf(line: Line, ctx: VisitDocuments): LineWarning[] {
  return line.medicine ? lineWarnings(line.medicine, doseMgOf(line), line.timesPerDay, ctx.medicineAllergies) : [];
}

/** What the app prints for the line, or null while the amount or the days are not filled in. */
export function doseLineOf(line: Line): DoseLine | null {
  const m = line.medicine;
  if (!m?.form) return null;
  const unit = doseUnitOf(m.form);
  const amount = numberOf(line.amount);
  const days = numberOf(line.durationDays);
  if (unit !== null && !(amount !== null && amount > 0)) return null;
  if (line.durationKind === "DAYS" && !(days !== null && Number.isInteger(days) && days >= 1 && days <= 365)) {
    return null;
  }
  return {
    amount: unit === null ? null : amount,
    unit,
    fixedDose: unit === null ? m.fixedDose : null,
    timesPerDay: line.timesPerDay,
    durationKind: line.durationKind,
    durationDays: line.durationKind === "DAYS" ? days : null,
  };
}

/** What still stops a line from being saved, in the order the form shows it. */
type Missing = "MEDICINE" | "MEDICINE_DETAILS" | "AMOUNT" | "CONFIRM" | "DAYS" | "ACK_ALLERGY" | "ACK_MAX";

/** A line nobody has filled in: it is left out of the prescription instead of stopping it. */
export function isUntouched(line: Line): boolean {
  return line.medicine === null && line.amount === "" && line.instructions === "";
}

function missingDose(line: Line): Missing[] {
  const m = line.medicine!;
  const amount = numberOf(line.amount);
  const days = numberOf(line.durationDays);
  const out: Missing[] = [];
  if (doseUnitOf(m.form!) !== null) {
    if (amount === null || amount <= 0 || amount > 1000) out.push("AMOUNT");
    else if (doseMgOf(line) === null) out.push("MEDICINE_DETAILS");
    else if (needsConfirm(line)) out.push("CONFIRM");
  }
  if (line.durationKind === "DAYS" && !(days !== null && Number.isInteger(days) && days >= 1 && days <= 365)) {
    out.push("DAYS");
  }
  return out;
}

export function missingOf(line: Line, ctx: VisitDocuments): Missing[] {
  if (!line.medicine) return ["MEDICINE"];
  if (!line.medicine.form) return ["MEDICINE_DETAILS"];
  const out = missingDose(line);
  const w = warningsOf(line, ctx);
  if (w.some((x) => x.kind === "ALLERGY") && !line.ackAllergy) out.push("ACK_ALLERGY");
  if (w.some((x) => x.kind !== "ALLERGY") && !line.ackMax) out.push("ACK_MAX");
  return out;
}

/** The line as a request, or null while something is missing. */
export function itemRequestOf(line: Line, ctx: VisitDocuments): ItemRequest | null {
  if (missingOf(line, ctx).length > 0) return null;
  const dose = doseLineOf(line);
  if (!line.medicine || !dose) return null;
  const s = suggestionOf(line, ctx);
  return {
    medicineId: line.medicine.id,
    doseAmount: dose.amount,
    suggestedDoseMg: s?.status === "SUGGESTED" ? s.doseMg : null,
    dosesPerDay: line.timesPerDay,
    durationKind: line.durationKind,
    durationDays: dose.durationDays,
    instructions: line.instructions.trim(),
    acknowledgeMaxDose: line.ackMax,
    acknowledgeAllergy: line.ackAllergy,
  };
}

/** Moves the line at `from` one place up (-1) or down (+1). */
export function moveLine(lines: Line[], from: number, by: -1 | 1): Line[] {
  const to = from + by;
  if (to < 0 || to >= lines.length) return lines;
  const out = [...lines];
  [out[from], out[to]] = [out[to]!, out[from]!];
  return out;
}
