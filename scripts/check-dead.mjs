// Fails on exports nothing imports (TypeScript compiler API, no extra dependency).
// An export used only inside its own file should not be exported. Entry points go in check-dead.allow.json
// with a reason.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import ts from "typescript";
import { isGenerated, repoFiles } from "./files.mjs";

const SOURCE = /^(apps\/[^/]+|packages\/[^/]+)\/.*\.(ts|tsx)$/;
const PACKAGES = { "@pedo/shared": "packages/shared/src/index.ts" };
const allow = JSON.parse(readFileSync("scripts/check-dead.allow.json", "utf8"));

const files = repoFiles().filter((f) => SOURCE.test(f) && !isGenerated(f) && existsSync(f));
const exportsOf = new Map(); // file -> Set(name)
const used = new Set(); // `${file}#${name}`
const wholeModule = new Set(); // files imported with `import *` or `export *`

function resolve(from, spec) {
  if (PACKAGES[spec]) return PACKAGES[spec];
  if (!spec.startsWith(".")) return null;
  const base = normalize(join(dirname(from), spec));
  for (const c of [base, base.replace(/\.js$/, ".ts"), `${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
    if (files.includes(c)) return c;
  }
  return null;
}

function hasExport(node) {
  return ts.getModifiers?.(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;
}

function declaredNames(node) {
  if (ts.isVariableStatement(node)) return node.declarationList.declarations.map((d) => d.name.getText());
  const isDefault = ts.getModifiers?.(node)?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
  if (isDefault) return ["default"];
  return node.name ? [node.name.getText()] : [];
}

function markSpecifiers(target, clause) {
  if (!target) return;
  if (!clause) return wholeModule.add(target);
  if (clause.name) used.add(`${target}#default`);
  const named = clause.namedBindings;
  if (named && ts.isNamespaceImport(named)) wholeModule.add(target);
  if (named && ts.isNamedImports(named)) {
    for (const el of named.elements) used.add(`${target}#${(el.propertyName ?? el.name).getText()}`);
  }
}

function visitStatement(file, node, names) {
  if (ts.isImportDeclaration(node)) {
    markSpecifiers(resolve(file, node.moduleSpecifier.text), node.importClause);
  } else if (ts.isExportDeclaration(node)) {
    const target = node.moduleSpecifier ? resolve(file, node.moduleSpecifier.text) : null;
    if (!node.exportClause) return target && wholeModule.add(target);
    for (const el of node.exportClause.elements) {
      names.add(el.name.getText());
      if (target) used.add(`${target}#${(el.propertyName ?? el.name).getText()}`);
    }
  } else if (ts.isExportAssignment(node)) {
    names.add("default");
  } else if (hasExport(node)) {
    for (const n of declaredNames(node)) names.add(n);
  }
}

for (const file of files) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const names = new Set();
  for (const node of source.statements) visitStatement(file, node, names);
  exportsOf.set(file, names);
}

const dead = [];
for (const [file, names] of exportsOf) {
  if (wholeModule.has(file)) continue;
  for (const name of names) {
    const key = `${file}#${name}`;
    if (!used.has(key) && !allow[key]) dead.push(key);
  }
}

for (const d of dead) console.error(`dead export: ${d}`);
if (dead.length) process.exit(1);
console.log("check:dead ok");
