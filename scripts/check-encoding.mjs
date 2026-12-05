// Fails on a byte-order mark, invalid UTF-8, or mojibake (double-encoded UTF-8 such as "â€" or "Ã©").
import { existsSync, readFileSync } from "node:fs";
import { repoFiles } from "./files.mjs";

const TEXT = /\.(ts|tsx|js|mjs|json|md|css|html|sql|prisma|sh|yml|yaml|toml)$/;
const MOJIBAKE = /â€|Ã[\u0080-¿ -¿]|Â[ -¿]/;
const decoder = new TextDecoder("utf-8", { fatal: true });
const problems = [];

const SELF = "scripts/check-encoding.mjs";
for (const file of repoFiles().filter((f) => TEXT.test(f) && f !== SELF && existsSync(f))) {
  const bytes = readFileSync(file);
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) problems.push(`${file}: byte-order mark`);
  let text;
  try {
    text = decoder.decode(bytes);
  } catch {
    problems.push(`${file}: not valid UTF-8`);
    continue;
  }
  const line = text.split("\n").findIndex((l) => MOJIBAKE.test(l));
  if (line >= 0) problems.push(`${file}:${line + 1}: mojibake`);
}

for (const p of problems) console.error(p);
if (problems.length) process.exit(1);
console.log("check:encoding ok");
