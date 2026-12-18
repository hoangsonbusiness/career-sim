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

test("AC-031-27 chỉ nạp model trong cảnh, khớp khung MakeHuman", () => {
  const home = layout.modelKeys(w,d,"nha");
  assert.equal(home[0],d.player_model);
  assert.ok(home.includes("desk")&&!home.includes("board"));
  assert.equal(new Set(home).size,home.length);
  assert.deepEqual(layout.modelKeys(w,d,"missing"),[]);
  assert.ok(layout.modelKeys(w,d,"truong").includes("board"));
  for (const k of [d.player_model,...Object.values(d.npc_models)]) {
    const b = readFileSync("public"+d.models[k].file);
    const g = JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
    assert.equal(g.skins[0].joints.length,56);
    for(const joint of ["head","foot.L","upperleg01.R","wrist.L"])assert.ok(g.nodes.some(n=>n.name===joint));
  }
});

test("AC-031-28 ánh sáng khi quay lại nhà, camera không xuyên tường", async () => {
  assert.equal(layout.lightingFor(d.maps.nha,false),"indoor");
  assert.equal(layout.lightingFor(d.maps.nha,true),"evening");
  assert.equal(layout.lightingFor(d.maps.truong,true),"day");
  const {cameraBack}=await import("../../src/game3d/navigation.ts");
  const plan={bounds:[-8,-8,8,8],blocks:[{x:0,z:1,w:4,d:.2,h:3.4}]};
  const back=cameraBack(plan,{x:0,z:0},0,0,2.52,1.02);
  assert.ok(back < .9 && back > .45);
  assert.equal(cameraBack(plan,{x:0,z:0},Math.PI,0,2.52,1.02),2.52);
  const wall=readFileSync("src/game3d/kit.ts","utf8");
  assert.ok(wall.includes("MeshStandardMaterial")&&wall.includes("CanvasTexture"));
});

test("AC-031-29 không nhận tư thế sai hoặc NPC sai map", t => {
  const dir = mkdtempSync(join(tmpdir(),"seats-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const f=join(dir,"giao-vien-thpt.json");
  for(const change of [m=>m.truong.people[0].pose="absent",m=>m.nha.people.push(m.truong.people.pop())]){
    const doc=structuredClone(d);
    change(doc.maps);
    writeFileSync(f,JSON.stringify(doc));
    const r=spawnSync(process.execPath,["scripts/validate-world3d.mjs",f],{encoding:"utf8"});
    assert.equal(r.status,1);
    assert.match(r.stderr,/giao-vien-thpt/);
  }
});
