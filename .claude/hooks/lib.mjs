// Shared helpers for the Claude Code hooks. Hook input arrives as JSON on stdin.
export async function readInput() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

/** Exit code 2 blocks the tool call and shows the reason to Claude. */
export function block(reason) {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
}
