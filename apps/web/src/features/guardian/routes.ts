// Hash routes of the guardian app. Pure, so the parser is tested without a browser.

export type Route =
  | { name: "sign-in" }
  | { name: "join" }
  | { name: "reset" }
  | { name: "welcome" }
  | { name: "home" }
  | { name: "profile" }
  | { name: "book" }
  | { name: "vaccines" }
  | { name: "report-dose" }
  | { name: "visits" }
  | { name: "document"; id: number }
  | { name: "guide" }
  | { name: "booklet"; id: string }
  | { name: "growth" }
  | { name: "growth-chart" }
  | { name: "stickers" }
  | { name: "me" }
  | { name: "catalogue" };

const SIMPLE = new Set<Route["name"]>([
  "sign-in",
  "join",
  "reset",
  "welcome",
  "home",
  "profile",
  "book",
  "vaccines",
  "report-dose",
  "visits",
  "guide",
  "growth",
  "growth-chart",
  "stickers",
  "me",
  "catalogue",
]);

/** Screens anyone can open without signing in. */
export const PUBLIC_ROUTES = new Set<Route["name"]>(["sign-in", "join", "reset", "catalogue"]);

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const [head = "", id] = path.split("/");
  if (head === "documents" && id && /^\d+$/.test(id)) return { name: "document", id: Number(id) };
  if (head === "guide" && id) return { name: "booklet", id };
  if (SIMPLE.has(head as Route["name"])) {
    return { name: head as Exclude<Route["name"], "document" | "booklet"> } as Route;
  }
  return { name: "home" };
}

export function hrefOf(route: Route): string {
  if (route.name === "booklet") return `#/guide/${route.id}`;
  return route.name === "document" ? `#/documents/${route.id}` : `#/${route.name}`;
}
