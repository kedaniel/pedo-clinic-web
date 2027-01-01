// Hash routes of the staff app (plans B and C). Pure, so the parser is tested without a browser.

export type FinanceTab = "report" | "expenses" | "prices";

export type StaffRoute =
  | { name: "queue" }
  | { name: "children" }
  | { name: "medicines" }
  | { name: "vaccines" }
  | { name: "desk" }
  | { name: "calls" }
  | { name: "register" }
  | { name: "my-expenses" }
  | { name: "letterhead" }
  | { name: "finance"; tab: FinanceTab }
  | { name: "child"; id: number }
  | { name: "visit"; id: number }
  | { name: "print"; id: number }
  | { name: "bill"; id: number }
  | { name: "vaccine-card"; id: number };

const BY_ID = {
  children: "child",
  visits: "visit",
  print: "print",
  bill: "bill",
  "vaccine-card": "vaccine-card",
} as const;
const PLAIN = ["children", "medicines", "vaccines", "desk", "calls", "register", "my-expenses", "letterhead"] as const;

export function parseStaffRoute(hash: string): StaffRoute {
  const path = hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const [head = "", id] = path.split("/");
  const withId = BY_ID[head as keyof typeof BY_ID];
  if (withId && id && /^\d+$/.test(id)) return { name: withId, id: Number(id) };
  const plain = PLAIN.find((p) => p === head);
  if (plain) return { name: plain };
  if (head === "finance") return { name: "finance", tab: id === "expenses" || id === "prices" ? id : "report" };
  return { name: "queue" };
}

export function staffHref(route: StaffRoute): string {
  if (route.name === "child") return `#/children/${route.id}`;
  if (route.name === "visit") return `#/visits/${route.id}`;
  if (route.name === "print") return `#/print/${route.id}`;
  if (route.name === "bill") return `#/bill/${route.id}`;
  if (route.name === "vaccine-card") return `#/vaccine-card/${route.id}`;
  if (route.name === "finance") return route.tab === "report" ? "#/finance" : `#/finance/${route.tab}`;
  return `#/${route.name}`;
}
