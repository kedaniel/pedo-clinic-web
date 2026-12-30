import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { CAPABILITIES, can, ROLES } from "@pedo/shared";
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

test("every gate is public, signedIn or a known capability", () => {
  for (const [route, gate] of Object.entries(ROUTE_GATES)) {
    assert.ok(gate === "public" || gate === "signedIn" || gate in CAPABILITIES, `${route}: ${gate}`);
  }
});

test("anonymous callers get 401 on every route that is not public", async () => {
  for (const [route, gate] of Object.entries(ROUTE_GATES)) {
    if (gate === "public") continue;
    const [method, pattern] = route.split(" ") as [string, string];
    const path = pattern.replace(":foodCode", "egg").replace(/:\w+/g, "1");
    const res = await fetch(`${base}${path}`, { method });
    assert.equal(res.status, 401, route);
    assert.equal(((await res.json()) as { error: { code: string } }).error.code, "UNAUTHENTICATED", route);
  }
});

test("a garbage bearer token is refused before any database read", async () => {
  const res = await fetch(`${base}/me`, { headers: { authorization: "Bearer not-a-jwt" } });
  assert.equal(res.status, 401);
});

// The rulings as a table: change a row only together with docs/rules/ (roles, finance, visits, vaccinations).
const EXPECTED: Record<string, string> = {
  // Roles in order: DOCTOR RECEPTIONIST GUARDIAN
  "child.read": "x x x",
  "child.register": "x x .",
  "child.editProfile": "x . .",
  "guardian.invite": ". x .",
  "guardian.sendResetCode": ". x .",
  "guardian.close": ". x .",
  "parentPhones.set": ". . x",
  "medical.read": "x . x",
  "medical.write": "x . .",
  "growth.read": "x . x",
  "foods.tick": ". . x",
  "visit.open": "x x .",
  "visit.readClinical": "x . .",
  "visit.writeClinical": "x . .",
  "visit.readShared": ". . x",
  "document.print": "x . x",
  "letterhead.edit": "x . .",
  "medicine.manage": "x . .",
  "vaccine.manageProducts": "x . .",
  "vaccine.planChild": "x . .",
  "vaccine.verifyDose": "x . .",
  "vaccine.readTimeline": "x x x",
  "vaccine.reportDose": ". . x",
  "price.set": "x . .",
  "branch.settings": "x . .",
  "bill.collect": ". x .",
  "expense.record": "x x .",
  "expense.manageCategories": "x . .",
  "finance.report": "x . .",
  "reminder.dailyList": ". x .",
  "reminder.dueSoon": ". . x",
  "reminder.settings": ". . x",
};

test("permission matrix matches the rulings, row by row", () => {
  assert.deepEqual(Object.keys(CAPABILITIES).sort(), Object.keys(EXPECTED).sort());
  for (const [capability, row] of Object.entries(EXPECTED)) {
    const marks = row.trim().split(/\s+/);
    ROLES.forEach((role, i) => {
      assert.equal(can(role, capability as keyof typeof CAPABILITIES), marks[i] === "x", `${capability} ${role}`);
    });
  }
});

test("the receptionist never reads clinical notes or finance totals (roles.md 2)", () => {
  for (const c of ["visit.readClinical", "medical.read", "finance.report", "price.set"] as const) {
    assert.equal(can("RECEPTIONIST", c), false, c);
  }
});
