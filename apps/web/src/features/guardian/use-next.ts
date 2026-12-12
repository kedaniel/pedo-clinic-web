// What a child should come in for next, shared by Home's next-up card and the family card.
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { useVaccineTimeline } from "../../hooks/use-guardian.ts";
import { isolate, useLang } from "../../i18n/i18n.ts";
import { nextUp, vaccinePath } from "./models.ts";

type Next = { what: string; on: string; overdue: boolean; href: string };

/**
 * The next thing to come in for: a due-soon item first, else the next planned vaccine however far away.
 * `undefined` while the vaccines are still loading, so nobody reads "nothing due" before the data arrives.
 */
export function useNext(dueSoon: DueSoon, child: ChildSummary): Next | null | undefined {
  const { t } = useLang();
  const timeline = useVaccineTimeline(child.id);
  const item = nextUp(dueSoon, child.id);
  if (item) {
    const what = item.vaccine
      ? `${isolate(item.vaccine.name)} · ${t("vaccines.dose", { n: item.vaccine.doseNumber })}`
      : t("home.followUp");
    return { what, on: item.on, overdue: item.overdue, href: item.vaccine ? "#/vaccines" : "#/visits" };
  }
  if (!timeline.data) return timeline.isError ? null : undefined;
  const stop = vaccinePath(timeline.data).next;
  if (!stop || stop.dose.status === "SKIPPED") return null;
  const what = `${isolate(stop.name)} · ${t("vaccines.dose", { n: stop.doseNumber })}`;
  return { what, on: stop.dose.on, overdue: stop.dose.status === "OVERDUE", href: "#/vaccines" };
}
