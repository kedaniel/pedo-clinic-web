// Hash routes of the staff app (plan B). Pure, so the parser is tested without a browser.

export type StaffRoute =
  | { name: "queue" }
  | { name: "children" }
  | { name: "medicines" }
  | { name: "vaccines" }
  | { name: "child"; id: number }
  | { name: "visit"; id: number }
  | { name: "print"; id: number };

export function parseStaffRoute(hash: string): StaffRoute {
  const path = hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const [head = "", id] = path.split("/");
  if (head === "children" && id && /^\d+$/.test(id)) return { name: "child", id: Number(id) };
  if (head === "visits" && id && /^\d+$/.test(id)) return { name: "visit", id: Number(id) };
  if (head === "print" && id && /^\d+$/.test(id)) return { name: "print", id: Number(id) };
  if (head === "children") return { name: "children" };
  if (head === "medicines") return { name: "medicines" };
  if (head === "vaccines") return { name: "vaccines" };
  return { name: "queue" };
}

export function staffHref(route: StaffRoute): string {
  if (route.name === "child") return `#/children/${route.id}`;
  if (route.name === "visit") return `#/visits/${route.id}`;
  if (route.name === "print") return `#/print/${route.id}`;
  return `#/${route.name}`;
}
