import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync,cpSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

const dir=mkdtempSync(join(tmpdir(),"places-"));
const sample=JSON.parse(readFileSync("content/worlds3d/giao-vien-thpt.json"));
const file=join(dir,"giao-vien-thpt.json");
function run(edit, pub="public") {
  const w=structuredClone(sample);
  edit?.(w,w.maps.truong);
  writeFileSync(file,JSON.stringify(w));
  return spawnSync(process.execPath, ["scripts/validate-world3d.mjs",file,"--public",pub],{encoding:"utf8"});
}

test("AC-031-08 bản đồ mẫu hợp lệ", () => {
  assert.ok(sample.maps.truong.targets);
  const r=run();
  assert.equal(r.status,0,r.stderr);
});

test("AC-031-09 lỗi mã, map, model, vị trí và hướng nhìn được báo theo tệp", () => {
  for (const change of [
    w=>delete w.maps.nha, w=>w.npc_models.extra=w.player_model, w=>w.profession_id="sai",
    (w,m)=>m.props[0].model="missing",(w,m)=>m.props[0].x=999,
    (w,m)=>m.people[0].x=999,(w,m)=>m.people[0].id="absent",
    (w,m)=>delete m.targets["s2-chao-co"],(w,m)=>m.targets["s2-chao-co"].at=m.targets["s2-chao-co"].look,
    (w,m)=>m.spawn=[1.93,-2],(w,m)=>m.targets["s2-chao-co"].at=[3.5,-5.65],
    w=>w.models[w.player_model].file="/game3d/people/absent.glb",
    w=>w.models[w.player_model].license="/game3d/people/Gone.txt",
  ]) {
    const r=run(change);
    assert.equal(r.status,1,String(change));
    assert.match(r.stderr,/giao-vien-thpt.json/);
  }
});

test("AC-031-10 từ chối sai khung xương và model quá 2 MiB", () => {
  const pub=join(dir,"public");
  cpSync("public/game3d",join(pub,"game3d"),{recursive:true});
  const actor=join(pub,sample.models[sample.player_model].file);
  writeFileSync(actor,readFileSync(join(pub,sample.models.desk.file)));
  assert.match(run(null,pub).stderr,/khung xương/);
  writeFileSync(actor,Buffer.alloc(2097153));
  assert.match(run(null,pub).stderr,/2097152/);
});
test("AC-031-12 check chạy validate:world3d ngay sau check:pack; three ghim chính xác ≥ 0.187", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.match(pkg.scripts.check, /npm run check:pack && npm run validate:world3d && /);
  assert.equal(pkg.scripts["validate:world3d"], "node scripts/validate-world3d.mjs");
  const v = pkg.dependencies.three;
  assert.match(v, /^\d+\.\d+\.\d+$/);
  const [maj, min] = v.split(".").map(Number);
  assert.ok(maj > 0 || min >= 187, v);
});
