import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as layout from "../../src/game3d/layout.ts";

test("AC-031-30 góc hội thoại chỉ thay đổi khi NPC và người chơi che nhau", () => {
  const vectors = JSON.parse(readFileSync("tests/spec-031/vectors-dialogue.json"));
  for (const [input, degrees] of vectors) {
    assert.equal(layout.dialogueOffset(...input), degrees, JSON.stringify(input));
  }
});
