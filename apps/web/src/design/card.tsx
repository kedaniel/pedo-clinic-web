import type { ReactNode } from "react";

export type Tone = "surface" | "butter" | "peach" | "mint" | "sky" | "attention" | "sunken";

const TONE_BG: Record<Tone, string> = {
  surface: "bg-surface",
  butter: "bg-butter",
  peach: "bg-peach",
  mint: "bg-mint",
  sky: "bg-sky",
  attention: "bg-attention text-on-attention",
  sunken: "bg-surface-sunken",
};

/** Rounded storybook card. Pastel tones carry body text at AA contrast in both themes (tokens.test.ts). */
export function Card({
  title,
  tone = "surface",
  children,
  className = "",
}: {
  title?: ReactNode;
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-card p-5 ${TONE_BG[tone]} ${className}`}>
      {title ? <h2 className="mb-2 text-lg font-extrabold">{title}</h2> : null}
      {children}
    </section>
  );
}

/** A small rounded tag ("Optional · paid", age chips). */
export function Pill({ tone = "sunken", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-control px-3 py-1 text-sm font-bold ${TONE_BG[tone]}`}>
      {children}
    </span>
  );
}

/**
 * The calm amber card for anything that needs attention (ui.md 3, 10): plain words and a next step, never red.
 */
export function Callout({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-card bg-attention p-4 text-on-attention">
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <div className="font-bold">{children}</div>
    </div>
  );
}

/** Placeholder while data loads: every async boundary has one. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="grid animate-pulse gap-3" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-16 rounded-card bg-surface-sunken" />
      ))}
    </div>
  );
}
