// UI sweep for the web app (.claude/skills/ui-sweep/SKILL.md): opens every screen for each role, in English and
// Arabic, light and dark, on a phone and a laptop, saves a screenshot of each, and measures what a screenshot
// hides: sideways scrolling, tap targets, text contrast, console errors and failed requests.
// Read-only: it signs in through the demo switcher and only navigates; it never saves, submits or deletes.
// Runs against the local dev servers with the local demo data (CLAUDE.md "Commands"). Uses the Playwright that
// is installed on the machine (cloud sessions have one); it is not a repo dependency.
//   node scripts/ui-sweep.mjs [--roles=guardian,doctor] [--langs=en] [--themes=light] [--out=/tmp/ui-sweep]
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const arg = (name, fallback) =>
  (process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback).split(",").filter(Boolean);
const BASE = process.env.SWEEP_URL ?? "http://localhost:5173";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error("The sweep runs on localhost only.");

const PHONE = { name: "phone", width: 360, height: 640 };
const LAPTOP = { name: "laptop", width: 1280, height: 800 };

/** Screens per role. `{visit}` is the first visit in today's queue. Sign-in buttons are the demo switcher's. */
const ROLES = {
  "signed-out": { as: null, viewports: [PHONE], screens: ["sign-in", "join", "reset"] },
  guardian: {
    as: /Mona/,
    viewports: [PHONE],
    screens: [
      "home",
      "vaccines",
      "stickers",
      "report-dose",
      "growth",
      "growth-chart",
      "guide",
      "guide/burping",
      "guide/constipation",
      "guide/milestones",
      "guide/toys",
      "guide/cradle-cap",
      "guide/teeth-potty-screens",
      "guide/sea-and-sun",
      "profile",
      "book",
      "visits",
      "me",
    ],
  },
  doctor: {
    as: /^Doctor$/,
    viewports: [LAPTOP, PHONE],
    screens: [
      "queue",
      "children",
      "children/1",
      "register",
      "visits/{visit}",
      "vaccine-card/1",
      "print/1",
      "letterhead",
      "medicines",
      "vaccines",
      "finance",
      "finance/expenses",
      "finance/prices",
    ],
  },
  receptionist: {
    as: /^Receptionist$/,
    viewports: [LAPTOP, PHONE],
    screens: ["desk", "children", "children/1", "register", "calls", "my-expenses", "vaccine-card/1"],
  },
};

const roles = arg("roles", Object.keys(ROLES).join(","));
const langs = arg("langs", "en,ar");
const themes = arg("themes", "light,dark");
const out = join(arg("out", "/tmp/ui-sweep")[0], new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(out, { recursive: true });

/** Runs in the page: what a screenshot cannot prove. Contrast walks up to the first opaque background. */
function measure() {
  const rgb = (s) => (s.match(/[\d.]+/g) ?? []).map(Number);
  const lum = ([r, g, b]) => {
    const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length >= 3 && (c[3] ?? 1) > 0.9) return c;
    }
    return rgb(getComputedStyle(document.body).backgroundColor);
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const label = (el) => (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40);
  const findings = [];
  const width = document.documentElement.scrollWidth;
  if (width > innerWidth + 1)
    findings.push({ kind: "overflow-x", detail: `page is ${width}px wide in ${innerWidth}px` });
  for (const el of document.querySelectorAll("a[href], button, input, select, textarea, [role=tab]")) {
    if (!visible(el) || el.closest("[aria-hidden=true]") || el.closest("p, li > span")) continue;
    // A checkbox or radio inside a label is pressed through the whole label, so measure that.
    const r = ((el.tagName === "INPUT" && el.closest("label")) || el).getBoundingClientRect();
    if (r.height < 24 || (r.width < 24 && el.tagName !== "INPUT"))
      findings.push({ kind: "tap-target", detail: `${label(el)}: ${Math.round(r.width)}×${Math.round(r.height)}px` });
  }
  const seen = new Set();
  for (const el of document.querySelectorAll("body *")) {
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!text || !visible(el) || el.closest("[disabled], [aria-disabled=true], svg")) continue;
    const s = getComputedStyle(el);
    if (Number(s.opacity) < 1) continue;
    const fg = rgb(s.color);
    const bg = bgOf(el);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const r = ratio(fg, bg);
    const key = `${s.color}|${bg}`;
    if (r < (large ? 3 : 4.5) && !seen.has(key)) {
      seen.add(key);
      findings.push({
        kind: "contrast",
        detail: `"${label(el)}" ${s.color} on rgb(${bg.slice(0, 3)}): ${r.toFixed(2)}`,
      });
    }
  }
  return findings;
}

