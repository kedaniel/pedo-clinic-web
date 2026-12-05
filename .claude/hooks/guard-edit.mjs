// PreToolUse(Edit|Write): blocks edits to secrets, generated code and committed migrations.
import { execFileSync } from "node:child_process";
import { relative } from "node:path";
import { block, readInput } from "./lib.mjs";

const input = await readInput();
const file = input.tool_input?.file_path ?? "";
const rel = relative(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), file);

if (/(^|\/)\.env(\.|$)/.test(rel) && !rel.endsWith(".env.example"))
  block("Do not edit .env files. Change .env.example and tell Karen.");
if (/(^|\/)src\/generated\//.test(rel)) block("Generated code: change prisma/schema.prisma and run prisma generate.");
if (/prisma\/migrations\/[^/]+\/migration\.sql$/.test(rel)) {
  let tracked = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", rel], { stdio: "ignore" });
    tracked = true;
  } catch {
    tracked = false;
  }
  if (tracked) block("Committed migrations are immutable. Write a new migration (with its rollback.sql) instead.");
}
