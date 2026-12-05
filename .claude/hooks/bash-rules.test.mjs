import assert from "node:assert/strict";
import { test } from "node:test";
import { blockedReason } from "./bash-rules.mjs";

const BLOCKED = [
  "npx prisma migrate dev --name x",
  "pnpm prisma migrate reset",
  "prisma db push",
  "vercel deploy --prod",
  "git push --force origin claude/x",
  "git push -f",
  "git push origin main",
  "cat apps/backend/.env",
  "echo $DATABASE_URL",
  "echo ${JWT_SECRET}",
  "printenv",
  "env | grep URL",
];
const ALLOWED = [
  "npx prisma migrate deploy",
  "npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script",
  "git push -u origin claude/project-thread-x",
  "git push origin feat/main-menu",
  "cat apps/backend/.env.example",
  "pnpm check",
  "echo hello",
];

test("dangerous commands are blocked", () => {
  for (const c of BLOCKED) assert.ok(blockedReason(c), c);
});

test("everyday commands pass", () => {
  for (const c of ALLOWED) assert.equal(blockedReason(c), null, c);
});
