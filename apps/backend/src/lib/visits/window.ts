// The 24-hour edit window for comments, documents and the visit itself (visits.md 5, 7).
import { EDIT_WINDOW_HOURS } from "@pedo/shared";

export function editableUntil(createdAt: Date): Date {
  return new Date(createdAt.getTime() + EDIT_WINDOW_HOURS * 3_600_000);
}

export function isEditable(createdAt: Date, now: Date): boolean {
  return now < editableUntil(createdAt);
}
