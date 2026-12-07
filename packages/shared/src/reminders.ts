// Reminder settings (plan A5, vaccinations.md 7): opt-in browser push and email on top of the in-app list.
import { z } from "zod";

/** What the Me screen needs. A channel the server is not set up for comes back unavailable. */
export const reminderSettingsSchema = z.object({
  /** The VAPID public key browsers subscribe with; null when push is not set up on the server. */
  pushKey: z.string().nullable(),
  emailAvailable: z.boolean(),
  email: z.string().nullable(),
  emailReminders: z.boolean(),
});

export const emailRemindersRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)).nullable(),
  enabled: z.boolean(),
});

/** A browser's PushSubscription.toJSON(), as the Push API gives it. */
export const pushSubscriptionRequestSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export const pushEndpointRequestSchema = z.object({ endpoint: z.string().max(1000) });

/** Push and email go out for items due within this many days, and once per item and channel. */
export const REMINDER_DAYS_AHEAD = 3;

export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;
