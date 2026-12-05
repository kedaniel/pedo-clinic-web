// Fails when a guide names a repo path that does not exist, so CLAUDE.md and the rules cannot silently rot.
// Checks paths written in backticks that start with a known top-level folder.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { repoFiles } from "./files.mjs";

const GUIDES = /(^|\/)(CLAUDE|DECISIONS|TODO|README)\.md$|^docs\/(rules|plans)\/.*\.md$|^\.claude\/skills\/.*\.md$/;
const ROOTS = /^(apps|packages|docs|scripts|\.claude|\.github|prisma|src|tests)\//;
const problems = [];

for (const guide of repoFiles().filter((f) => GUIDES.test(f) && existsSync(f))) {
  const text = readFileSync(guide, "utf8");
  for (const match of text.matchAll(/`([^`\s]+)`/g)) {
    const path = match[1].replace(/[:#].*$/, "");
    if (!ROOTS.test(path) || /[<>*{}$]/.test(path)) continue;
    if (!existsSync(path) && !existsSync(join(dirname(guide), path))) problems.push(`${guide}: ${path} does not exist`);
  }
}

for (const p of problems) console.error(p);
if (problems.length) process.exit(1);
console.log("check:docs ok");
