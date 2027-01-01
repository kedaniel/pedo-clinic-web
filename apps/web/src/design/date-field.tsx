// A date box that always shows the day as "1 Dec 2026" or with the Arabic month name (Karen, 2026-12-11), never the
// browser's 12/01/2026. The browser's own picker still opens on tap; the value stays "YYYY-MM-DD".
// A day picked from the picker is passed on at once. While someone types, the browser's own box shows what they
// type, and the day is passed on only when they leave the box or press Enter (DR-89).
import { useId, useState, type KeyboardEvent, type MouseEvent } from "react";
import { formatDay, useLang } from "../i18n/i18n.ts";
import { isFullDay, isTypingKey } from "./date-field-model.ts";

type Props = {
  label: string;
  value: string;
  onChange: (day: string) => void;
  min?: string;
  max?: string;
  hint?: string;
  /** Why the last day was refused, read out by screen readers. */
  error?: string | null;
  disabled?: boolean;
  required?: boolean;
  /** A small box with the label for screen readers only, for rows of actions. */
  compact?: boolean;
};

/** What is typed but not passed on yet; `typed` is null when the box simply shows the value. */
function useTypedDay(value: string, onChange: (day: string) => void) {
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [unfinished, setUnfinished] = useState(false);
  const finish = (box: HTMLInputElement) => {
    // With some parts still empty the browser reports no change at all, only a bad input.
    const partial = box.validity.badInput || (!!typed && !isFullDay(typed));
    setUnfinished(partial);
    if (partial) return;
    setTyping(false);
    setTyped(null);
    if (typed !== null && typed !== value) onChange(typed);
  };
  return {
    typing,
    unfinished,
    shown: typed ?? value,
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") finish(e.currentTarget);
      else if (isTypingKey(e.key)) setTyping(true);
    },
    onBlur: (box: HTMLInputElement) => finish(box),
    onPick: (e: MouseEvent<HTMLInputElement>) => {
      setTyping(false);
      try {
        e.currentTarget.showPicker();
      } catch {
        // Older browsers open their picker on focus by themselves.
      }
    },
    onDay: (day: string) => {
      setUnfinished(false);
      setTyped(typing ? day : null);
      if (!typing) onChange(day);
    },
  };
}

function Problem({ id, text }: { id: string | undefined; text: string | null | undefined }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="rounded-card bg-attention px-4 py-2 font-bold text-on-attention">
      {text}
    </p>
  );
}

/** The day in words, hidden while the browser's own box shows what is being typed. */
function DayInWords({ value, hidden }: { value: string; hidden: boolean }) {
  const { lang, t } = useLang();
  const tone = value ? "" : "text-text-muted";
  return (
    <span aria-hidden="true" className={hidden ? "invisible" : tone}>
      {value ? formatDay(lang, value) : t("common.chooseDate")}
    </span>
  );
}

export function DateField(props: Props) {
  const { label, value, onChange, min, max = "9999-12-31", hint, error, disabled, required, compact = false } = props;
  const { t } = useLang();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const day = useTypedDay(value, onChange);
  const problem = day.unfinished ? t("common.dateUnfinished") : error;
  const errorId = problem ? `${id}-error` : undefined;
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
        <DayInWords value={value} hidden={day.typing} />
        <input
          id={id}
          type="date"
          value={day.shown}
          min={min}
          max={max}
          disabled={disabled}
          required={required}
          aria-invalid={problem ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          onClick={day.onPick}
          onKeyDown={day.onKeyDown}
          onBlur={(e) => day.onBlur(e.currentTarget)}
          onChange={(e) => day.onDay(e.target.value)}
          className={`absolute inset-0 size-full cursor-pointer rounded-control bg-surface px-4 ${day.typing ? "" : "opacity-0"}`}
        />
      </span>
      <Problem id={errorId} text={problem} />
    </div>
  );
}
