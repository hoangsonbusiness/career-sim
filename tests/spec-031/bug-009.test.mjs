import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as nav from "../../src/game3d/navigation.ts";
import { dialogueOffset } from "../../src/game3d/layout.ts";

const json = file => JSON.parse(readFileSync(file));
const camera = [.195, 2.52, 1.04];
const bounds = [-5, -5, 5, 5];
const origin = { x: 0, z: 0 };

test("BUG-009 AC-031-35 bàn khám và tất cả điểm làm việc đủ chỗ lùi khi mở cảnh", () => {
  for (const file of readdirSync("content/worlds3d").filter(f => f.endsWith(".json"))) {
    const { maps } = json("content/worlds3d/" + file);
    const { segments } = json("content/worlds/" + file);
    for (const map of Object.values(maps)) {
      const plan = nav.buildPlan(map);
      for (const [id, { at: [x, z], look: [tx, tz] }] of Object.entries(map.targets)) {
        const angle = Math.atan2(x - tx, z - tz);
        const offset = dialogueOffset(tx - x, tz - z, -angle, !!segments[id].npc) * Math.PI / 180 * .56;
        const { yaw, side } = nav.focusView(plan, { x, z }, angle, offset, ...camera);
        const { distance } = nav.shoulderView(plan, { x, z }, yaw, ...camera, side);
        assert.ok(distance >= 1.5, id + " chỉ lùi được " + distance + " m");
      }
    }
  }
});

test("BUG-009 AC-031-35 chọn góc và vai theo thứ tự trong vectors-camera", () => {
  for (const { blocks, offset, yaw, side } of json("tests/spec-031/vectors-camera.json")) {
    const view = nav.focusView({ bounds, blocks }, origin, 0, offset, ...camera);
    assert.deepEqual(view, { yaw, side });
  }
});

test("BUG-009 AC-031-36 tia từ vai thông nhưng mép cửa chắn đoạn từ người đến máy", () => {
  const plan = { bounds, blocks: [{ x: -.4, z: .65, w: 1, d: .2, h: 3 }] };
  assert.equal(nav.cameraBack(plan, { x: .32, z: 0 }, 0, ...camera), 2.52);
  const view = nav.shoulderView(plan, origin, 0, ...camera, 1);
  assert.deepEqual(view.look, origin);
  assert.ok(view.distance > 0 && view.distance < .55);
});
