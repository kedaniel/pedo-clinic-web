// Her reminder channels (plan A5). Push subscriptions belong to the signed-in person; an endpoint seen again
// (the same browser, someone else signed in) moves to the new person, so one browser never gets two people's
// reminders.
import { ErrorCode, type ReminderSettings } from "@pedo/shared";
import { config } from "../config.ts";
import { db } from "../db.ts";
import { ApiError } from "../http/api-error.ts";

export async function reminderSettings(userId: number): Promise<ReminderSettings> {
  const user = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: { email: true, emailReminders: true },
  });
  return {
    pushKey: config().webPush?.publicKey ?? null,
    emailAvailable: config().email !== null,
    email: user.email,
    emailReminders: user.emailReminders,
  };
}

/** Sets or clears her email and the email opt-in. An email that belongs to another account is refused. */
export async function setEmailReminders(
  userId: number,
  input: { email: string | null; enabled: boolean },
): Promise<ReminderSettings> {
  const taken = input.email
    ? await db().user.findFirst({ where: { email: input.email, id: { not: userId } }, select: { id: true } })
    : null;
  if (taken) throw new ApiError(ErrorCode.CONFLICT, "This email belongs to another account.");
  await db().user.update({
    where: { id: userId },
    data: { email: input.email, emailReminders: input.enabled && input.email !== null },
  });
  return reminderSettings(userId);
}

export async function addPushSubscription(
  userId: number,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
): Promise<void> {
  const data = { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth };
  await db().pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: { ...data, endpoint: sub.endpoint },
    update: data,
  });
}

/** Removes this browser's subscription, only if it is hers. */
export async function removePushSubscription(userId: number, endpoint: string): Promise<void> {
  await db().pushSubscription.deleteMany({ where: { userId, endpoint } });
}
