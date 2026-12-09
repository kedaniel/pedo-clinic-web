// The receptionist's daily call list (vaccinations.md 7-8): every vaccine dose or follow-up due from today to
// REMINDER_DAYS_AHEAD days ahead, one row per guardian, child and day (guardians with an open account and a mobile
// number), with the WhatsApp message written in her language. The message names the vaccine or follow-up and the date, nothing else.
import { addDays, REMINDER_DAYS_AHEAD, type CallList } from "@pedo/shared";
import { db } from "../db.ts";
import { listDueSoon } from "../queries/vaccines.ts";
import { reminderText } from "../reminders/pick.ts";

export async function readCallList(today: string): Promise<CallList> {
  const last = addDays(today, REMINDER_DAYS_AHEAD);
  // Staff scope: every child. The receptionist reads no clinical detail beyond the vaccine name and date.
  const due = await listDueSoon({ userId: 0, role: "RECEPTIONIST" }, today);
  const items = due.items.filter((i) => !i.overdue && i.on >= today && i.on <= last);
  const children = await db().child.findMany({
    where: { id: { in: [...new Set(items.map((i) => i.childId))] } },
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      branchId: true,
      guardians: {
        where: { guardian: { closedAt: null, phone: { not: null } } },
        orderBy: { guardianId: "asc" },
        select: { guardian: { select: { id: true, name: true, phone: true, language: true } } },
      },
    },
  });
  const byId = new Map(children.map((c) => [c.id, c]));
  const rows = new Map<string, CallList["items"][number]>();
  for (const item of items) {
    const child = byId.get(item.childId);
    for (const { guardian: g } of child?.guardians ?? []) {
      const key = `${g.id}:${item.childId}:${item.on}`;
      const due = {
        kind: item.kind,
        vaccine: item.vaccine && { name: item.vaccine.name, doseNumber: item.vaccine.doseNumber },
      };
      const name = g.language === "EN" && child!.nameEn ? child!.nameEn : child!.nameAr;
      const { title, body } = reminderText(g.language, name, item);
      const row = rows.get(key);
      if (row) {
        row.due.push(due);
        row.message += `\n${body}`;
        continue;
      }
      rows.set(key, {
        child: { id: child!.id, nameAr: child!.nameAr, nameEn: child!.nameEn },
        branchId: child!.branchId,
        on: item.on,
        due: [due],
        guardian: { id: g.id, name: g.name, phone: g.phone!, language: g.language },
        message: `${title}\n${body}`,
      });
    }
  }
  return { today, items: [...rows.values()] };
}
