import type { ReactNode } from "react";

type IconName = "home" | "vaccines" | "visits" | "guide" | "me";

const ICONS: Record<IconName, ReactNode> = {
  home: <path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" />,
  vaccines: <path d="M12 3 L14.5 9 L21 9.5 L16 13.5 L17.5 20 L12 16.5 L6.5 20 L8 13.5 L3 9.5 L9.5 9 Z" />,
  visits: <path d="M6 3 H15 L19 7 V21 H6 Z M9 11 H16 M9 15 H16" />,
  guide: <path d="M3 5 C7 4 10 5 12 7 C14 5 17 4 21 5 V19 C17 18 14 19 12 20 C10 19 7 18 3 19 Z M12 7 V20" />,
  me: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21 C5 16 8 14 12 14 C16 14 19 16 20 21" />
    </>
  ),
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <g className="stroke-current" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {ICONS[name]}
      </g>
    </svg>
  );
}

export type NavItem = { href: string; label: string; icon: IconName; active: boolean };

/** Bottom navigation with five labelled icons (ui.md 5). Hidden when printing. */
export function BottomNav({ items, label }: { items: NavItem[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="no-print fixed inset-x-0 bottom-0 z-10 border-t-2 border-surface-sunken bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-bold ${
                item.active ? "text-primary" : "text-text-muted"
              }`}
            >
              <span className={`rounded-control px-4 py-0.5 ${item.active ? "bg-mint" : ""}`}>
                <Icon name={item.icon} />
              </span>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
