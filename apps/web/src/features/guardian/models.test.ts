import assert from "node:assert/strict";
import { test } from "node:test";
import type { DueSoon, VaccineTimeline } from "@pedo/shared";
import { stageFor } from "./guide.ts";
import {
  ageText,
  bookingDays,
  monthsOld,
  nextUp,
  pathVisits,
  reportableDoses,
  reportDateOk,
  vaccinePath,
  whatsappUrl,
} from "./models.ts";

test("age reads in days, months until two, then years", () => {
  assert.deepEqual(ageText("2026-12-01", "2026-12-07"), { key: "home.ageDays", vars: { n: 6 } });
  assert.deepEqual(ageText("2026-11-07", "2026-12-07"), { key: "home.ageMonth" });
  assert.deepEqual(ageText("2025-06-07", "2026-12-07"), { key: "home.ageMonths", vars: { n: 18 } });
  assert.deepEqual(ageText("2024-12-07", "2026-12-07"), { key: "home.ageYears", vars: { y: 2 } });
  assert.deepEqual(ageText("2023-09-07", "2026-12-07"), { key: "home.ageYearsMonths", vars: { y: 3, m: 3 } });
});

const timeline: VaccineTimeline = {
  today: "2026-12-07",
  products: [
    {
      id: 1,
      name: "MMR",
      programme: "GOVERNMENT",
      parentNoteAr: "",
      parentNoteEn: "",
      diseases: [],
      doses: [
        { doseNumber: 1, status: "GIVEN", on: "2026-06-01", verified: true },
        { doseNumber: 2, status: "UPCOMING", on: "2027-06-01", overridden: false },
      ],
    },
    {
      id: 2,
      name: "Rota",
      programme: "PRIVATE",
      parentNoteAr: "",
      parentNoteEn: "",
      diseases: [],
      doses: [
        { doseNumber: 1, status: "GIVEN", on: "2026-02-01", verified: false },
        { doseNumber: 2, status: "OVERDUE", on: "2026-11-01", overridden: false },
        { doseNumber: 3, status: "SKIPPED", reason: "PAST_MAX_AGE" },
      ],
    },
  ],
};

test("the path puts given doses first, the overdue one next, skipped last, each with its own sticker", () => {
  const path = vaccinePath(timeline);
  assert.deepEqual(
    path.stops.map((s) => `${s.name}${s.doseNumber}:${s.dose.status}`),
    ["Rota1:GIVEN", "MMR1:GIVEN", "Rota2:OVERDUE", "MMR2:UPCOMING", "Rota3:SKIPPED"],
  );
  assert.equal(path.stickers, 2);
  assert.equal(path.next?.name, "Rota");
  assert.deepEqual(new Set(path.stops.map((s) => s.sticker)).size, 5);
});

test("doses on the same day share one stop on the drawn path", () => {
  const sameDay: VaccineTimeline = {
    ...timeline,
    products: timeline.products.map((p) => ({
      ...p,
      doses: p.doses.map((d) => (d.status === "GIVEN" ? { ...d, on: "2026-06-01" } : d)),
    })),
  };
  const { stops, next } = vaccinePath(sameDay);
  const visits = pathVisits(stops, next);
  assert.deepEqual(
    visits.map((v) => `${v.state}:${v.stops.map((s) => s.name + s.doseNumber).join("+")}`),
    ["done:MMR1+Rota1", "next:Rota2", "later:MMR2", "later:Rota3"],
  );
});

test("only the first open dose of each vaccine can be reported", () => {
  assert.deepEqual(reportableDoses(timeline), [
    { productId: 1, name: "MMR", doseNumber: 2 },
    { productId: 2, name: "Rota", doseNumber: 2 },
  ]);
});

test("a reported date lies between birth and today", () => {
  assert.equal(reportDateOk("2026-12-07", "2026-01-01", "2026-12-07"), true);
  assert.equal(reportDateOk("2026-12-08", "2026-01-01", "2026-12-07"), false);
  assert.equal(reportDateOk("2025-12-31", "2026-01-01", "2026-12-07"), false);
  assert.equal(reportDateOk("", "2026-01-01", "2026-12-07"), false);
});

test("next up prefers overdue, then the soonest, for the chosen child only", () => {
  const due: DueSoon = {
    today: "2026-12-07",
    items: [
      { childId: 1, kind: "FOLLOW_UP", on: "2026-12-08", overdue: false, vaccine: null },
      {
        childId: 1,
        kind: "VACCINE",
        on: "2026-12-01",
        overdue: true,
        vaccine: { productId: 2, name: "Rota", doseNumber: 2 },
      },
      { childId: 2, kind: "VACCINE", on: "2026-11-01", overdue: true, vaccine: null },
    ],
  };
  assert.equal(nextUp(due, 1)?.kind, "VACCINE");
  assert.equal(nextUp(due, 3), null);
});

test("booking offers seven days and builds a WhatsApp link with digits only", () => {
  assert.deepEqual(bookingDays("2026-12-30").slice(0, 3), ["2026-12-30", "2026-12-31", "2027-01-01"]);
  assert.equal(whatsappUrl("+20 100 000 0000", "Hi & bye"), "https://wa.me/201000000000?text=Hi%20%26%20bye");
});

test("the guide opens on the child's stage", () => {
  assert.equal(stageFor(monthsOld("2026-05-07", "2026-12-07")).id, "7-9m");
  assert.equal(stageFor(0).id, "newborn");
  assert.equal(stageFor(5).id, "4-6m");
  assert.equal(stageFor(12).id, "1-2y");
  assert.equal(stageFor(100).id, "5y+");
});
