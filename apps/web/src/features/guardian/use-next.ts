// What a child should come in for next, shared by Home's next-up card and the family card.
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { useLang } from "../../i18n/i18n.ts";
import { nextUp, vaccinePath } from "./models.ts";

type Next = { what: string; on: string; overdue: boolean; href: string };

/** The next thing to come in for: a due-soon item first, else the next planned vaccine however far away. */
export function useNext(dueSoon: DueSoon, child: ChildSummary): Next | null {
  const { t } = useLang();
  const timeline = useVaccineTimeline(child.id);
  const item = nextUp(dueSoon, child.id);
  if (item) {
    const what = item.vaccine
      ? `${item.vaccine.name} · ${t("vaccines.dose", { n: item.vaccine.doseNumber })}`
      : t("home.followUp");
    return { what, on: item.on, overdue: item.overdue, href: item.vaccine ? "#/vaccines" : "#/visits" };
  }
  const stop = timeline.data ? vaccinePath(timeline.data).next : null;
  if (!stop || stop.dose.status === "SKIPPED") return null;
  const what = `${stop.name} · ${t("vaccines.dose", { n: stop.doseNumber })}`;
  return { what, on: stop.dose.on, overdue: stop.dose.status === "OVERDUE", href: "#/vaccines" };
}
