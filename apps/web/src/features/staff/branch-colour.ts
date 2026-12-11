// One colour per branch, keyed by the branch's fixed code (Karen, 2026-12-11): Nozha mint, Triumph peach, Gardenia sky.
// A branch with no colour yet falls back to the neutral pill. Full class names so Tailwind finds them.
const BG: Record<string, string> = {
  nozha: "bg-branch-nozha",
  triumph: "bg-branch-triumph",
  gardenia: "bg-branch-gardenia",
};

/** Background class for a branch code; neutral when the code has no colour. */
export function branchBg(code: string | null | undefined): string {
  return (code ? BG[code] : undefined) ?? "bg-surface-sunken";
}

/** Whether the branch has its own colour (the stripe is drawn only then). */
export function hasBranchColour(code: string | null | undefined): boolean {
  return Boolean(code && BG[code]);
}
