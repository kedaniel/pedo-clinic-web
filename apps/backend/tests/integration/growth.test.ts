// growth.md: the doctor records length and head circumference beside weight at a visit; the child's growth rows
// reach the doctor and the child's own guardians, never another family or the receptionist.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { growthSchema } from "@pedo/shared";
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
  visitId = (await db().visit.findFirstOrThrow({ where: { childId: ids.Ali, kind: null } })).id;
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;

test("the doctor records length and head circumference; impossible values are refused", async () => {
  const path = `/visits/${visitId}`;
  assert.equal((await call("PATCH", path, { heightMm: 100 }, tokens.doctor)).status, 400);
  assert.equal((await call("PATCH", path, { headMm: 900 }, tokens.doctor)).status, 400);
  const body = { weightGrams: 9400, heightMm: 742, headMm: 455 };
  assert.equal((await call("PATCH", path, body, tokens.doctor)).status, 204);
  assert.equal((await call("PATCH", path, { headMm: 456 }, tokens.mona)).status, 403);
});

test("the growth rows reach the doctor and the child's mother, in date order", async () => {
  const path = `/children/${ids.Ali}/growth`;
  const forDoctor = growthSchema.parse(data(await call("GET", path, undefined, tokens.doctor)));
  const today = forDoctor.measurements.at(-1);
  assert.deepEqual(today, { on: clinicToday(), weightGrams: 9400, heightMm: 742, headMm: 455 });
  const days = forDoctor.measurements.map((m) => m.on);
  assert.deepEqual(days, [...days].sort(), "oldest first");
  const forMona = growthSchema.parse(data(await call("GET", path, undefined, tokens.mona)));
  assert.deepEqual(forMona, forDoctor);
});

test("another family and the receptionist cannot read it", async () => {
  assert.equal((await call("GET", `/children/${ids.Nour}/growth`, undefined, tokens.mona)).status, 404);
  assert.equal((await call("GET", `/children/${ids.Ali}/growth`, undefined, tokens.reception)).status, 403);
});
