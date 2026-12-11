// A date box that always shows the day as "1 Dec 2026" or with the Arabic month name (Karen, 2026-12-11), never the
// browser's 12/01/2026. The browser's own picker still opens on tap; the value stays "YYYY-MM-DD".
import { useId, type MouseEvent } from "react";
import { formatDay, useLang } from "../i18n/i18n.ts";

type Props = {
  label: string;
  value: string;
  onChange: (day: string) => void;
  min?: string;
  max?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  /** A small box with the label for screen readers only, for rows of actions. */
  compact?: boolean;
};

function openPicker(e: MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker();
  } catch {
    // Older browsers open their picker on focus by themselves.
  }
}

export function DateField({ label, value, onChange, min, max, hint, disabled, required, compact = false }: Props) {
  const { lang, t } = useLang();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`grid min-w-0 gap-1 ${compact ? "w-fit" : ""}`}>
      <label htmlFor={id} className={compact ? "sr-only" : "font-bold"}>
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-text-muted">
          {hint}
        </p>
      ) : null}
      <span
        className={`relative flex items-center rounded-control border-2 border-border bg-surface px-4 ${compact ? "min-h-11" : "min-h-12 text-lg"} ${disabled ? "opacity-60" : ""}`}
      >
        <span aria-hidden="true" className={value ? "" : "text-text-muted"}>
          {value ? formatDay(lang, value) : t("common.chooseDate")}
        </span>
        <input
          id={id}
          type="date"
          value={value}
          min={min}
          max={max}
          disabled={disabled}
          required={required}
          aria-describedby={hintId}
          onClick={openPicker}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </span>
    </div>
  );
}
