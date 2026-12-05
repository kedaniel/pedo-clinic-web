// Fails when a code file passes 400 lines (ESLint enforces the same for TS; this covers every code file).
import { existsSync, readFileSync } from "node:fs";
import { isGenerated, repoFiles } from "./files.mjs";

const MAX = 400;
const CODE = /\.(ts|tsx|js|mjs|cjs|sh|css|sql)$/;
const offenders = repoFiles()
  .filter((f) => CODE.test(f) && !isGenerated(f) && existsSync(f))
  .map((f) => [f, readFileSync(f, "utf8").split("\n").length])
  .filter(([, lines]) => lines > MAX);

for (const [f, lines] of offenders) console.error(`${f}: ${lines} lines (max ${MAX})`);
if (offenders.length) process.exit(1);
console.log("check:size ok");
