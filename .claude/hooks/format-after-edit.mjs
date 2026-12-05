// PostToolUse(Edit|Write): Prettier fixes the file; ESLint errors go back to Claude.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { block, readInput } from "./lib.mjs";

const input = await readInput();
const file = input.tool_input?.file_path ?? "";
if (!file || !existsSync(file) || /\/(generated|node_modules|dist)\//.test(file)) process.exit(0);

if (/\.(ts|tsx|js|mjs|json|md|css|html|yml|yaml)$/.test(file)) {
  try {
    execFileSync("pnpm", ["exec", "prettier", "--write", "--ignore-unknown", file], { stdio: "ignore" });
  } catch {
    // Prettier failing (for example a syntax error) is reported by ESLint or typecheck below.
  }
}
if (/\.(ts|tsx)$/.test(file)) {
  try {
    execFileSync("pnpm", ["exec", "eslint", "--max-warnings=-1", file], { encoding: "utf8", stdio: "pipe" });
  } catch (err) {
    block(`ESLint errors in ${file}:\n${err.stdout ?? err.message}`);
  }
}
