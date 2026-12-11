// Storybook artwork as inline SVG in token colours only, so it follows light and dark (ui.md 1, 12).
// Simple shapes for release 1; richer illustrations can replace them later without touching screens.
import type { ReactNode } from "react";

const INK = "fill-text";

type AvatarKind = "bunny" | "lion" | "bear" | "giraffe";

const AVATARS: Record<AvatarKind, ReactNode> = {
  bunny: (
    <>
      <ellipse cx="38" cy="22" rx="8" ry="20" className="fill-surface stroke-border" strokeWidth="2" />
      <ellipse cx="62" cy="22" rx="8" ry="20" className="fill-surface stroke-border" strokeWidth="2" />
      <ellipse cx="38" cy="24" rx="4" ry="13" className="fill-peach" />
      <ellipse cx="62" cy="24" rx="4" ry="13" className="fill-peach" />
      <circle cx="50" cy="58" r="28" className="fill-surface stroke-border" strokeWidth="2" />
    </>
  ),
  lion: (
    <>
      <circle cx="50" cy="56" r="40" className="fill-peach" />
      <circle cx="50" cy="58" r="27" className="fill-butter" />
    </>
  ),
  bear: (
    <>
      <circle cx="28" cy="32" r="11" className="fill-peach" />
      <circle cx="72" cy="32" r="11" className="fill-peach" />
      <circle cx="50" cy="58" r="30" className="fill-peach" />
      <ellipse cx="50" cy="70" rx="12" ry="9" className="fill-surface" />
    </>
  ),
  giraffe: (
    <>
      <rect x="36" y="8" width="5" height="18" rx="2.5" className="fill-border" />
      <rect x="59" y="8" width="5" height="18" rx="2.5" className="fill-border" />
      <circle cx="50" cy="58" r="30" className="fill-butter" />
      <circle cx="34" cy="48" r="5" className="fill-peach" />
      <circle cx="68" cy="66" r="6" className="fill-peach" />
    </>
  ),
};

const FACE = (
  <>
    <circle cx="41" cy="56" r="3.5" className={INK} />
    <circle cx="59" cy="56" r="3.5" className={INK} />
    <path d="M44 68 q6 6 12 0" className="stroke-text" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>
);

const BLOB_BG: Record<string, string> = {
  mint: "fill-mint",
  sun: "fill-butter",
  sky: "fill-sky",
  peach: "fill-peach",
};

/** A child's illustrated avatar on a blob in the child's colour (ui.md 2, 9). Unknown kinds get a bear. */
export function Avatar({ kind, colour, size = 56 }: { kind: string; colour: string; size?: number }) {
  const art = AVATARS[kind as AvatarKind] ?? AVATARS.bear;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path
        d="M50 4 C78 2 98 22 96 52 C94 82 74 98 48 96 C20 94 2 76 4 48 C6 20 24 6 50 4 Z"
        className={BLOB_BG[colour] ?? "fill-mint"}
      />
      <g transform="translate(10 8) scale(0.8)">
        {art}
        {FACE}
      </g>
    </svg>
  );
}

const STICKER_SHAPES: ReactNode[] = [
  // star
  <path key="star" d="M50 12 L61 38 L89 40 L67 58 L74 86 L50 71 L26 86 L33 58 L11 40 L39 38 Z" />,
  // heart
  <path key="heart" d="M50 86 C20 64 10 48 14 32 C18 16 40 12 50 30 C60 12 82 16 86 32 C90 48 80 64 50 86 Z" />,
  // rocket
  <path
    key="rocket"
    d="M50 8 C66 22 70 44 64 66 L36 66 C30 44 34 22 50 8 Z M36 66 L24 82 L40 76 Z M64 66 L76 82 L60 76 Z"
  />,
  // moon
  <path key="moon" d="M62 12 C38 16 24 38 30 60 C36 82 62 92 84 78 C60 78 44 60 46 40 C48 26 54 18 62 12 Z" />,
  // flower
  <path
    key="flower"
    d="M50 20 a14 14 0 1 1 0.1 0 Z M76 40 a14 14 0 1 1 0.1 0 Z M66 72 a14 14 0 1 1 0.1 0 Z M34 72 a14 14 0 1 1 0.1 0 Z M24 40 a14 14 0 1 1 0.1 0 Z"
  />,
  // sun
  <path key="sun" d="M50 24 a26 26 0 1 1 -0.1 0 Z M50 4 v12 M50 84 v12 M4 50 h12 M84 50 h12" />,
  // balloon
  <path
    key="balloon"
    d="M50 10 C72 10 82 30 76 50 C70 66 58 72 50 72 C42 72 30 66 24 50 C18 30 28 10 50 10 Z M47 72 L50 90 L53 72 Z"
  />,
  // fish
  <path key="fish" d="M14 50 C30 24 62 24 76 50 C62 76 30 76 14 50 Z M76 50 L94 34 L94 66 Z" />,
];

/** Every vaccine sticker is different (ui.md 5): `index` picks the shape, cycling after the last. */
export function Sticker({
  index,
  size = 48,
  state,
}: {
  index: number;
  size?: number;
  state: "done" | "next" | "later";
}) {
  const shape = STICKER_SHAPES[index % STICKER_SHAPES.length];
  const look =
    state === "done"
      ? "fill-sticker stroke-surface"
      : state === "next"
        ? "fill-butter stroke-text"
        : "fill-none stroke-border [stroke-dasharray:6_5]";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="shrink-0">
      <g className={look} strokeWidth="5" strokeLinejoin="round">
        {shape}
      </g>
    </svg>
  );
}

// The hero's hills, shared by the sign-in scene, the staff logo and the staff welcome band (one brand drawing).
const HILL_MINT = "M0 96 C60 60 120 80 170 92 C220 104 270 70 320 84 L320 120 L0 120 Z";
const HILL_PEACH = "M0 108 C80 88 160 112 220 104 C270 98 300 104 320 100 L320 120 L0 120 Z";

/**
 * The hero's scene: sun, clouds and soft hills on the butter background (ui.md 1). Decorative. `crop` shows part of
 * it, for example the sun over the hills as the staff logo.
 */
export function HeroScene({ className = "", crop = "0 0 320 120" }: { className?: string; crop?: string }) {
  return (
    <svg viewBox={crop} aria-hidden="true" className={className} preserveAspectRatio="xMidYMax slice">
      <circle cx="262" cy="78" r="18" className="fill-surface" opacity="0.8" />
      <ellipse cx="70" cy="62" rx="26" ry="8" className="fill-surface" opacity="0.8" />
      <ellipse cx="170" cy="54" rx="18" ry="6" className="fill-surface" opacity="0.6" />
      <path d={HILL_MINT} className="fill-mint" />
      <path d={HILL_PEACH} className="fill-peach" />
    </svg>
  );
}

/** Only the scene's hills, stretched along the bottom of a band. Decorative. */
export function Hills({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 60 320 60" aria-hidden="true" className={className} preserveAspectRatio="none">
      <path d={HILL_MINT} className="fill-mint" />
      <path d={HILL_PEACH} className="fill-peach" />
    </svg>
  );
}

/** A wavy divider between sections. Decorative. */
export function Wave() {
  return (
    <svg viewBox="0 0 320 16" aria-hidden="true" className="h-4 w-full" preserveAspectRatio="none">
      <path
        d="M0 8 Q20 0 40 8 T80 8 T120 8 T160 8 T200 8 T240 8 T280 8 T320 8"
        className="stroke-border"
        strokeWidth="2"
        fill="none"
        opacity="0.5"
      />
    </svg>
  );
}
