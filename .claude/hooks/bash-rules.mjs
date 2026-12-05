// Commands no session may run. Each entry: [pattern, reason]. Tested by bash-rules.test.mjs.
export const BLOCKED_COMMANDS = [
  [
    /prisma\s+migrate\s+(dev|reset)\b/,
    "Never run prisma migrate dev/reset: it drops SQL-only constraints. Write the migration by hand and use migrate deploy on a throwaway local database.",
  ],
  [/prisma\s+db\s+push\b/, "Never run prisma db push. Migrations only, written by hand."],
  [
    /\bvercel\b.*\b(deploy|--prod)\b|^\s*vercel\s*$/,
    "Never deploy from a working tree (it uploads .env). Deploys happen by merge to main, approved by Karen.",
  ],
  [/git\s+push\b.*(\s--force\b|\s-f\b|\s--force-with-lease\b)/, "No force-push."],
  [/git\s+push\b.*\b(origin\s+)?(main|master)\b(?!-)/, "Never push to main. Open a pull request; Karen merges."],
  [
    /(cat|less|more|head|tail|bat|grep|sed|awk|strings)\b[^|;&]*\.env(?!\.example)\b/,
    "Do not print .env files. Print only what you need, never a secret.",
  ],
  [
    /\b(echo|printf)\b[^|;&]*\$\{?(DATABASE_URL|DIRECT_DATABASE_URL|JWT_SECRET|[A-Z_]*(SECRET|TOKEN|PASSWORD|KEY))\b/,
    "Do not print secrets. For a database URL, print only its host.",
  ],
  [/^\s*(printenv|env)\s*($|\|)|\bset\s*\|\s*grep/, "Do not dump the environment: it holds secrets."],
  [/\brm\s+-rf\s+(\/|~|\$HOME)(\s|$)/, "Refusing to delete a root or home directory."],
];

export function blockedReason(command) {
  for (const [pattern, reason] of BLOCKED_COMMANDS) if (pattern.test(command)) return reason;
  return null;
}
