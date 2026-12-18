// SPEC-031 — dữ liệu thật: thế giới 3D giáo viên THPT, asset, font, theme, hợp đồng GameHandle, chơi hết ngày.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");
const json = (p) => JSON.parse(read(p));

test("AC-031-11 thế giới 3D giáo viên THPT hợp lệ, phủ đủ map và NPC", () => {
  const r = spawnSync(process.execPath, [join(root, "scripts/validate-world3d.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const w2 = json("content/worlds/giao-vien-thpt.json");
  const w3 = json("content/worlds3d/giao-vien-thpt.json");
  assert.deepEqual(Object.keys(w3.maps).sort(), w2.maps.map((m) => m.id).sort());
  assert.deepEqual(Object.keys(w3.npc_models).sort(), w2.npcs.map((n) => n.id).sort());
});

test("AC-031-16 theme HUD: 7 biến, font Lora tự host", () => {
  const css = read("src/app/globals.css");
  const vars = {
    "--hud-bg": "rgba(59, 42, 31, 0.92)", "--hud-border": "#c9a45c", "--hud-text": "#f5ead6", "--hud-muted": "#cbb89a",
    "--hud-accent": "#f2c14e", "--hud-radius": "10px", "--hud-font": `"Lora", "Palatino Linotype", Georgia, serif`,
  };
  for (const [k, v] of Object.entries(vars)) assert.ok(css.includes(`${k}: ${v};`), `${k}: ${v}`);
  const faces = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]);
  const lora = faces.filter((f) => /font-family:\s*"Lora"/.test(f));
  assert.ok(lora.length >= 2, "thiếu @font-face Lora");
  for (const f of lora) {
    assert.match(f, /font-display:\s*swap/);
    assert.doesNotMatch(f, /https?:/);
  }
  for (const f of ["Lora-Regular.woff2", "Lora-Bold.woff2", "OFL.txt"]) assert.ok(existsSync(join(root, "public/fonts", f)), f);
});

test("AC-031-17 mọi model và license tồn tại; mỗi bộ asset có License.txt", () => {
  const dir = join(root, "content/worlds3d");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const w = JSON.parse(readFileSync(join(dir, f), "utf8"));
    for (const m of Object.values(w.models)) {
      assert.ok(existsSync(join(root, "public", m.file)), m.file);
      assert.ok(existsSync(join(root, "public", m.license)), m.license);
    }
  }
  for (const d of readdirSync(join(root, "public/game3d"))) assert.ok(existsSync(join(root, "public/game3d", d, "License.txt")), d);
});

test("AC-031-18 mountGame3D trả về Promise<GameHandle> import từ src/game/scene", () => {
  const src = read("src/game3d/scene3d.ts");
  assert.match(src, /import type \{[^}]*\bGameHandle\b[^}]*\} from "\.\.\/game\/scene"/);
  assert.match(src, /export async function mountGame3D\([^)]*\): Promise<GameHandle>/);
  assert.doesNotMatch(src, /interface GameHandle/);
  const r = spawnSync("npx tsc --noEmit", { cwd: root, encoding: "utf8", shell: true });
  assert.equal(r.status, 0, (r.stdout + r.stderr).slice(-2000));
});

test("AC-031-19 đi liên tục qua mọi điểm của mọi nghề theo thứ tự câu chuyện", async () => {
  const { buildPlan, clearLine, routeToTarget, canStand } = await import("../../src/game3d/navigation.ts");
  let count = 0;
  for(const file of readdirSync("content/worlds").filter(f=>f.endsWith(".json"))) {
    const sim=json("content/professions/"+file).day_simulation;
    const world=json("content/worlds/"+file), w=json("content/worlds3d/"+file);
    let map,plan,pos;
    for(const {id} of sim.segments){
      const level=w.maps[world.segments[id].map];
      if(map!==level){
        map=level;
        plan=buildPlan(map);
        pos={x:map.spawn[0],z:map.spawn[1]};
      }
      const [x,z]=map.targets[id].at;
      const path=routeToTarget(plan,pos,{x,z});
      assert.ok(path,file+" "+id);
      for(const to of path){
        assert.ok(canStand(plan,to) && clearLine(plan,pos,to),file+" "+id);
        pos=to;
      }
      assert.deepEqual(pos,{x,z});
      count++;
    }
  }
  assert.ok(count>=154);
});
