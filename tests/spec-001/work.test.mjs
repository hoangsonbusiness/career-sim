import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("AC-001-17 kiểm định đạo cụ và lời phê đi cùng lựa chọn", t=>{
  const dir=mkdtempSync(join(tmpdir(),"work-"));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const file=join(dir,"case.json");
  const p=JSON.parse(readFileSync("content/professions/giao-vien-thpt.json"));
  const page=p.day_simulation.segments.flatMap(s=>s.pages).find(p=>p.choices);
  const work={kind:"annotate",title:"Bút đỏ",items:page.choices};
  const run=w=>{
    page.work=w;
    writeFileSync(file,JSON.stringify(p));
    return spawnSync(process.execPath,["scripts/validate.mjs",file],{encoding:"utf8"});
  };
  assert.equal(run(work).status,0);
  for(const edit of [{kind:"quiz"},{title:undefined},{items:["a"]},{score:1}])
    assert.match(run({...work,...edit}).stderr,/schema/);
  for(const edit of [{kind:"file"},{items:[...page.choices].reverse()}])
    assert.match(run({...work,...edit}).stderr,/INVALID_EPISODE/);
});
