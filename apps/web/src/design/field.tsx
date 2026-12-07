import { useId, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null };

/** A labelled input with an optional hint and an error read out by screen readers. */
export function Field({ label, hint, error, className = "", ...rest }: Props) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-text-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={`min-h-12 rounded-control border-2 border-border bg-surface px-4 text-lg ${className}`}
      />
      {error ? (
        <p id={errorId} role="alert" className="rounded-card bg-attention px-4 py-2 font-bold text-on-attention">
          {error}
        </p>
      ) : null}
    </div>
  );
}
