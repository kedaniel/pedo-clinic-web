// A small reader for prisma/schema.prisma, enough for the conformance test and the ERD. No dependency.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Field = { name: string; type: string; optional: boolean; list: boolean; attrs: string };
type Model = {
  name: string;
  kind: "normal" | "append-only" | "link" | "system";
  fields: Field[];
  blockAttrs: string[];
  sqlOnly: string[];
};

const SCHEMA_PATH = fileURLToPath(new URL("../prisma/schema.prisma", import.meta.url));
export const MIGRATIONS_DIR = fileURLToPath(new URL("../prisma/migrations/", import.meta.url));

const MODEL_RE = /((?:^(?:\/\/\/?).*\n)*)^model (\w+) \{\n([\s\S]*?)^\}/gm;

function parseKind(comments: string): Model["kind"] {
  const match = /\/\/\/ kind: (append-only|link|system)/.exec(comments);
  return (match?.[1] as Model["kind"] | undefined) ?? "normal";
}

function parseField(line: string): Field | null {
  const match = /^(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$/.exec(line);
  if (!match) return null;
  const [, name, type, list, optional, attrs] = match as unknown as string[];
  return { name: name!, type: type!, list: Boolean(list), optional: Boolean(optional), attrs: attrs ?? "" };
}

export function readModels(source = readFileSync(SCHEMA_PATH, "utf8")): Model[] {
  const models: Model[] = [];
  for (const m of source.matchAll(MODEL_RE)) {
    const comments = m[1] ?? "";
    const body = (m[3] ?? "").split("\n").map((l) => l.trim());
    const lines = body.filter((l) => l && !l.startsWith("//"));
    models.push({
      name: m[2]!,
      kind: parseKind(comments),
      fields: lines.filter((l) => !l.startsWith("@@")).flatMap((l) => parseField(l) ?? []),
      blockAttrs: lines.filter((l) => l.startsWith("@@")),
      sqlOnly: [...comments.matchAll(/^\/\/ SQL-only (?:check|index) (\w+):/gm)].map((x) => x[1]!),
    });
  }
  return models;
}

/** Fields on this model that hold a foreign key (from @relation(fields: [...])). */
export function foreignKeys(model: Model): string[] {
  return model.fields.flatMap((f) => {
    const match = /@relation\([^)]*fields:\s*\[([^\]]+)\]/.exec(f.attrs);
    return match ? match[1]!.split(",").map((s) => s.trim()) : [];
  });
}

/** First column of every index, unique or primary key on the model. */
export function leadingIndexedColumns(model: Model): Set<string> {
  const cols = new Set<string>();
  for (const f of model.fields) if (/@id\b|@unique\b/.test(f.attrs)) cols.add(f.name);
  for (const a of model.blockAttrs) {
    const match = /^@@(?:index|unique|id)\(\[\s*(\w+)/.exec(a);
    if (match) cols.add(match[1]!);
  }
  return cols;
}
