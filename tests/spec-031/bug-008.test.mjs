import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("BUG-008 AC-031-24 khóa điều khiển và dừng chân trước callback", () => {
  const src = readFileSync("src/game3d/scene3d.ts", "utf8");
  assert.match(src,/this\.setWalkEnabled\(false\);\s*this\.cb\.onInteract\(\)/);
  assert.match(src.split("setWalkEnabled(on: boolean)")[1].split("focusOn(")[0],/this\.speed = 0/);
});
test("BUG-008 AC-031-25 hai phòng học đủ bảng, bục, ghế, lối vào và bàn nhà", () => {
  const { nha, truong } = JSON.parse(readFileSync("content/worlds3d/giao-vien-thpt.json")).maps;
  const at = (m,k) => m.props.filter(p=>p.model===k);
  assert.equal(at(nha,"desk").length,1);
  assert.equal(at(truong,"board").length,2);
  assert.equal(at(truong,"podium").length,2);
  const seated=truong.people.filter(p=>p.pose==="sit" && p.id.startsWith("hs-"));
  assert.equal(seated.length,5);
  assert.ok(seated.every(p=>at(truong,"chair").some(c=>p.x===c.x&&p.z===c.z)));
  assert.ok(truong.scenery.every(p=>Math.hypot(p.x-truong.spawn[0],p.z-truong.spawn[1])>1));
});
