// Builds packages/shared/src/growth/who-lms.json from the WHO's own published tables (run by hand, once):
//   0-5 years: WHO Child Growth Standards (github.com/WorldHealthOrganization/anthro, data-raw/growthstandards)
//   5-19 years: WHO Growth Reference 2007 (github.com/WorldHealthOrganization/anthroplus, same folder)
// The 0-5 tables are daily; we keep every 7th day (and the last), which changes no percentile line visibly.
// Usage: node scripts/build-who-growth.mjs
import { writeFileSync } from "node:fs";

const RAW = "https://raw.githubusercontent.com/WorldHealthOrganization";
const SOURCES = {
  weight: [
    `${RAW}/anthro/master/data-raw/growthstandards/weianthro.txt`,
    `${RAW}/anthroplus/master/data-raw/growthstandards/wfawho2007.txt`,
  ],
  height: [
    `${RAW}/anthro/master/data-raw/growthstandards/lenanthro.txt`,
    `${RAW}/anthroplus/master/data-raw/growthstandards/hfawho2007.txt`,
  ],
  head: [`${RAW}/anthro/master/data-raw/growthstandards/hcanthro.txt`, null],
  bmi: [
    `${RAW}/anthro/master/data-raw/growthstandards/bmianthro.txt`,
    `${RAW}/anthroplus/master/data-raw/growthstandards/bfawho2007.txt`,
  ],
};
const DAYS_PER_MONTH = 30.4375;
const UNDER_FIVE_UNTIL = 1826; // 60 months: the 5-19 reference takes over here

async function rows(url) {
  const text = await (await fetch(url)).text();
  return text
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split("\t"))
    .map(([sex, age, l, m, s]) => ({ sex: Number(sex), age: Number(age), lms: [Number(l), Number(m), Number(s)] }));
}

const out = {};
for (const [name, [young, older]] of Object.entries(SOURCES)) {
  const table = { 1: [], 2: [] };
  const under = (await rows(young)).filter((r) => r.age <= UNDER_FIVE_UNTIL);
  const last = Math.max(...under.map((r) => r.age));
  for (const r of under) if (r.age % 7 === 0 || r.age === last) table[r.sex].push([r.age, ...r.lms]);
  if (older) {
    for (const r of await rows(older)) {
      const day = Math.round(r.age * DAYS_PER_MONTH);
      if (day > UNDER_FIVE_UNTIL) table[r.sex].push([day, ...r.lms]);
    }
  }
  out[name] = table;
}
writeFileSync(new URL("../packages/shared/src/growth/who-lms.json", import.meta.url), JSON.stringify(out) + "\n");
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [v[1].length, v[1].at(-1)[0]]])));
