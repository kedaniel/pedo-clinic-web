// The welcome band at the top of Today's queue (Karen, 2026-12-11): greeting, today's date and branch on one side,
// three counters on the other that filter the queue; urgent turns amber only above zero (Karen, 2026-12-12).
// Butter with the sign-in page's hills; text stays at AA.
import { Hills } from "../../design/art.tsx";
import { useSession } from "../../hooks/use-session.ts";
import { useLang, type Lang } from "../../i18n/i18n.ts";

export type QueueFilter = "waiting" | "inRoom" | "urgent";
export type Counts = Record<QueueFilter, number>;

/** "Friday 11 December" / "الجمعة 11 ديسمبر", without the comma Intl puts after the weekday. */
function longDay(lang: Lang, day: string): string {
  const parts = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(new Date(`${day}T00:00:00Z`));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

function Star({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`inline-block size-4 fill-surface ${className}`}>
      <path d="M10 1l2.6 6 6.4.5-4.9 4.2 1.5 6.3L10 14.6 4.4 18l1.5-6.3L1 7.5 7.4 7z" />
    </svg>
  );
}

const COUNTERS: { key: QueueFilter; label: "desk.waiting" | "desk.inRoom" | "queue.urgent" }[] = [
  { key: "waiting", label: "desk.waiting" },
  { key: "inRoom", label: "desk.inRoom" },
  { key: "urgent", label: "queue.urgent" },
];

type Props = {
  today: string;
  branch: string;
  counts: Counts;
  filter: QueueFilter | null;
  onFilter: (f: QueueFilter | null) => void;
};

export function WelcomeBand({ today, branch, counts, filter, onFilter }: Props) {
  const { lang, t } = useLang();
  const name = useSession()?.user.name ?? "";
  // The device's clock: the clinic and its staff are in one time zone.
  const greeting = new Date().getHours() < 12 ? "brand.morning" : "brand.evening";
  return (
    <section className="relative flex min-h-[140px] flex-wrap items-start justify-between gap-3 overflow-hidden rounded-[24px] bg-butter px-5 pt-4 pb-14 text-text">
      <Hills className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full" />
      <div className="relative grid gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-black">
          {t(greeting, { name })}
          {/* The stars sit beside the greeting, so they never cover the counters (Karen, 2026-12-12). */}
          <span aria-hidden="true" className="inline-flex items-end gap-1">
            <Star className="size-3" />
            <Star />
            <Star className="size-3" />
          </span>
        </h2>
        <p className="font-bold">
          {longDay(lang, today)} · {branch}
        </p>
      </div>
      <div role="group" aria-label={t("brand.counters")} className="relative flex flex-wrap gap-2">
        {COUNTERS.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={filter === c.key}
            onClick={() => onFilter(filter === c.key ? null : c.key)}
            className={`min-h-9 rounded-control px-3 text-sm font-extrabold ${c.key === "urgent" && counts.urgent > 0 ? "bg-attention text-on-attention" : "bg-surface text-text"} ${filter === c.key ? "ring-4 ring-primary" : ""}`}
          >
            {t(c.label)} {counts[c.key]}
          </button>
        ))}
      </div>
    </section>
  );
}
