// Plan B1: the doctor's queue, child search and the medical profile he writes. Guardians and the receptionist
// may not write it, and nobody outside the doctor sees the queue.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { childProfileSchema, medicineListSchema, myChildrenSchema, queueSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
let ids: Record<string, number> = {};

before(async () => {
  ids = await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  tokens.mona = await signIn(call, "+201000000101");
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const as = (who: string) => ({
  get: (path: string) => call("GET", path, undefined, tokens[who]),
  post: (path: string, body: unknown) => call("POST", path, body, tokens[who]),
  del: (path: string) => call("DELETE", path, undefined, tokens[who]),
});

test("the doctor sees today's queue across branches, oldest first, with allergy counts", async () => {
  const res = await as("doctor").get("/queue");
  assert.equal(res.status, 200);
  const queue = queueSchema.parse(data(res));
  assert.equal(queue.visits.length, 3);
  const times = queue.visits.map((v) => v.openedAt);
  assert.deepEqual(times, [...times].sort());
  assert.ok(new Set(queue.visits.map((v) => v.branch.id)).size >= 2, "more than one branch");
  for (const who of ["reception", "mona"]) assert.equal((await as(who).get("/queue")).status, 403, who);
});

test("staff search children by name or a guardian's mobile; a guardian's search changes nothing", async () => {
  const byName = myChildrenSchema.parse(data(await as("doctor").get("/children?q=ali")));
  assert.ok(byName.children.some((c) => c.id === ids.Ali));
  const byPhone = myChildrenSchema.parse(data(await as("doctor").get("/children?q=0100%20000%200101")));
  assert.deepEqual(new Set(byPhone.children.map((c) => c.id)), new Set([ids.Ali, ids.Salma]));
  const mona = myChildrenSchema.parse(data(await as("mona").get("/children?q=nour")));
  assert.ok(mona.children.every((c) => c.id !== ids.Nour));
});

test("the doctor adds and removes allergies and chronic conditions; duplicates conflict", async () => {
  const me = as("doctor");
  const child = ids.Ali!;
  const meds = medicineListSchema.parse(data(await me.get("/medicines?list=active&q=a"))).medicines;
  assert.ok(meds.length > 0);
  const med = await me.post(`/children/${child}/allergies`, { kind: "MEDICINE", medicineId: meds[0]!.id });
  assert.equal(med.status, 201);
  assert.equal(
    (await me.post(`/children/${child}/allergies`, { kind: "MEDICINE", medicineId: meds[0]!.id })).status,
    409,
  );
  assert.equal((await me.post(`/children/${child}/allergies`, { kind: "FOOD", foodCode: "egg" })).status, 201);
  assert.equal((await me.post(`/children/${child}/allergies`, { kind: "OTHER_FOOD", otherFood: "Kiwi" })).status, 201);
  assert.equal((await me.post(`/children/${child}/allergies`, { kind: "OTHER_FOOD", otherFood: "kiwi" })).status, 409);
  const chronic = await me.post(`/children/${child}/chronic`, { name: "Bronchial asthma" });
  assert.equal(chronic.status, 201);

  const profile = childProfileSchema.parse(data(await me.get(`/children/${child}`)));
  assert.ok(profile.allergies!.some((a) => a.foodCode === "egg"));
  assert.ok(profile.allergies!.some((a) => a.otherFood === "Kiwi"));
  assert.ok(profile.chronic!.some((c) => c.name === "Bronchial asthma"));
  const row = await db().allergy.findFirstOrThrow({ where: { childId: child, foodCode: "egg" } });
  assert.ok(row.createdById, "who added it is kept");

  const allergyId = (data(med) as { id: number }).id;
  assert.equal((await me.del(`/children/${child}/allergies/${allergyId}`)).status, 204);
  assert.equal((await me.del(`/children/${child}/allergies/${allergyId}`)).status, 404);
  const chronicId = (data(chronic) as { id: number }).id;
  assert.equal((await me.del(`/children/${ids.Nour}/chronic/${chronicId}`)).status, 404, "another child's row");
  assert.equal((await me.del(`/children/${child}/chronic/${chronicId}`)).status, 204);
});

test("guardians and the receptionist cannot write the medical profile", async () => {
  for (const who of ["mona", "reception"]) {
    const res = await as(who).post(`/children/${ids.Ali}/chronic`, { name: "Anything" });
    assert.equal(res.status, 403, who);
  }
  assert.equal((await as("doctor").post(`/children/999999/chronic`, { name: "X" })).status, 404);
  assert.equal(
    (await as("doctor").post(`/children/${ids.Ali}/allergies`, { kind: "FOOD", foodCode: "x" })).status,
    400,
  );
});