async function signIn(page, as) {
  await page.goto(`${BASE}/`);
  await page.evaluate(() => localStorage.setItem("lang", "en"));
  await page.reload();
  if (!as) return;
  await page.getByRole("button", { name: /Switch profile|تبديل/ }).click();
  await page.getByRole("button", { name: as }).first().click();
  await page.waitForTimeout(2000);
}

async function firstVisit(page) {
  await page.goto(`${BASE}/#/queue`);
  await page.waitForTimeout(1500);
  const href = await page
    .locator('a[href^="#/visits/"]')
    .first()
    .getAttribute("href")
    .catch(() => null);
  return href?.split("/").pop() ?? "1";
}

/** One sign-in per role (sign-in is rate limited); language, theme and size change in place. */
async function sweepRole(browser, role, results) {
  const spec = ROLES[role];
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push({ kind: "console", detail: m.text().slice(0, 160) }));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("/auth/refresh"))
      problems.push({ kind: "http", detail: `${r.status()} ${new URL(r.url()).pathname}` });
  });
  await signIn(page, spec.as);
  const visit = role === "doctor" ? await firstVisit(page) : "1";
  for (const vp of spec.viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const lang of langs) {
      for (const theme of themes) {
        await page.evaluate(
          ([l, t]) => {
            localStorage.setItem("lang", l);
            localStorage.setItem("theme", t);
          },
          [lang, theme],
        );
        for (const screen of spec.screens) {
          const path = screen.replace("{visit}", visit);
          problems.length = 0;
          await page.goto(`${BASE}/#/${path}`);
          await page.reload();
          await page.waitForTimeout(1500);
          const cell = `${vp.name}-${lang}-${theme}`;
          const file = `${role}--${path.replace(/\//g, "_")}--${cell}.png`;
          await page.screenshot({ path: join(out, file), fullPage: true });
          const findings = [...(await page.evaluate(measure)), ...problems];
          results.push({ role, screen: path, cell, file, findings });
          process.stdout.write(findings.length ? "!" : ".");
        }
      }
    }
  }
  await context.close();
}

function contactSheet(results) {
  const rows = results
    .map((r) => {
      const list = r.findings.map((f) => `<li><b>${f.kind}</b> ${f.detail.replace(/</g, "&lt;")}</li>`).join("");
      return `<tr><td>${r.role}<br>${r.screen}<br>${r.cell}</td><td><a href="${r.file}"><img src="${r.file}" width="240"></a></td><td><ul>${list}</ul></td></tr>`;
    })
    .join("\n");
  return `<!doctype html><meta charset="utf-8"><title>UI sweep</title><style>body{font:14px system-ui}td{vertical-align:top;border-bottom:1px solid #ccc;padding:6px}</style><table>${rows}</table>`;
}

const browser = await chromium.launch();
const results = [];
try {
  for (const role of roles) await sweepRole(browser, role, results);
} finally {
  await browser.close();
}
writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2));
writeFileSync(join(out, "index.html"), contactSheet(results));
const count = results.reduce((n, r) => n + r.findings.length, 0);
console.log(`\n${results.length} screenshots, ${count} findings: ${out}/index.html`);
