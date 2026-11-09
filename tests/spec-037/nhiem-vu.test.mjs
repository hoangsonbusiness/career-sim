// SPEC-037 — bấm dòng nhiệm vụ để nhân vật tự đi tới chỗ sự kiện (BUG-007).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { routeToTarget } from "../../src/game/grid.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");

/** Lưới vuông `n`, mặc định đi được hết; `solidAt` đánh dấu ô tường. */
function grid(n, solidAt = []) {
  const solid = Array(n * n).fill(0);
  for (const [x, y] of solidAt) solid[y * n + x] = 1;
  return { width: n, height: n, solid };
}
const adjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

test("AC-037-01 routeToTarget chọn chỗ đứng đầu tiên có đường và quay mặt vào target", () => {
  const g = grid(5);
  const got = routeToTarget(g, { x: 0, y: 0 }, { x: 2, y: 2 }, []);
  assert.ok(got, "phải tìm được đường");
  assert.equal(got.face, "down");
  assert.ok(got.route.length > 0);
  assert.deepEqual(got.route[got.route.length - 1], { x: 2, y: 1 });
  assert.ok(adjacent(got.route[0], { x: 0, y: 0 }), "bước đầu phải kề chỗ xuất phát");
  for (let i = 1; i < got.route.length; i++) assert.ok(adjacent(got.route[i - 1], got.route[i]), `bước ${i} không liền kề`);
});

test("AC-037-02 routeToTarget trả null khi target bị vây kín, không ném", () => {
  const g = grid(5, [[2, 1], [1, 2], [2, 3], [3, 2]]);
  assert.equal(routeToTarget(g, { x: 0, y: 0 }, { x: 2, y: 2 }, []), null);
  assert.equal(routeToTarget(grid(5), { x: 0, y: 0 }, { x: 2, y: 2 }, [{ x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 2 }]), null);
});

test("AC-037-03 dòng nhiệm vụ là nút gọi walkTo, không bị pointer-events-none chặn", () => {
  const src = read("src/game/GamePlayer.tsx");
  const chip = src.slice(src.indexOf("mode === \"walk\" && ws &&"), src.indexOf("SPEC-031 R-22"));
  assert.match(chip, /<button/, "chip nhiệm vụ phải là <button>");
  assert.match(chip, /onClick=\{[^}]*walkTo/, "onClick phải gọi walkTo");
  assert.match(chip, /pointer-events-auto/, "phải bật pointer-events cho chip");
  assert.doesNotMatch(chip, /pointer-events-none[^"]*"[^>]*>\s*<div className=\{`\$\{frame\} px-3 py-1\.5/, "khối bọc chip còn pointer-events-none");
});

test("AC-037-04 cả hai cảnh có walkTo và dùng chung routeToTarget, hết lặp standSpots", () => {
  for (const f of ["src/game/scene.ts", "src/game3d/scene3d.ts"]) {
    const src = read(f);
    assert.match(src, /walkTo\(/, `${f} thiếu walkTo`);
    assert.match(src, /routeToTarget\(/, `${f} chưa dùng routeToTarget`);
    assert.doesNotMatch(src, /for \(const s of standSpots\(/, `${f} còn lặp vòng standSpots`);
  }
});

test("AC-037-05 walkTo kiểm walkEnabled trước khi đổi route", () => {
  for (const f of ["src/game/scene.ts", "src/game3d/scene3d.ts"]) {
    const src = read(f);
    const body = src.slice(src.indexOf("walkTo("), src.indexOf("walkTo(") + 420);
    assert.match(body, /walkEnabled/, `${f}: walkTo phải kiểm walkEnabled`);
  }
});
