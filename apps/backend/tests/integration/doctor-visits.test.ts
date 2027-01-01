// Plan B2: the visit screen. Marking, weight, follow-up only on a paid visit, comments with revisions, the 24-hour
// lock, corrections, and doctor-only comments never reaching guardians (visits.md 3-5, finance.md 1).
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { addDays, childVisitsSchema, sharedVisitsSchema, visitDetailSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
let ids: Record<string, number> = {};
let visitId = 0;

before(async () => {
  ids = await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.mona = await signIn(call, "+201000000101");
  const queued = await db().visit.findFirstOrThrow({ where: { childId: ids.Ali, kind: null } });
  visitId = queued.id;
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const as = (who: string) => ({
  get: (path: string) => call("GET", path, undefined, tokens[who]),
  post: (path: string, body: unknown) => call("POST", path, body, tokens[who]),
  patch: (path: string, body: unknown) => call("PATCH", path, body, tokens[who]),
});
const detail = async () => visitDetailSchema.parse(data(await as("doctor").get(`/visits/${visitId}`)));
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

test("the doctor opens today's visit with the last weight and last paid visit", async () => {
  const v = await detail();
  assert.equal(v.kind, null);
  assert.equal(v.editable, true);
  assert.ok(v.lastWeight, "Ali was weighed before");
  assert.ok(v.lastPaidVisitOn);
  const list = childVisitsSchema.parse(data(await as("doctor").get(`/children/${ids.Ali}/visits`)));
  assert.equal(list.visits[0]!.id, visitId, "newest first");
  assert.equal((await as("reception").get(`/visits/${visitId}`)).status, 403);
  assert.equal((await as("mona").get(`/visits/${visitId}`)).status, 403);
});

test("a follow-up date only on a paid visit, after the visit day", async () => {
  const me = as("doctor");
  const tomorrow = addDays(clinicToday(), 1);
  assert.equal((await me.patch(`/visits/${visitId}`, { followUpOn: tomorrow })).status, 400, "not marked yet");
  assert.equal((await me.patch(`/visits/${visitId}`, { kind: "NEW", weightGrams: 9400 })).status, 204);
  assert.equal((await me.patch(`/visits/${visitId}`, { followUpOn: clinicToday() })).status, 400, "same day");
  assert.equal((await me.patch(`/visits/${visitId}`, { followUpOn: addDays(clinicToday(), 7) })).status, 204);
  const v = await detail();
  assert.equal(v.kind, "NEW");
  assert.equal(v.weightGrams, 9400);
  assert.equal(v.followUpOn, addDays(clinicToday(), 7));

  // A follow-up inside the free window of the paid visit before it cannot set another follow-up (no chaining).
  await db().visit.update({ where: { id: visitId }, data: { followUpOn: null, kind: null } });
  const paidDay = v.lastPaidVisitOn!;
  const freeWindow = Date.parse(clinicToday()) - Date.parse(paidDay) <= 14 * 86_400_000;
  const res = await me.patch(`/visits/${visitId}`, { kind: "FOLLOW_UP", followUpOn: tomorrow });
  assert.equal(res.status, freeWindow ? 400 : 204);
  await db().visit.update({ where: { id: visitId }, data: { followUpOn: null, kind: "NEW" } });
});

test("the follow-up date is optional: a paid visit without one is saved and finished (DR-89)", async () => {
  const me = as("doctor");
  await db().visit.update({ where: { id: visitId }, data: { kind: "NEW", followUpOn: null, finishedAt: null } });
  assert.equal((await me.patch(`/visits/${visitId}`, { weightGrams: 9400 })).status, 204);
  assert.equal((await me.post(`/visits/${visitId}/finish`, {})).status, 204);
  const v = await detail();
  assert.deepEqual([v.finished, v.followUpOn], [true, null]);
  await db().visit.update({ where: { id: visitId }, data: { finishedAt: null } });
});

test("comments: edit keeps revisions, share one way, lock after 24 hours, then correct", async () => {
  const me = as("doctor");
  const created = await me.post(`/visits/${visitId}/comments`, { body: "Doctor note", visibility: "DOCTOR_ONLY" });
  assert.equal(created.status, 201);
  const id = (data(created) as { id: number }).id;
  assert.equal((await me.patch(`/comments/${id}`, { body: "Doctor note, edited" })).status, 204);
  assert.equal((await me.patch(`/comments/${id}`, { visibility: "SHARED" })).status, 204);
  assert.equal((await me.patch(`/comments/${id}`, { visibility: "DOCTOR_ONLY" })).status, 409, "never back");
  let c = (await detail()).comments.find((x) => x.id === id)!;
  assert.equal(c.revisions, 2);
  assert.equal(c.visibility, "SHARED");

  const secret = (
    data(await me.post(`/visits/${visitId}/comments`, { body: "Private", visibility: "DOCTOR_ONLY" })) as {
      id: number;
    }
  ).id;
  const shared = sharedVisitsSchema.parse(data(await as("mona").get(`/children/${ids.Ali}/shared-visits`)));
  const bodies = shared.visits.flatMap((v) => v.comments.map((x) => x.body));
  assert.ok(bodies.includes("Doctor note, edited"));
  assert.ok(!bodies.includes("Private"), "doctor-only never reaches guardians");

  await db().visitComment.update({ where: { id: secret }, data: { createdAt: hoursAgo(25) } });
  assert.equal((await me.patch(`/comments/${secret}`, { body: "Changed" })).status, 409, "locked");
  c = (await detail()).comments.find((x) => x.id === secret)!;
  assert.equal(c.editable, false);
  const fix = await me.post(`/visits/${visitId}/comments`, {
    body: "Fix",
    visibility: "DOCTOR_ONLY",
    correctsId: secret,
  });
  assert.equal(fix.status, 201);
  const other = await db().visit.findFirstOrThrow({ where: { id: { not: visitId } } });
  const wrong = await me.post(`/visits/${other.id}/comments`, { body: "x", visibility: "SHARED", correctsId: secret });
  assert.equal(wrong.status, 404, "a correction stays on its own visit");
  assert.equal(
    (await as("reception").post(`/visits/${visitId}/comments`, { body: "x", visibility: "SHARED" })).status,
    403,
  );
});

const history = async () =>
  childVisitsSchema
    .parse(data(await as("doctor").get(`/children/${ids.Ali}/visits`)))
    .visits.find((v) => v.id === visitId)!;

test("the diagnosis is saved, cleared and kept from the desk and the family (DR-80)", async () => {
  const me = as("doctor");
  assert.equal((await me.patch(`/visits/${visitId}`, { diagnosis: "  Acute otitis media " })).status, 204);
  assert.equal((await detail()).diagnosis, "Acute otitis media");
  assert.equal((await me.patch(`/visits/${visitId}`, { diagnosis: "x".repeat(501) })).status, 400);
  assert.equal((await as("reception").patch(`/visits/${visitId}`, { diagnosis: "x" })).status, 403);
  const early = await me.post(`/visits/${visitId}/diagnosis-corrections`, { body: "x" });
  assert.equal(early.status, 409, "still editable");
  for (const [who, path] of [
    ["reception", "/desk"],
    ["reception", `/children/${ids.Ali}`],
    ["mona", `/children/${ids.Ali}`],
    ["mona", `/children/${ids.Ali}/shared-visits`],
  ] as const) {
    const res = await as(who).get(path);
    assert.equal(res.status, 200, path);
    assert.ok(!JSON.stringify(res.body).includes("otitis"), `${who} ${path}`);
  }
  assert.equal((await as("reception").get(`/children/${ids.Ali}/visits`)).status, 403);
});

test("the history shows the diagnosis and only the medicines that were not replaced (DR-81)", async () => {
  const med = await db().medicine.findFirstOrThrow({ where: { tradeName: "Demo-Amox" } });
  const authorId = (await db().user.findUniqueOrThrow({ where: { email: "d@example.test" } })).id;
  const doc = (doseAmount: number, replacesId?: number) =>
    db().document.create({
      data: {
        ...{ visitId, authorId, kind: "PRESCRIPTION" as const, language: "AR" as const, replacesId },
        items: {
          create: [
            {
              ...{ position: 1, medicineId: med.id, doseMg: 250, doseAmount, doseUnit: "ML" as const },
              ...{ dosesPerDay: 2, durationKind: "DAYS" as const, durationDays: 7, instructions: "" },
            },
          ],
        },
      },
    });
  const old = await doc(5);
  await doc(6, old.id);
  const v = await history();
  assert.deepEqual([v.diagnosis, v.diagnosisCorrected], ["Acute otitis media", false]);
  assert.deepEqual(
    v.medicines.map((m) => [m.tradeName, m.dose?.amount, m.dose?.timesPerDay]),
    [["Demo-Amox", 6, 2]],
  );
});

test("a visit is locked 24 hours after it opened", async () => {
  await db().visit.update({ where: { id: visitId }, data: { openedAt: hoursAgo(25) } });
  assert.equal((await as("doctor").patch(`/visits/${visitId}`, { weightGrams: 9500 })).status, 409);
  assert.equal((await detail()).editable, false);
  assert.equal((await as("doctor").patch(`/visits/${visitId}`, { diagnosis: "Late" })).status, 409);
  const fix = { body: "Viral ear infection" };
  assert.equal((await as("reception").post(`/visits/${visitId}/diagnosis-corrections`, fix)).status, 403);
  assert.equal((await as("doctor").post(`/visits/${visitId}/diagnosis-corrections`, fix)).status, 201);
  const v = await detail();
  assert.deepEqual([v.diagnosis, v.diagnosisCorrections[0]?.body], ["Acute otitis media", "Viral ear infection"]);
  const h = await history();
  assert.deepEqual([h.diagnosis, h.diagnosisCorrected], ["Viral ear infection", true]);
});
