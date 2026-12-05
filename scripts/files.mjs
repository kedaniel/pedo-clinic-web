// Lists the repo's files (tracked plus untracked, minus ignored) for the check scripts. No dependency.
import { execFileSync } from "node:child_process";

export function repoFiles() {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
  });
  return out.split("\0").filter(Boolean);
}

export const GENERATED = [
  /(^|\/)src\/generated\//,
  /pnpm-lock\.yaml$/,
  /prisma\/migrations\//,
  /tokens\.css$/,
  /erd\.md$/,
];

export function isGenerated(path) {
  return GENERATED.some((re) => re.test(path));
}
