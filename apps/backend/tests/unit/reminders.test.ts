import assert from "node:assert/strict";
import { test } from "node:test";
import { itemKey, pickReminders, reminderText } from "../../src/lib/reminders/pick.ts";
import { isReminderHour } from "../../src/lib/scheduler/jobs.ts";

const vaccine = {
  childId: 1,
  kind: "VACCINE" as const,
  overdue: false,
  vaccine: { productId: 4, name: "MMR", doseNumber: 2 },
};
const followUp = { childId: 1, kind: "FOLLOW_UP" as const, overdue: false, vaccine: null };

test("reminders cover three days ahead and two weeks overdue", () => {
  const items = ["2026-12-10", "2026-12-11", "2026-11-23", "2026-11-22"].map((on) => ({ ...vaccine, on }));
  assert.deepEqual(
    pickReminders(items, "2026-12-07").map((i) => i.on),
    ["2026-12-10", "2026-11-23"],
  );
});

test("each item has its own log key", () => {
  assert.equal(itemKey({ ...vaccine, on: "2026-12-10" }), "VACCINE:4:2");
  assert.equal(itemKey({ ...followUp, on: "2026-12-10" }), "FOLLOW_UP");
});

test("reminder words name the child, the vaccine and the date, in her language", () => {
  const en = reminderText("EN", "Ali", { ...vaccine, on: "2026-12-15" });
  assert.deepEqual(en, { title: "Reminder for Ali", body: "MMR (dose 2) is due on Tuesday 15 December." });
  const late = reminderText("EN", "Ali", { ...followUp, on: "2026-12-01", overdue: true });
  assert.match(late.body, /^Follow-up visit was due on .* Book a visit when you can\.$/);
  const ar = reminderText("AR", "علي", { ...vaccine, on: "2026-12-15" });
  assert.equal(ar.title, "تذكير لـعلي");
  assert.match(ar.body, /MMR/);
});

test("reminders go out between 9:00 and 21:00 Cairo time only", () => {
  assert.equal(isReminderHour(new Date("2026-12-07T06:59:00Z")), false); // 08:59 Cairo
  assert.equal(isReminderHour(new Date("2026-12-07T07:00:00Z")), true);
  assert.equal(isReminderHour(new Date("2026-12-07T18:59:00Z")), true);
  assert.equal(isReminderHour(new Date("2026-12-07T19:00:00Z")), false);
});
