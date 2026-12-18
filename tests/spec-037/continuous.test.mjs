import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("AC-037-06 hai việc trùng ô vẫn dùng hai điểm 3D, kể cả khi đã tới nơi", async () => {
  const w = JSON.parse(readFileSync("content/worlds3d/chuyen-vien-nhan-su.json"));
  const map=w.maps["phong-nhan-su"];
  const {buildPlan,routeToTarget}=await import("../../src/game3d/navigation.ts");
  const a = map.targets["ns2-tin-tuyen-dung"].at, b = map.targets["ns3-hop-dong"].at;
  assert.notDeepEqual(a,b);
  const p={x:b[0],z:b[1]};
  assert.deepEqual(routeToTarget(buildPlan(map),p,p),[]);
  const ui=readFileSync("src/game/GamePlayer.tsx","utf8");
  assert.match(ui,/showMap\(w.map,\s*\w+.id,\s*\w+.time\)/);
  assert.match(readFileSync("src/game3d/scene3d.ts","utf8"),/targets\[segmentId\]/);
});
