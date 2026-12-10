// Which due items become push and email reminders (vaccinations.md 7-8). Pure, so it is tested without a database.
import { addDays, REMINDER_DAYS_AHEAD, type DueSoon } from "@pedo/shared";

type Item = DueSoon["items"][number];
type Lang = "AR" | "EN";

/** Overdue items older than this are left to the in-app list and the receptionist, so a first run does not flood. */
const OVERDUE_LOOKBACK_DAYS = 14;

/** Items due from two weeks ago up to REMINDER_DAYS_AHEAD days from today. */
export function pickReminders(items: Item[], today: string): Item[] {
  const from = addDays(today, -OVERDUE_LOOKBACK_DAYS);
  const to = addDays(today, REMINDER_DAYS_AHEAD);
  return items.filter((i) => i.on >= from && i.on <= to);
}

/** The log key that makes each item reach each channel once. */
export function itemKey(item: Item): string {
  return item.vaccine ? `VACCINE:${item.vaccine.productId}:${item.vaccine.doseNumber}` : "FOLLOW_UP";
}

function longDay(lang: Lang, day: string): string {
  return new Intl.DateTimeFormat(lang === "AR" ? "ar-EG-u-nu-latn" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * The words of a reminder: the child, the vaccine or "follow-up visit", and the date. Nothing else, no diagnosis
 * (vaccinations.md 8). Arabic or English per her account language.
 */
export function reminderText(lang: Lang, childName: string, item: Item): { title: string; body: string } {
  const when = longDay(lang, item.on);
  if (lang === "AR") {
    const what = item.vaccine ? `تطعيم ${item.vaccine.name} (الجرعة ${item.vaccine.doseNumber})` : "زيارة المتابعة";
    return {
      title: `تذكير لـ${childName}`,
      body: item.overdue ? `${what} كان موعده ${when}. احجزي زيارة عندما تستطيعين.` : `${what} موعده ${when}.`,
    };
  }
  const what = item.vaccine ? `${item.vaccine.name} (dose ${item.vaccine.doseNumber})` : "Follow-up visit";
  return {
    title: `Reminder for ${childName}`,
    body: item.overdue ? `${what} was due on ${when}. Book a visit when you can.` : `${what} is due on ${when}.`,
  };
}
