// The two outside channels. Each is off when its settings are missing (config.ts), so local work and tests need
// neither. Only the send functions talk to the outside world.
import nodemailer, { type Transporter } from "nodemailer";
import { sendNotification, WebPushError } from "web-push";
import { config } from "../config.ts";

type Subscription = { endpoint: string; p256dh: string; auth: string };

/** "sent", or "gone" when the push service says the browser unsubscribed (the caller deletes it). */
export async function sendPush(sub: Subscription, payload: object): Promise<"sent" | "gone"> {
  const push = config().webPush;
  if (!push) throw new Error("Push is not set up.");
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      {
        vapidDetails: { subject: push.subject, publicKey: push.publicKey, privateKey: push.privateKey },
        TTL: 24 * 60 * 60,
      },
    );
    return "sent";
  } catch (err) {
    if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) return "gone";
    throw err;
  }
}

let transport: Transporter | undefined;

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const email = config().email;
  if (!email) throw new Error("Email is not set up.");
  transport ??= nodemailer.createTransport(email.smtpUrl);
  await transport.sendMail({ from: email.from, to, subject, text });
}
