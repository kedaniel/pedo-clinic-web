// Storybook scenes and card pictures from the Option A mock-ups (ui.md 1, 4, 12), in token colours only so they
// follow light and dark. Decorative: every picture sits next to words that say the same thing.
import type { ReactNode } from "react";

/** The home hero's picture: a baby on a play mat reaching for a ball, with sparkles. */
export function BabyScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 150" aria-hidden="true" className={className}>
      <path d="M0 128c60-14 120 10 180-2s100-14 140 0v24H0z" className="fill-on-attention" opacity="0.18" />
      <g transform="translate(40 30)">
        <rect x="34" y="52" width="70" height="40" rx="20" className="fill-mint" />
        <rect x="40" y="78" width="16" height="28" rx="8" className="fill-mint" />
        <rect x="84" y="78" width="16" height="28" rx="8" className="fill-mint" />
        <rect x="100" y="70" width="22" height="14" rx="7" className="fill-peach" />
        <rect x="18" y="78" width="14" height="28" rx="7" className="fill-peach" />
        <rect x="2" y="96" width="26" height="12" rx="6" className="fill-peach" />
        <circle cx="24" cy="52" r="28" className="fill-peach" />
        <path d="M4 40c4-16 32-22 42-6-12-6-28-4-42 6z" className="fill-on-attention" />
        <circle cx="16" cy="54" r="3.2" className="fill-text" />
        <circle cx="32" cy="54" r="3.2" className="fill-text" />
        <path d="M18 64q6 6 12 0" className="stroke-text" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <circle cx="230" cy="104" r="20" className="fill-sticker" opacity="0.7" />
      <path d="M212 98q18 10 36 0" className="stroke-surface" strokeWidth="4" fill="none" />
      <g className="fill-surface" opacity="0.85">
        <path d="M270 30l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" />
        <path d="M200 20l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" />
      </g>
    </svg>
  );
}

/** The wave under the hero, in the hero's colour. */
export function HeroWave() {
  return (
    <svg viewBox="0 0 375 18" preserveAspectRatio="none" aria-hidden="true" className="block h-[18px] w-full">
      <path d="M0 0h375v9c-29-12-59 12-93 0s-64-12-94 0-64 12-94 0S30-3 0 9z" className="fill-butter" />
    </svg>
  );
}

export type CardArt = "blocks" | "flower" | "bowl" | "folder" | "moon" | "shield";

const CARD_ART: Record<CardArt, ReactNode> = {
  blocks: (
    <>
      <rect x="6" y="30" width="24" height="24" rx="5" className="fill-sky" />
      <path d="M12 42h12M18 36v12" className="stroke-sticker" strokeWidth="3" />
      <rect x="30" y="30" width="24" height="24" rx="5" className="fill-surface" />
      <circle cx="42" cy="42" r="5" className="fill-peach" />
      <rect x="18" y="6" width="24" height="24" rx="5" className="fill-butter" />
      <path d="M24 24l6-12 6 12z" className="fill-surface" />
    </>
  ),
  flower: (
    <>
      <path d="M30 56V26" className="stroke-primary" strokeWidth="3" />
      <path d="M30 44c-10 0-14-6-14-12 8 0 14 4 14 12zM30 38c8 0 12-5 12-10-7 0-12 3-12 10z" className="fill-primary" />
      <g className="fill-peach">
        <circle cx="30" cy="10" r="6" />
        <circle cx="38" cy="16" r="6" />
        <circle cx="22" cy="16" r="6" />
        <circle cx="34" cy="24" r="6" />
        <circle cx="26" cy="24" r="6" />
      </g>
      <circle cx="30" cy="17" r="5" className="fill-butter" />
    </>
  ),
  bowl: (
    <>
      <path d="M8 30h44c0 14-10 24-22 24S8 44 8 30z" className="fill-surface" />
      <circle cx="22" cy="26" r="7" className="fill-butter" />
      <circle cx="34" cy="24" r="8" className="fill-peach" />
      <path d="M40 8l-6 18" className="stroke-sticker" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  moon: (
    <>
      <path d="M38 8C24 10 14 22 16 36s16 22 30 18c-12-2-20-12-20-24 0-10 5-18 12-22z" className="fill-butter" />
      <path d="M46 14l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" className="fill-surface" />
    </>
  ),
  shield: (
    <>
      <path d="M30 6l20 8v14c0 14-9 23-20 26-11-3-20-12-20-26V14z" className="fill-surface" />
      <path d="M21 30l6 6 12-13" className="stroke-primary" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  folder: (
    <>
      <path d="M8 16h16l4 6h24v28H8z" className="fill-surface" />
      <path d="M16 32h28M16 40h20" className="stroke-sticker" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

/** A card picture, 72 px unless told otherwise. */
export function CardPicture({ art, size = 72 }: { art: CardArt; size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true" className="mx-auto">
      {CARD_ART[art]}
    </svg>
  );
}

/** The shield on the "next up" card. */
export function ShieldBadge() {
  return (
    <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true" className="shrink-0">
      <circle cx="32" cy="32" r="30" className="fill-surface stroke-surface-sunken" strokeWidth="2" />
      <path d="M32 12l16 6v11c0 11-7 18-16 21-9-3-16-10-16-21V18z" className="fill-sticker" />
      <path
        d="M25 32l5 5 10-11"
        className="stroke-surface"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
