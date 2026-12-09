// roles.md 9: after joining, a parent fills in the other parent's mobile number (or says it is not available).
// A parent with an account keeps her number on it; the receptionist reads both; other families never see them.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { codeResultSchema, parentPhonesSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const tokens: Record<string, string> = {};
let childId = 0;

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const phonesOf = async (who: string) =>
  parentPhonesSchema.parse(data(await call("GET", `/children/${childId}/parent-phones`, undefined, tokens[who])));

before(async () => {
  await seedClinic();
  tokens.reception = await signIn(call, "r@example.test");
  tokens.mona = await signIn(call, "+201000000101");
  const branchId = (await db().branch.findFirstOrThrow({ orderBy: { id: "asc" } })).id;
  const registered = await call(
    "POST",
    "/children",
    { nameAr: "تجربة", nameEn: null, birthDate: "2026-05-01", sex: "MALE", branchId, avatar: "bear", colour: "mint" },
    tokens.reception,
  );
  childId = (data(registered) as { id: number }).id;
  const invite = { phone: "0100 888 0001", name: "Demo Nadia", relationship: "MOTHER" };
  const sent = codeResultSchema.parse(
    data(await call("POST", `/children/${childId}/guardians`, invite, tokens.reception)),
  );
  const joined = await call("POST", "/auth/invites/accept", { token: sent.code, password: "a-good-password-1" });
  tokens.nadia = (data(joined) as { accessToken: string }).accessToken;
});

test("after joining, the mother's number comes from her account and the father's is missing", async () => {
  const { parents } = await phonesOf("nadia");
  assert.deepEqual(parents, [
    { relationship: "MOTHER", phone: "+201008880001", source: "GUARDIAN" },
    { relationship: "FATHER", phone: null, source: "MISSING" },
  ]);
});

test("she fills in the father's number; her own stays on her account", async () => {
  const path = `/children/${childId}/parent-phones`;
  const mother = { entries: [{ relationship: "MOTHER", phone: "0100 888 0009" }] };
  assert.equal((await call("PUT", path, mother, tokens.nadia)).status, 409);
  const bad = { entries: [{ relationship: "FATHER", phone: "12" }] };
  assert.equal((await call("PUT", path, bad, tokens.nadia)).status, 400);
  const father = { entries: [{ relationship: "FATHER", phone: "0111 222 3333" }] };
  assert.equal((await call("PUT", path, father, tokens.nadia)).status, 204);
  assert.deepEqual((await phonesOf("reception")).parents[1], {
    relationship: "FATHER",
    phone: "+201112223333",
    source: "ENTERED",
  });
  const none = { entries: [{ relationship: "FATHER", phone: null }] };
  assert.equal((await call("PUT", path, none, tokens.nadia)).status, 204);
  assert.equal((await phonesOf("nadia")).parents[1]?.source, "NOT_AVAILABLE");
});

test("another family cannot read or write them, and staff cannot write them", async () => {
  const path = `/children/${childId}/parent-phones`;
  assert.equal((await call("GET", path, undefined, tokens.mona)).status, 404);
  const father = { entries: [{ relationship: "FATHER", phone: "0111 222 3333" }] };
  assert.equal((await call("PUT", path, father, tokens.mona)).status, 404);
  assert.equal((await call("PUT", path, father, tokens.reception)).status, 403);
});
