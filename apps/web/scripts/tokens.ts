// Reads tokens.json and renders tokens.css. Shared by gen-tokens.ts and the freshness test.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Tokens = {
  color: { light: Record<string, string>; dark: Record<string, string> };
  radius: Record<string, string>;
  font: Record<string, string>;
};

const TOKENS_JSON = fileURLToPath(new URL("../src/design/tokens.json", import.meta.url));
export const TOKENS_CSS = fileURLToPath(new URL("../src/design/tokens.css", import.meta.url));

export function readTokens(): Tokens {
  return JSON.parse(readFileSync(TOKENS_JSON, "utf8")) as Tokens;
}

function vars(colors: Record<string, string>): string {
  return Object.entries(colors)
    .map(([name, value]) => `  --c-${name}: ${value};`)
    .join("\n");
}

export function renderTokensCss(tokens = readTokens()): string {
  const names = Object.keys(tokens.color.light);
  const theme = [
    "  --color-*: initial;",
    ...names.map((n) => `  --color-${n}: var(--c-${n});`),
    ...Object.entries(tokens.radius).map(([n, v]) => `  --radius-${n}: ${v};`),
    ...Object.entries(tokens.font).map(([n, v]) => `  --font-${n}: ${v};`),
  ].join("\n");
  return [
    "/* Generated from tokens.json by scripts/gen-tokens.ts. Do not edit. */",
    "/* --color-*: initial removes Tailwind's raw palette: only semantic colours exist. */",
    `@theme inline {\n${theme}\n}`,
    `:root {\n  color-scheme: light;\n${vars(tokens.color.light)}\n}`,
    `:root[data-theme="dark"] {\n  color-scheme: dark;\n${vars(tokens.color.dark)}\n}`,
    "",
  ].join("\n\n");
}
