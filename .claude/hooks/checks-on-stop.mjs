// Stop: runs the cheap checks when files changed since the last passing run. A failure sends Claude back.
import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { block, readInput } from "./lib.mjs";

await readInput();
const STAMP = "node_modules/.cache/claude-stop-checks";
const state = execSync("git status --porcelain=v1 -z && git diff HEAD", { encoding: "utf8", maxBuffer: 64 << 20 });
const hash = createHash("sha256").update(state).digest("hex");
if (existsSync(STAMP) && readFileSync(STAMP, "utf8") === hash) process.exit(0);

const steps = ["check:size", "check:docs", "check:dead", "check:encoding", "typecheck"];
for (const step of steps) {
  try {
    execFileSync("pnpm", ["run", "--silent", step], { encoding: "utf8", stdio: "pipe" });
  } catch (err) {
    block(`pnpm ${step} failed. Fix it before stopping:\n${(err.stdout ?? "") + (err.stderr ?? "")}`.slice(0, 4000));
  }
}
execSync("mkdir -p node_modules/.cache");
writeFileSync(STAMP, hash);
