import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readTokens, renderTokensCss, TOKENS_CSS } from "./tokens.ts";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]. 4.5:1 for text, 3:1 for borders, icons and focus rings.
const PAIRS: [string, string, number][] = [
  ["text", "bg", 4.5],
  ["text", "surface", 4.5],
  ["text", "surface-sunken", 4.5],
  ["text-muted", "bg", 4.5],
  ["text-muted", "surface", 4.5],
  ["primary", "surface", 4.5],
  ["primary", "bg", 4.5],
  ["danger", "surface", 4.5],
  ["success", "surface", 4.5],
  ["on-primary", "primary", 4.5],
  ["on-danger", "danger", 4.5],
  ["border", "surface", 3],
  ["border", "bg", 3],
  ["focus", "bg", 3],
  ["text", "butter", 4.5],
  ["text", "peach", 4.5],
  ["text", "mint", 4.5],
  ["text", "sky", 4.5],
  ["text", "attention", 4.5],
  ["on-attention", "attention", 4.5],
  ["sticker", "surface", 3],
  ["on-nav", "nav", 4.5],
  ["nav-muted", "nav", 4.5],
  ["on-paper", "paper", 4.5],
  ["on-paper", "paper-fill", 4.5],
  ["paper-muted", "paper", 4.5],
  ["paper-muted", "paper-fill", 4.5],
];

const PALETTES = { app: readTokens() };

for (const [app, palette] of Object.entries(PALETTES)) {
  for (const mode of ["light", "dark"] as const) {
    test(`${app} ${mode} theme meets contrast minimums`, () => {
      const colors = palette.color[mode];
      for (const [fg, bg, min] of PAIRS) {
        const ratio = contrast(colors[fg]!, colors[bg]!);
        assert.ok(ratio >= min, `${app} ${mode} ${fg} on ${bg}: ${ratio.toFixed(2)} < ${min}`);
      }
    });
  }
}

test("every palette and mode defines the same token names", () => {
  const names = Object.keys(readTokens().color.light).sort();
  for (const palette of Object.values(PALETTES)) {
    assert.deepEqual(Object.keys(palette.color.light).sort(), names);
    assert.deepEqual(Object.keys(palette.color.dark).sort(), names);
  }
});

test("tokens.css is fresh (run pnpm --filter @pedo/web tokens)", () => {
  assert.equal(readFileSync(TOKENS_CSS, "utf8"), renderTokensCss());
});
