import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
const json = file => JSON.parse(readFileSync(file));
const read = f => readFileSync(f, "utf8");
const worlds = readdirSync("content/worlds").filter(f => f.endsWith(".json"));
const teacher = json("content/worlds3d/giao-vien-thpt.json");

test("AC-031-31 toàn bộ nghề có cảnh sau vai, không còn tài nguyên sa bàn hay nhánh theo mã nghề", () => {
  assert.ok(worlds.length >= 22);
  assert.deepEqual(readdirSync("content/worlds3d").filter(f=>f.endsWith(".json")).sort(),worlds.sort());
  const locations = new Set(), looks = new Set();
  for (const f of worlds) {
    const w = json("content/worlds3d/"+f);
    const map = Object.values(w.maps).find(m => m.style !== "home");
    assert.ok(map && map.features.length >= 3, f);
    locations.add(map.title);
    looks.add(w.player_model);
    assert.ok(map.features.some(x=>x.label),f);
    assert.ok(map.people.length >= 2, f);
    assert.ok(w.models[w.player_model].file.startsWith("/game3d/people/"));
  }
  assert.equal(locations.size, worlds.length);
  assert.ok(looks.size >= 12);
  for (const d of ["kenney-mini","kenney-nature","kenney-furniture","pilot"]) assert.ok(!existsSync("public/game3d/"+d));
  const src = readdirSync("src/game3d").filter(f=>f.endsWith(".ts")).map(f=>read("src/game3d/"+f)).join(" ");
  assert.doesNotMatch(src,/kenney-mini|snapQuarter|stepPose|diorama|rotateDir\(/i);
  for (const f of worlds) assert.ok(!src.includes(f.slice(0,-5)), f);
});

test("AC-031-32 khung nhìn tự do, phím, giảm chuyển động, dự phòng và thu hồi GPU", () => {
  const src = read("src/game3d/scene3d.ts"), ui=read("src/game/GamePlayer.tsx");
  for (const token of ["PerspectiveCamera(53","shoulderView(","focusView(","prefers-reduced-motion","dispose()","setAnimationLoop(null)","KeyV","KeyR","wheel","pointercancel","ResizeObserver","RENDER_3D_FAILED"]) assert.ok(src.includes(token),token);
  assert.match(read("src/game3d/navigation.ts"), /function shoulderView[^{]+\{[^}]*cameraBack\(/);
  for (const token of ["hasWebGL2","mountGame3D","mountGame(","walkTo","world3d","targets"]) assert.ok(ui.includes(token),token);
});

test("AC-031-33 qua cửa 11A2, trượt dọc tường và tránh bàn cả khi bước dài", async () => {
  const {buildPlan, canStand, routeToTarget, move, clearLine} = await import("../../src/game3d/navigation.ts");
  const m = teacher.maps.truong;
  const plan = buildPlan(m);
  const p = {x: m.spawn[0],z:m.spawn[1]};
  const [x,z] = m.targets["s2-chao-co"].at;
  const route = routeToTarget(plan,p,{x,z});
  assert.ok(route.length>1);
  assert.equal(clearLine(plan,p,{x,z}),false);
  let last=p;
  for (const next of route) {
    assert.ok(clearLine(plan,last,next));
    last=next;
  }
  assert.deepEqual(last,{x,z});
  assert.ok(x>2 && z < -4);
  assert.ok(!canStand(plan,{x:3.5,z:-5.65}));
  assert.ok(!canStand(plan,{x:1.93,z:-2}));
  assert.ok(canStand(plan,{x:1.93,z:-4}));
  const after = move(plan,{x:0,z:0},6,-.8);
  assert.ok(after.x<1.7 && after.z<-.7);
  assert.equal(routeToTarget(plan,p,{x:3.5,z:-5.65}),null);
});

test("AC-031-34 tích hợp kịch bản và khung rộng", () => {
  const s=read("src/game/GamePlayer.tsx");
  for(const token of ["advancePage", "Ngoài đời thật", "<Citation", "choices.map","data-renderer","100dvh","walkTo","focusOn"]) assert.ok(s.includes(token),token);
});
