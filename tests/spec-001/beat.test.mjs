import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("AC-001-18 kiểm tra chỉ dẫn diễn xuất và thứ tự chấm", t=>{
  const dir=mkdtempSync(join(tmpdir(),"beat-"));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const file=join(dir,"case.json");
  const doc=JSON.parse(readFileSync("content/professions/giao-vien-thpt.json"));
  const page=doc.day_simulation.segments[1].pages[0];
  const run=(beat,speaker="Linh")=>{
    Object.assign(page,{beat,speaker});
    writeFileSync(file,JSON.stringify(doc));
    return spawnSync(process.execPath,["scripts/validate.mjs",file],{encoding:"utf8"});
  };
  assert.equal(run({kind:"answer",npc:"hs-11a2"}).status,0);
  for(const bad of [{kind:"jump"},{kind:"speak",npc:" "},{kind:"read",points:3}])
    assert.match(run(bad).stderr,/schema/);
  for(const bad of [{kind:"answer"},{kind:"grade"}])
    assert.match(run(bad).stderr,/INVALID_EPISODE/);
  assert.match(run({kind:"ask"},null).stderr,/INVALID_EPISODE/);
});
