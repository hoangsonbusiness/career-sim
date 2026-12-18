import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildPlan, cameraBack, canStand, clearLine } from "../../src/game3d/navigation.ts";

test("BUG-011 AC-031-36 cột cửa chắn tia máy và bước chân, phần giữa đi qua được", () => {
  let count = 0;
  for (const file of readdirSync("content/worlds3d").filter(f => f.endsWith(".json"))) {
    const { maps } = JSON.parse(readFileSync("content/worlds3d/" + file));
    for (const map of Object.values(maps)) {
      for (const door of map.features.filter(f => f.kind === "door")) {
        count++;
        for (const rot of [0,90,180,270]) {
          const plan = buildPlan({ ...map, props: [], people: [], features: [{ ...door, rot }] });
          const at = (x, z) => rot % 180 ? { x: door.x + z, z: door.z + x } : { x: door.x + x, z: door.z + z };
          assert.ok(clearLine(plan, at(0, -.5), at(0, .5)), file);
          for (const x of [-.89, .89]) {
            assert.equal(canStand(plan, at(x, 0)), false, file);
            const d = cameraBack(plan, at(x, -.8), rot % 180 ? Math.PI / 2 : 0, 0, 2.52, 1.2);
            assert.ok(d > .5 && d < .74, file);
          }
        }
      }
    }
  }
  assert.ok(count >= 6);
});
