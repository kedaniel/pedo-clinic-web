import assert from "node:assert/strict";
import { test } from "node:test";
import { STAGES } from "./guide.ts";

test("every guide topic has a tip in English and Arabic, never a placeholder", () => {
  for (const stage of STAGES) {
    for (const topic of stage.topics) {
      for (const text of [topic.body.en, topic.body.ar]) {
        assert.ok(text.length > 30, `${stage.id} ${topic.title.en}`);
        assert.ok(!text.includes("clinic to provide"), `${stage.id} ${topic.title.en}`);
      }
    }
  }
});
