// PreToolUse(Bash): blocks dangerous commands and secret printing.
import { blockedReason } from "./bash-rules.mjs";
import { block, readInput } from "./lib.mjs";

const input = await readInput();
const reason = blockedReason(input.tool_input?.command ?? "");
if (reason) block(`Blocked by .claude/hooks/guard-bash.mjs: ${reason}`);
