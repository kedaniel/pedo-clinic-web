// Builds packages/shared/src/growth/cdc-lms.json, the CDC 2000 weight and stature tables from 2 to 20 years (run by
// hand, once). Source: `cdc_ref_data` in the CDC's own R package, github.com/CDC-DNPAO/cdcanthro, whose numbers come
// from cdc.gov/growthcharts/percentile_data_files.htm (US government data, public domain). It is an R data file, so
// export it to CSV first, for example with Python's `rdata`: read_rda(path)["cdc_ref_data"].to_csv("cdc.csv").
// Usage: node scripts/build-cdc-growth.mjs cdc.csv
import { readFileSync, writeFileSync } from "node:fs";

const DAYS_PER_MONTH = 30.4375;
const [head, ...lines] = readFileSync(process.argv[2], "utf8").trim().split("\n");
const columns = head.trim().split(",");
const rows = lines.map((line) => Object.fromEntries(line.split(",").map((v, i) => [columns[i], Number(v)])));
const round = (v) => Number(v.toPrecision(7));

const tableOf = (letter, sex) =>
  rows
    .filter((r) => r.sexn === sex)
    .sort((a, b) => a.age - b.age)
    .map((r) => [round(r.age * DAYS_PER_MONTH), ...["l", "m", "s"].map((k) => round(r[`${letter}${k}`]))]);

const out = {
  weight: { 1: tableOf("w", 1), 2: tableOf("w", 2) },
  height: { 1: tableOf("h", 1), 2: tableOf("h", 2) },
};
writeFileSync(new URL("../packages/shared/src/growth/cdc-lms.json", import.meta.url), JSON.stringify(out) + "\n");
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [v[1].length, v[1].at(-1)[0]]])));
