import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary",
  secondary: "bg-surface text-text border border-border",
  danger: "bg-danger text-on-danger",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; pending?: boolean };

/** Every action button has a pending state. Touch target at least 44px. */
export function Button({ variant = "primary", pending = false, disabled, children, className = "", ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || pending}
      aria-busy={pending}
      className={`min-h-11 rounded-control px-4 font-medium disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
