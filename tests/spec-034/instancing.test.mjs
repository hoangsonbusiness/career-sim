// SPEC-034 — gom prop/cảnh trí bằng InstancedMesh. Hàm thuần, không cần trình duyệt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectPlacements, groupByModel, placementMatrix, estimateDrawCalls, shouldInstance,
} from "../../src/game3d/instancing.ts";
import { tileToWorld } from "../../src/game3d/layout.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");
const json = (p) => JSON.parse(read(p));
const W = json("content/worlds3d/giao-vien-thpt.json");
const V = json("tests/spec-034/vectors.json");

/** Số primitive của một GLB: đọc chunk JSON đầu tiên. */
function primitives(file) {
  const b = readFileSync(join(root, "public", file.replace(/^\//, "")));
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.toString("utf8", 20, 20 + len));
  return j.meshes.reduce((n, m) => n + m.primitives.length, 0);
}

test("AC-034-01 collectPlacements giữ đủ props rồi scenery, đúng thứ tự", () => {
  const map = W.maps.truong;
  const got = collectPlacements(map);
  const props = map.props.map(({ model, x, y, rot }) => ({ model, x, y, rot }));
  const scenery = map.scenery.map(({ model, x, y, rot }) => ({ model, x, y, rot }));
  assert.equal(got.length, props.length + scenery.length);
  assert.deepEqual(got.slice(0, props.length), props);
  assert.deepEqual(got.slice(props.length), scenery);
});

test("AC-034-02 groupByModel gom đúng số nhóm, giữ thứ tự", () => {
  const placements = collectPlacements(W.maps.truong);
  const got = groupByModel(placements);
  const order = [];
  for (const p of placements) if (!order.includes(p.model)) order.push(p.model);
  assert.equal(got.length, order.length);
  assert.equal(got.reduce((n, g) => n + g.placements.length, 0), placements.length);
  assert.deepEqual(got.map((g) => g.model), order);
  for (const g of got) assert.ok(g.placements.length > 0, g.model);
  assert.deepEqual(groupByModel([]), []);
});

test("AC-034-03 placementMatrix khớp toàn bộ conformance vectors", () => {
  for (const v of V.placementMatrix) {
    const got = placementMatrix(v.p, v.scale, v.offset);
    assert.equal(got.length, 16, JSON.stringify(v));
    got.forEach((x, i) => assert.ok(Math.abs(x - v.expect[i]) < 1e-9, `${JSON.stringify(v)} [${i}] ${x} ≠ ${v.expect[i]}`));
  }
  // Chống lệch quy ước: phép dịch của placementMatrix phải bằng tileToWorld của layout.ts.
  for (const p of [{ x: 0, y: 0 }, { x: 7, y: 3 }, { x: 29, y: 15 }]) {
    const w = tileToWorld(p);
    const m = placementMatrix({ model: "m", ...p, rot: 0 }, 1, { x: 0, y: 0, z: 0 });
    assert.equal(m[12], w.x, `x ${JSON.stringify(p)}`);
    assert.equal(m[14], w.z, `z ${JSON.stringify(p)}`);
  }
});

test("AC-034-04 mỗi bản đồ ≤ 100 draw call sau khi gom", () => {
  const prims = Object.fromEntries(Object.entries(W.models).map(([k, v]) => [k, primitives(v.file)]));
  for (const id of Object.keys(W.maps)) {
    const calls = estimateDrawCalls(groupByModel(collectPlacements(W.maps[id])), prims);
    assert.ok(calls <= 100, `${id}: ${calls} > 100`);
  }
});

test("AC-034-05 scene3d dùng InstancedMesh cho prop, có cầu bao và cờ geometry dùng chung", () => {
  const src = read("src/game3d/scene3d.ts");
  assert.match(src, /new THREE\.InstancedMesh\(/, "phải tạo InstancedMesh");
  assert.match(src, /placementMatrix\(/, "phải dùng placementMatrix");
  assert.match(src, /computeBoundingSphere\(\)/, "phải tính lại cầu bao");
  assert.match(src, /sharedGeometry/, "phải đánh dấu geometry dùng chung");
  assert.doesNotMatch(src, /for \(const p of m3\.props\) this\.mapGroup\.add\(this\.instance/, "không còn thêm từng prop");
  assert.doesNotMatch(src, /for \(const p of m3\.scenery \?\? \[\]\) this\.mapGroup\.add\(this\.instance/, "không còn thêm từng scenery");
});

test("AC-034-06 model có animation không bị instance, nhân vật vẫn dùng instance()", () => {
  assert.equal(shouldInstance(true), false);
  assert.equal(shouldInstance(false), true);
  const src = read("src/game3d/scene3d.ts");
  assert.match(src, /shouldInstance\(/);
  assert.match(src, /this\.player = this\.instance\(/);
  assert.match(src, /this\.instance\(this\.world3d\.npc_models\[/);
});
