// When a typed day counts as finished. A native date box fires after every key: typing the year 2027 gives the
// years 0002, 0020 and 0202 first, and changing the day 12 of a saved date gives the 1st first.

/** A whole "YYYY-MM-DD" whose year has four real digits, so not a year that is still being typed. */
export function isFullDay(day: string): boolean {
  return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(day);
}

/** Keys that change the parts of a native date box; Tab, Enter and the rest only move around or finish. */
export function isTypingKey(key: string): boolean {
  return /^[\d٠-٩]$/.test(key) || ["Backspace", "Delete", "ArrowUp", "ArrowDown"].includes(key);
}
