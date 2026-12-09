import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMedicinesCsv } from "./medicines.ts";

const HEADER = "generic_name,trade_name,strength,group,dose_per_kg_mg,max_single_dose_mg,max_daily_dose_mg";

test("the import reads good rows, quotes and blanks, and names bad lines", () => {
  const csv = [
    `\uFEFF${HEADER}`,
    'Paracetamol,Demo-Para,"120 mg, 5 ml",Analgesics,15,500,2000',
    "Cetirizine,Demo-Cetri,5 mg / 5 ml,Antihistamines,,,",
    ",Nameless,1 mg,X,1,1,1",
    "Ibuprofen,Demo-Ibu,100 mg / 5 ml,NSAIDs,abc,,",
    "",
  ].join("\r\n");
  const { rows, errors } = parseMedicinesCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]!.strength, "120 mg, 5 ml");
  assert.equal(rows[1]!.dosePerKgMg, null);
  assert.deepEqual(
    errors.map((e) => e.line),
    [4, 5],
  );
});

test("a file without the expected header is refused at line 1", () => {
  const { rows, errors } = parseMedicinesCsv("name,strength\nx,y");
  assert.equal(rows.length, 0);
  assert.equal(errors[0]!.line, 1);
});
