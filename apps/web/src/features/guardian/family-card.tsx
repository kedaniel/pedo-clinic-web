// "Coming up for your family" (Karen chose option C, 2026-12-11): one line per child with the next vaccine or visit,
// so no child's due date hides behind the switcher. Tapping a line shows that child below. Hidden for one child.
import type { ChildSummary, DueSoon } from "@pedo/shared";
import { Avatar } from "../../design/art.tsx";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { selectChild } from "./selected-child.ts";
import { useNext } from "./use-next.ts";

function FamilyLine({ child, dueSoon, current }: { child: ChildSummary; dueSoon: DueSoon; current: boolean }) {
  const { lang, t } = useLang();
  const next = useNext(dueSoon, child);
  const when = next
    ? next.overdue
      ? t("home.overdue", { date: formatDay(lang, next.on) })
      : formatDay(lang, next.on)
    : "";
  return (
    <li>
      <button
        type="button"
        aria-pressed={current}
        onClick={() => selectChild(child.id)}
        className={`flex w-full items-center gap-3 rounded-card p-3 text-start ${next?.overdue ? "bg-attention text-on-attention" : "bg-surface"} ${current ? "ring-2 ring-primary" : ""}`}
      >
        <Avatar kind={child.avatar} colour={child.colour} size={40} />
        <span className="grid min-w-0">
          <span className="font-black">{childName(lang, child)}</span>
          <span className="truncate text-sm font-bold">{next ? `${next.what} · ${when}` : t("home.nothingDue")}</span>
        </span>
      </button>
    </li>
  );
}

export function FamilyCard({
  items,
  current,
  dueSoon,
}: {
  items: ChildSummary[];
  current: ChildSummary;
  dueSoon: DueSoon;
}) {
  const { t } = useLang();
  if (items.length < 2) return null;
  return (
    <section className="grid gap-2 rounded-card bg-mint p-4">
      <h2 className="text-lg font-black">{t("home.family")}</h2>
      <ul className="grid gap-2">
        {items.map((c) => (
          <FamilyLine key={c.id} child={c} dueSoon={dueSoon} current={c.id === current.id} />
        ))}
      </ul>
    </section>
  );
}
