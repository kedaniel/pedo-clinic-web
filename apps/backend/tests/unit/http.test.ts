import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import type { Request } from "express";
import { z } from "zod";
import { createApp } from "../../src/app.ts";
import { ApiError } from "../../src/lib/http/api-error.ts";
import { idParam, pageOf, parseOr400 } from "../../src/lib/http/helpers.ts";

let base = "";
let close: () => void = () => {};

before(async () => {
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => server.close();
});
after(() => close());

test("idParam accepts positive integers and refuses the rest", () => {
  assert.equal(idParam({ params: { id: "7" } } as unknown as Request), 7);
  for (const bad of ["0", "-1", "1.5", "abc", ""]) {
    assert.throws(() => idParam({ params: { id: bad } } as unknown as Request), ApiError);
  }
});

test("parseOr400 names the failing field", () => {
  assert.throws(
    () => parseOr400(z.object({ age: z.number() }), { age: "x" }),
    (err: unknown) => err instanceof ApiError && err.code === "VALIDATION_FAILED" && err.message.startsWith("age:"),
  );
});

test("pageOf caps the page size", () => {
  assert.deepEqual(pageOf({ page: "3", pageSize: "10" }), { skip: 20, take: 10 });
  assert.deepEqual(pageOf({ pageSize: "5000" }), { skip: 0, take: 100 });
  assert.deepEqual(pageOf({}), { skip: 0, take: 20 });
});

test("unknown routes answer 404 in the error envelope", async () => {
  const res = await fetch(`${base}/nope`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: { code: "NOT_FOUND", message: "Route not found." } });
});

test("malformed JSON answers 400 in the error envelope", async () => {
  const res = await fetch(`${base}/auth/logout`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{oops",
  });
  assert.equal(res.status, 400);
  assert.equal(((await res.json()) as { error: { code: string } }).error.code, "BAD_REQUEST");
});

test("health answers in the data envelope", async () => {
  const body = (await (await fetch(`${base}/health`)).json()) as { data: { status: string } };
  assert.equal(body.data.status, "ok");
});

test("answers carry Server-Timing and are never cached", async () => {
  const res = await fetch(`${base}/health`);
  assert.match(res.headers.get("server-timing") ?? "", /^app;dur=\d+(\.\d)?$/);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("a CORS preflight may be remembered for two hours", async () => {
  const res = await fetch(`${base}/health`, {
    method: "OPTIONS",
    headers: { origin: "http://localhost:5173", "access-control-request-method": "GET" },
  });
  assert.equal(res.headers.get("access-control-max-age"), "7200");
});
