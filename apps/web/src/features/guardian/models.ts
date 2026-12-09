// Pure screen models for the guardian app (plan A). No React, no fetch: tested with node --test.
import { addDays, ageOn, type DueSoon, type VaccineTimeline } from "@pedo/shared";
import type { MessageKey } from "../../i18n/messages.ts";

type Text = { key: MessageKey; vars?: Record<string, string | number> };

/** Completed months since birth, for the guide stage. */
export function monthsOld(birthDate: string, today: string): number {
  const age = ageOn(birthDate, today);
  return age.years * 12 + age.months;
}

/** Age from the birth date and the server's today (medicines.md 4). Months until two, as parents count. */
export function ageText(birthDate: string, today: string): Text {
  const age = ageOn(birthDate, today);
  const months = age.years * 12 + age.months;
  if (months === 0) return { key: "home.ageDays", vars: { n: age.totalDays } };
  if (months === 1) return { key: "home.ageMonth" };
  if (months < 24) return { key: "home.ageMonths", vars: { n: months } };
  if (age.months === 0)
    return age.years === 1 ? { key: "home.ageYear" } : { key: "home.ageYears", vars: { y: age.years } };
  return { key: "home.ageYearsMonths", vars: { y: age.years, m: age.months } };
}

type Product = VaccineTimeline["products"][number];
type Dose = Product["doses"][number];

export type Stop = {
  productId: number;
  name: string;
  programme: Product["programme"];
  doseNumber: number;
  dose: Dose;
  /** The clinic's note for parents about this vaccine (vaccinations.md 3). */
  note: { ar: string; en: string };
  /** Picks the sticker shape: every stop on the path gets a different one (ui.md 5). */
  sticker: number;
};

function order(d: Dose): [number, string] {
  if (d.status === "GIVEN") return [0, d.on];
  if (d.status === "SKIPPED") return [2, ""];
  return [1, d.on];
}

/** The sticker path: given doses first (oldest first), then planned ones by date, then skipped ones. */
export function vaccinePath(timeline: VaccineTimeline): { stops: Stop[]; stickers: number; next: Stop | null } {
  const raw = timeline.products.flatMap((p) =>
    p.doses.map((dose) => ({
      productId: p.id,
      name: p.name,
      programme: p.programme,
      doseNumber: dose.doseNumber,
      dose,
      note: { ar: p.parentNoteAr, en: p.parentNoteEn },
    })),
  );
  raw.sort((a, b) => {
    const [ga, da] = order(a.dose);
    const [gb, db] = order(b.dose);
    return ga - gb || da.localeCompare(db) || a.name.localeCompare(b.name) || a.doseNumber - b.doseNumber;
  });
  const stops = raw.map((s, i) => ({ ...s, sticker: i }));
  const planned = stops.filter((s) => s.dose.status === "DUE" || s.dose.status === "OVERDUE");
  const next = planned[0] ?? stops.find((s) => s.dose.status === "UPCOMING") ?? null;
  return { stops, stickers: stops.filter((s) => s.dose.status === "GIVEN").length, next };
}

/** Doses a guardian may report: the first dose not yet given of each vaccine (vaccinations.md 8). */
export function reportableDoses(timeline: VaccineTimeline): { productId: number; name: string; doseNumber: number }[] {
  return timeline.products.flatMap((p) => {
    const first = p.doses.find((d) => d.status !== "GIVEN" && d.status !== "SKIPPED");
    return first ? [{ productId: p.id, name: p.name, doseNumber: first.doseNumber }] : [];
  });
}

/** A reported date must be a real day between the birth date and today. */
export function reportDateOk(givenOn: string, birthDate: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(givenOn) && givenOn >= birthDate && givenOn <= today;
}

/** What "Next up" shows for one child: overdue first, then the soonest. */
export function nextUp(dueSoon: DueSoon, childId: number): DueSoon["items"][number] | null {
  const mine = dueSoon.items.filter((i) => i.childId === childId);
  mine.sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.on.localeCompare(b.on));
  return mine[0] ?? null;
}

export const BOOKING_REASONS = [
  "book.reasonCheck",
  "book.reasonVaccine",
  "book.reasonSick",
  "book.reasonFollowUp",
] as const;

/** The next seven days from the server's today, offered as the preferred day (ui.md 7). */
export function bookingDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i));
}

/** WhatsApp click-to-chat to the child's branch with a prefilled message (no paid API: vaccinations.md 7). */
export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/** One stop on the drawn path: the doses given or planned on the same day, as one visit (E-Vaccines mock-up). */
export type PathVisit = { stops: Stop[]; on: string; state: "done" | "next" | "later" };

export function pathVisits(stops: Stop[], next: Stop | null): PathVisit[] {
  const visits: PathVisit[] = [];
  for (const stop of stops) {
    const on = "on" in stop.dose ? stop.dose.on : "";
    const state = stop.dose.status === "GIVEN" ? "done" : stop === next ? "next" : "later";
    const last = visits.at(-1);
    const sameDay = last && on !== "" && last.on === on;
    if (last && sameDay && (last.state === state || (last.state === "next" && state === "later"))) {
      last.stops.push(stop);
    } else {
      visits.push({ stops: [stop], on, state });
    }
  }
  return visits;
}
