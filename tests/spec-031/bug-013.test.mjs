import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as layout from "../../src/game3d/layout.ts";

const vectors = JSON.parse(readFileSync(new URL("vectors-resolution.json", import.meta.url)));
const scene = readFileSync(new URL("../../src/game3d/scene3d.ts", import.meta.url), "utf8");

test("BUG-013 AC-031-38 độ phân giải chỉ phụ thuộc khung, DPR và renderer", () => {
  for (const [args, expected] of vectors) {
    assert.equal(layout.renderPixelRatio(...args), expected, JSON.stringify(args));
  }
  assert.equal(layout.renderPixelRatio(NaN, Infinity, NaN, false), 1);
});

test("BUG-013 AC-031-38 khi FPS thấp chỉ tắt hiệu ứng, không thu canvas xuống 840 × 472", () => {
  assert.equal(layout.chooseQuality(Array(120).fill(30), "high"), "low");
  const frame = scene.slice(scene.indexOf("private frame="), scene.indexOf("  destroy()"));
  assert.doesNotMatch(frame, /this\.resize\(|setPixelRatio\(|setSize\(/);
  assert.match(frame, /shadowMap\.enabled\s*=\s*false/);
  assert.match(frame, /scene\.environment\s*=\s*null/);
  const resize = scene.slice(scene.indexOf("private resize()"), scene.indexOf("private lighting("));
  assert.match(resize, /renderPixelRatio\(w,\s*h,\s*devicePixelRatio,\s*this\.software\)/);
  assert.doesNotMatch(resize, /this\.quality/);
});
