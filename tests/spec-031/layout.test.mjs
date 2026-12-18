// SPEC-031 — hàm thuần src/game3d/layout.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  chooseQuality, chooseRenderer, isTap,
} from "../../src/game3d/layout.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const V = JSON.parse(readFileSync(join(root, "tests/spec-031/vectors.json"), "utf8"));
/** fps: danh sách [số lần, giá trị] nối liền. */
const expand = (runs) => runs.flatMap(([n, v]) => Array(n).fill(v));
const close = (a, b, msg) => {
  for (const k of Object.keys(b)) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${msg} ${k}: ${a[k]} ≠ ${b[k]}`);
};

test("AC-031-01 toàn bộ conformance vectors đạt", () => {
  for (const [yaw,r,f,x,z] of V.directions) close(nav.relativeMove(yaw,r,f),{x,z},"axes");
  for (const [origin,ray,x,z] of V.rays) close(nav.floorHit(origin,ray),{x,z},"floor");
  for (const v of V.chooseQuality) assert.equal(chooseQuality(expand(v.fps), v.current), v.expect, JSON.stringify(v));
  for (const v of V.chooseRenderer) assert.equal(chooseRenderer(v.has3d, { webgl2: v.webgl2 }), v.expect, JSON.stringify(v));
  for (const v of V.isTap) assert.equal(isTap(v.dx, v.dy, v.ms), v.expect, JSON.stringify(v));
});

import * as nav from "../../src/game3d/navigation.ts";
test("AC-031-02 kiểm biên theo bán kính người", () => {
  const plan={ bounds:[0,0,10,10],blocks:[] };
  assert.equal(nav.canStand(plan,{x:.27,z:2}),false);
  assert.equal(nav.canStand(plan,{x:.29,z:2}),true);
});
test("AC-031-03 đổi hướng theo góc tự do, giữ tốc độ khi đi chéo", () => {
  close(nav.relativeMove(Math.PI/2,0,1),{x:-1,z:0},"yaw");
  const v=nav.relativeMove(.31,1,1);
  assert.ok(Math.abs(Math.hypot(v.x,v.z)-1)<1e-6);
});
test("AC-031-04 tia hướng lên hoặc song song không có điểm sàn", () => {
  for(const y of [0,1]) assert.equal(nav.floorHit({x:1,y:2,z:1},{x:0,y,z:1}),null);
});

test("AC-031-05 chooseQuality theo trung vị 120 khung cuối", () => {
  assert.equal(chooseQuality(Array(119).fill(10), "high"), "high");
  assert.equal(chooseQuality(Array(120).fill(44), "high"), "low");
  assert.equal(chooseQuality(Array(120).fill(60), "low"), "low");
  assert.equal(chooseQuality([...Array(60).fill(30), ...Array(60).fill(60)], "high"), "high");
});

test("AC-031-06 chooseRenderer chỉ chọn three khi có file 3D và WebGL2", () => {
  assert.equal(chooseRenderer(true, { webgl2: true }), "three");
  assert.equal(chooseRenderer(true, { webgl2: false }), "phaser");
  assert.equal(chooseRenderer(false, { webgl2: true }), "phaser");
});

test("AC-031-07 isTap phân biệt chạm và kéo", () => {
  assert.equal(isTap(5, 5, 200), true);
  assert.equal(isTap(8, 0, 100), false);
  assert.equal(isTap(0, 0, 300), false);
});
