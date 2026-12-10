import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStaffRoute, staffHref } from "./routes.ts";

test("staff routes parse and print back; anything else is the queue", () => {
  for (const route of [
    { name: "queue" },
    { name: "children" },
    { name: "vaccines" },
    { name: "finance", tab: "report" },
    { name: "desk" },
    { name: "calls" },
    { name: "register" },
    { name: "my-expenses" },
    { name: "bill", id: 3 },
    { name: "finance", tab: "expenses" },
    { name: "finance", tab: "prices" },
    { name: "child", id: 12 },
    { name: "visit", id: 7 },
    { name: "vaccine-card", id: 4 },
  ] as const) {
    assert.deepEqual(parseStaffRoute(staffHref(route)), route);
  }
  assert.deepEqual(parseStaffRoute("#/home"), { name: "queue" });
  assert.deepEqual(parseStaffRoute("#/children/abc"), { name: "children" });
});
