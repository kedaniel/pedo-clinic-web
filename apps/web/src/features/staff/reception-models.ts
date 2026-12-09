// Pure models for the receptionist's screens (plan C). No React, no fetch: tested with node --test.
import { formatCode, normalizePhone } from "@pedo/shared";

/** A WhatsApp click-to-chat link: opens the chat on the clinic phone with the message written; she presses send. */
export function whatsappLink(phone: string, message?: string): string {
  const e164 = normalizePhone(phone) ?? phone;
  const chat = `https://wa.me/${e164.replace(/\D/g, "")}`;
  return message ? `${chat}?text=${encodeURIComponent(message)}` : chat;
}

/** A phone call link to the guardian's registered number; on a phone it opens the dialler. */
export function callLink(phone: string): string {
  const e164 = normalizePhone(phone) ?? phone;
  return `tel:${e164.replace(/[^\d+]/g, "")}`;
}

/** The invitation or reset message, in Arabic and English, with the code and where to use it (roles.md 5-6). */
export function codeMessage(kind: "invite" | "reset", code: string, site: string): string {
  const c = formatCode(code);
  if (kind === "invite") {
    return [
      `أهلاً بك في تطبيق العيادة. افتحي ${site} واختاري "معي كود دعوة" واكتبي الكود: ${c}`,
      "الكود صالح لمدة 7 أيام ولمرة واحدة.",
      `Welcome to the clinic app. Open ${site}, choose "I have an invitation code" and enter: ${c}`,
      "The code works once, for 7 days.",
    ].join("\n");
  }
  return [
    `كود إعادة تعيين كلمة المرور: ${c} (صالح 24 ساعة). افتحي ${site} واختاري "معي كود إعادة التعيين".`,
    `Password reset code: ${c} (valid for 24 hours). Open ${site} and choose "I have a reset code".`,
  ].join("\n");
}
