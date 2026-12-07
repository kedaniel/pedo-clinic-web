// Book a visit (ui.md 7): pick the reason and a preferred day; WhatsApp opens to the child's registered branch
// with the message filled in. The receptionist confirms the time there. No booking is stored (Q15).
import type { ChildSummary } from "@pedo/shared";
import { useState } from "react";
import { ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { useMyChildren } from "../../hooks/use-guardian.ts";
import { childName, formatWeekday, useLang } from "../../i18n/i18n.ts";
import { BOOKING_REASONS, bookingDays, whatsappUrl } from "./models.ts";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-12 rounded-control px-4 font-extrabold ${selected ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
    >
      {children}
    </button>
  );
}

function BookForm({ child, today }: { child: ChildSummary; today: string }) {
  const { lang, t } = useLang();
  const [reason, setReason] = useState<(typeof BOOKING_REASONS)[number]>(BOOKING_REASONS[0]);
  const days = bookingDays(today);
  const [day, setDay] = useState(days[0] ?? today);
  const message = t("book.message", {
    name: childName(lang, child),
    reason: t(reason),
    day: formatWeekday(lang, day, "long"),
  });
  return (
    <Page title={t("book.title")} back="#/home">
      <Card title={t("book.reason")} tone="peach">
        <div className="flex flex-wrap gap-2">
          {BOOKING_REASONS.map((r) => (
            <Choice key={r} selected={r === reason} onClick={() => setReason(r)}>
              {t(r)}
            </Choice>
          ))}
        </div>
      </Card>
      <Card title={t("book.day")} tone="sky">
        <div className="flex flex-wrap gap-2">
          {days.map((d) => (
            <Choice key={d} selected={d === day} onClick={() => setDay(d)}>
              {formatWeekday(lang, d)}
            </Choice>
          ))}
        </div>
      </Card>
      <ButtonLink href={whatsappUrl(child.branch.whatsappPhone, message)} target="_blank" rel="noreferrer" wide>
        {t("book.open")}
      </ButtonLink>
      <p className="text-center text-text-muted">{t("book.note")}</p>
    </Page>
  );
}

export function BookScreen() {
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return <Async query={children}>{(data) => (current ? <BookForm child={current} today={data.today} /> : null)}</Async>;
}
