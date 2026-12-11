import assert from "node:assert/strict";
import { test } from "node:test";
import { branchBg, hasBranchColour } from "./branch-colour.ts";
import { parseBranch } from "./selected-branch.ts";

test("each known branch has its own colour and others stay neutral", () => {
  assert.equal(branchBg("nozha"), "bg-branch-nozha");
  assert.equal(branchBg("triumph"), "bg-branch-triumph");
  assert.equal(branchBg("gardenia"), "bg-branch-gardenia");
  assert.equal(branchBg("elsewhere"), "bg-surface-sunken");
  assert.equal(hasBranchColour(null), false);
  assert.equal(hasBranchColour("nozha"), true);
});

test("a saved branch choice is read back, and junk becomes all branches", () => {
  assert.deepEqual(parseBranch('{"id":2,"code":"triumph"}'), { id: 2, code: "triumph" });
  assert.equal(parseBranch("nope"), null);
  assert.equal(parseBranch('{"id":"x"}'), null);
  assert.equal(parseBranch(null), null);
});
