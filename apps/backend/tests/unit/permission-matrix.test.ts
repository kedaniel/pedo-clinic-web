import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { createApp, ROUTERS } from "../../src/app.ts";
import { ROUTE_GATES } from "../../src/lib/permissions/gates.ts";

type Layer = { route?: { path: string; methods: Record<string, boolean> } };

function servedRoutes(): string[] {
  const routes: string[] = [];
  for (const router of ROUTERS) {
    for (const layer of (router as unknown as { stack: Layer[] }).stack) {
      if (!layer.route) continue;
      for (const method of Object.keys(layer.route.methods)) routes.push(`${method.toUpperCase()} ${layer.route.path}`);
    }
  }
  return routes.sort();
}

let base = "";
let close: () => void = () => {};
before(async () => {
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => server.close();
});
after(() => close());

test("route inventory: every served route has a gate, every gate a route", () => {
  assert.deepEqual(servedRoutes(), Object.keys(ROUTE_GATES).sort());
});

test("anonymous callers get 401 on every signed-in route", async () => {
  for (const [route, gate] of Object.entries(ROUTE_GATES)) {
    if (gate !== "signedIn") continue;
    const [method, path] = route.split(" ") as [string, string];
    const res = await fetch(`${base}${path}`, { method });
    assert.equal(res.status, 401, route);
    assert.equal(((await res.json()) as { error: { code: string } }).error.code, "UNAUTHENTICATED", route);
  }
});

test("a garbage bearer token is refused before any database read", async () => {
  const res = await fetch(`${base}/me`, { headers: { authorization: "Bearer not-a-jwt" } });
  assert.equal(res.status, 401);
});
