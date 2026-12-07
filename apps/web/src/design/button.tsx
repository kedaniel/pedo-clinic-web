import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "quiet" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary shadow-sm",
  secondary: "bg-surface text-text border-2 border-border",
  quiet: "text-primary underline underline-offset-4",
  danger: "bg-danger text-on-danger",
};

const BASE = "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 font-extrabold";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  pending?: boolean;
  /** Shown while pending; the kit has no words of its own, so screens pass the translated one. */
  pendingLabel?: string;
  wide?: boolean;
};

/** Every action button has a pending state. Touch target at least 48px (ui.md 5). */
export function Button({
  variant = "primary",
  pending = false,
  pendingLabel = "…",
  wide = false,
  disabled,
  children,
  className = "",
  ...rest
}: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || pending}
      aria-busy={pending}
      className={`${BASE} disabled:opacity-60 ${VARIANTS[variant]} ${wide ? "w-full" : ""} ${className}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** A link that looks like a button (navigation and external links such as WhatsApp). */
export function ButtonLink({
  variant = "primary",
  wide = false,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; wide?: boolean }) {
  return <a {...rest} className={`${BASE} ${VARIANTS[variant]} ${wide ? "w-full" : ""} ${className}`} />;
}
