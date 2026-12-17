import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("BUG-008 AC-031-24 dừng Walk trước khi mở hội thoại và khi khóa phím", () => {
  const src = readFileSync("src/game3d/scene3d.ts", "utf8");
  const branch = src.split("if (this.autoInteract) {")[1].split("return;")[0];
  assert.match(branch, /this\.play\(this\.player, "Idle"\)[\s\S]*this\.tryInteract\(\)/);
  assert.match(src.split("setWalkEnabled(on: boolean)")[1].split("focusOn(")[0], /this\.play\(this\.player, "Idle"\)/);
});

test("BUG-008 AC-031-25 bàn, bục, ghế và lối vào trường theo lưới thật", () => {
  const { nha, truong } = JSON.parse(readFileSync("content/worlds3d/giao-vien-thpt.json")).maps;
  const at = (map, model) => map.props.filter(p => p.model === model).map(p => [p.x,p.y]);
  assert.deepEqual(at(nha,"desk"), [[3,2]]);
  assert.deepEqual(at(truong,"board"), [[4,1],[13,1]]);
  assert.deepEqual(at(truong,"podium"), [[3,1],[12,1]]);
  assert.equal(truong.seating.model,"chair");
  assert.equal(truong.seating.npcs.length,5);
  assert.ok(!truong.scenery.some(p => p.x === 20 && p.y === 17));
});
