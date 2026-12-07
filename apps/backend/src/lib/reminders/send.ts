// The daily reminder run (plan A5): for every guardian who opted in, the items due within 3 days (or overdue for
// up to two weeks) go out once per channel. A row in ReminderSent is claimed before sending and removed if the
// send fails, so a failure is retried on the next run and a success is never repeated.
import type { DueSoon } from "@pedo/shared";
import { config } from "../config.ts";
import { clinicToday, dateOf } from "../days.ts";
import { db } from "../db.ts";
import { listDueSoon } from "../queries/vaccines.ts";
import { sendEmail, sendPush } from "./channels.ts";
import { itemKey, pickReminders, reminderText } from "./pick.ts";

type Item = DueSoon["items"][number];
type Channel = "PUSH" | "EMAIL";
type Subscription = { id: number; endpoint: string; p256dh: string; auth: string };

/** The outside world, injectable so tests never send. Null means the channel is not set up. */
export type Senders = {
  push: ((sub: Subscription, payload: object) => Promise<"sent" | "gone">) | null;
  email: ((to: string, subject: string, text: string) => Promise<void>) | null;
};

function realSenders(): Senders {
  return { push: config().webPush ? sendPush : null, email: config().email ? sendEmail : null };
}

const LOG_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

type Guardian = Awaited<ReturnType<typeof loadGuardians>>[number];

function loadGuardians() {
  return db().user.findMany({
    where: {
      role: "GUARDIAN",
      closedAt: null,
      passwordHash: { not: null },
      OR: [{ pushSubscriptions: { some: {} } }, { emailReminders: true, email: { not: null } }],
    },
    select: {
      id: true,
      language: true,
      email: true,
      emailReminders: true,
      pushSubscriptions: { select: { id: true, endpoint: true, p256dh: true, auth: true } },
      children: { select: { child: { select: { id: true, nameAr: true, nameEn: true } } } },
    },
  });
}

/** Claims the log row; false when this item already went out on this channel. */
async function claim(userId: number, item: Item, channel: Channel): Promise<number | null> {
  try {
    const row = await db().reminderSent.create({
      data: { userId, childId: item.childId, itemKey: itemKey(item), dueOn: dateOf(item.on), channel },
      select: { id: true },
    });
    return row.id;
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return null;
    throw err;
  }
}

async function deliver(g: Guardian, channel: Channel, text: { title: string; body: string }, send: Senders) {
  if (channel === "EMAIL") return send.email!(g.email!, text.title, `${text.body}\n\n${config().webUrl}`);
  const payload = { ...text, url: `${config().webUrl}/#/home` };
  for (const sub of g.pushSubscriptions) {
    if ((await send.push!(sub, payload)) === "gone") await db().pushSubscription.delete({ where: { id: sub.id } });
  }
}

function channelsOf(g: Guardian, send: Senders): Channel[] {
  const out: Channel[] = [];
  if (send.push && g.pushSubscriptions.length) out.push("PUSH");
  if (send.email && g.emailReminders && g.email) out.push("EMAIL");
  return out;
}

async function remindGuardian(g: Guardian, today: string, send: Senders): Promise<number> {
  const channels = channelsOf(g, send);
  if (!channels.length) return 0;
  const due = await listDueSoon({ userId: g.id, role: "GUARDIAN" }, today);
  const names = new Map(g.children.map(({ child }) => [child.id, child]));
  let sent = 0;
  for (const item of pickReminders(due.items, today)) {
    const child = names.get(item.childId);
    if (!child) continue;
    const name = g.language === "EN" && child.nameEn ? child.nameEn : child.nameAr;
    const text = reminderText(g.language, name, item);
    for (const channel of channels) {
      const claimed = await claim(g.id, item, channel);
      if (claimed === null) continue;
      try {
        await deliver(g, channel, text, send);
        sent += 1;
      } catch (err) {
        await db().reminderSent.delete({ where: { id: claimed } });
        console.error(`Reminder ${channel} for user ${g.id} failed:`, err);
      }
    }
  }
  return sent;
}

/** Sends what is due and sweeps old log rows. Returns how many reminders went out. */
export async function sendDueReminders(now = new Date(), send: Senders = realSenders()): Promise<number> {
  await db().reminderSent.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - LOG_DAYS * DAY_MS) } } });
  if (!send.push && !send.email) return 0;
  const today = clinicToday(now);
  let sent = 0;
  for (const g of await loadGuardians()) sent += await remindGuardian(g, today, send);
  return sent;
}
