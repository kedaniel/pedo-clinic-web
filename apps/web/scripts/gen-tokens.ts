import { writeFileSync } from "node:fs";
import { renderTokensCss, TOKENS_CSS } from "./tokens.ts";

writeFileSync(TOKENS_CSS, renderTokensCss());
console.log(`wrote ${TOKENS_CSS}`);
