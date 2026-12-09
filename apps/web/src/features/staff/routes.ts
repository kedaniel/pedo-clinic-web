// Hash routes of the staff app (plan B). Pure, so the parser is tested without a browser.

export type StaffRoute = { name: "queue" } | { name: "children" } | { name: "child"; id: number };

export function parseStaffRoute(hash: string): StaffRoute {
  const path = hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const [head = "", id] = path.split("/");
  if (head === "children" && id && /^\d+$/.test(id)) return { name: "child", id: Number(id) };
  if (head === "children") return { name: "children" };
  return { name: "queue" };
}

export function staffHref(route: StaffRoute): string {
  return route.name === "child" ? `#/children/${route.id}` : `#/${route.name}`;
}
