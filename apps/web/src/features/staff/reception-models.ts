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

/** The link a QR code or message carries: the join or reset screen with the code already filled in. */
export function codeLink(kind: "invite" | "reset", code: string, site: string): string {
  return `${site}/#/${kind === "invite" ? "join" : "reset"}?code=${encodeURIComponent(code)}`;
}

/** The invitation or reset message, in Arabic and English, with the code and where to use it (roles.md 5-6). */
export function codeMessage(kind: "invite" | "reset", code: string, site: string): string {
  const c = formatCode(code);
  const link = codeLink(kind, code, site);
  if (kind === "invite") {
    return [
      `أهلاً بك في تطبيق العيادة. اضغطي على الرابط لاختيار كلمة المرور: ${link}`,
      `أو افتحي ${site} واختاري "معي كود دعوة" واكتبي الكود: ${c}`,
      "الكود صالح لمدة 7 أيام ولمرة واحدة.",
      `Welcome to the clinic app. Tap the link to choose your password: ${link}`,
      `Or open ${site}, choose "I have an invitation code" and enter: ${c}`,
      "The code works once, for 7 days.",
    ].join("\n");
  }
  return [
    `كود إعادة تعيين كلمة المرور: ${c} (صالح 24 ساعة). اضغطي على الرابط: ${link}`,
    `أو افتحي ${site} واختاري "معي كود إعادة التعيين".`,
    `Password reset code: ${c} (valid for 24 hours). Tap the link: ${link}`,
    `Or open ${site} and choose "I have a reset code".`,
  ].join("\n");
}

/** Why a birth date cannot be registered (DR-72): empty, or after today. */
export function birthDateIssue(birthDate: string, today: string): "MISSING" | "FUTURE" | null {
  if (birthDate === "") return "MISSING";
  return birthDate > today ? "FUTURE" : null;
}
