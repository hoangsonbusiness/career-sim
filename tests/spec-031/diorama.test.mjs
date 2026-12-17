import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import * as layout from "../../src/game3d/layout.ts";
const json = path => JSON.parse(readFileSync(path));
const d = json("content/worlds3d/giao-vien-thpt.json");
const w = json("content/worlds/giao-vien-thpt.json");

test("AC-031-26 xoay theo cung ngắn, bám và bước theo vectors-motion", () => {
  for (const [fn,vectors] of Object.entries(json("tests/spec-031/vectors-motion.json"))) {
    for (const [args, expected] of vectors) assert.ok(Math.abs(layout[fn](...args)-expected)<1e-6,fn);
  }
});

test("AC-031-27 nạp theo nhu cầu, chỉ xuất 3 clip", () => {
  const home = layout.modelKeys(w,d,"nha");
  assert.equal(home[0],d.player_model);
  assert.ok(!home.includes("tree-round") && home.includes("desk"));
  assert.equal(new Set(home).size,home.length);
  assert.deepEqual(layout.modelKeys(w,d,"missing"),[]);
  assert.ok(layout.modelKeys(w,d,"truong").includes("tree-round"));
  for (const k of [d.player_model,...Object.values(d.npc_models)]) {
    const b = readFileSync("public"+d.models[k].file);
    const g = JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
    assert.deepEqual(g.animations.map(a=>a.name).sort(),["Idle","Walk","sit"]);
  }
});

test("AC-031-28 ánh sáng, tường mỏng, vật chắn giữa người chơi và camera", () => {
  assert.equal(d.maps.nha.return_lighting, "evening");
  assert.equal(layout.lightingFor(d.maps.nha,false),"indoor");
  assert.equal(layout.lightingFor(d.maps.nha,true),"evening");
  assert.equal(layout.lightingFor(d.maps.truong,true),"day");
  for (const [x,z,h,expected] of [[0,2,3,true],[2,2,3,false],[0,-2,5,false],[0,2,0.6,false],[0,9,10,false]]) {
    assert.equal(layout.obstructs(0,0,0,8,6,x,z,h,0.6),expected);
  }
  const wall = readFileSync("src/game3d/architecture.ts","utf8");
  assert.ok(wall.includes("MeshStandardMaterial") && wall.includes("0.18") && wall.includes("CanvasTexture"));
});

test("AC-031-29 từ chối ghế hoặc NPC không thuộc bản đồ", t => {
  const dir = mkdtempSync(join(tmpdir(),"seats-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const f = join(dir, "giao-vien-thpt.json");
  for (const [model,npcs] of [["chair",[]],["absent",[]],["chair",["hs-11a2"]]]) {
    const doc = structuredClone(d);
    doc.maps.nha.seating = {model,npcs};
    writeFileSync(f,JSON.stringify(doc));
    const r = spawnSync(process.execPath,["scripts/validate-world3d.mjs",f],{encoding:"utf8"});
    assert.equal(r.status,model==="chair" && !npcs.length ? 0 : 1,r.stderr);
    if (r.status) assert.match(r.stderr,/giao-vien-thpt/);
  }
});
