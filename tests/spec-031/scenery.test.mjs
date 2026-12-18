import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,mkdtempSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";

test("AC-031-20 cảnh trí bên ngoài đúng viền, từ chối model lạ",()=>{
  const f="giao-vien-thpt.json",w=JSON.parse(readFileSync("content/worlds3d/"+f));
  const path=join(mkdtempSync(join(tmpdir(),"scenery-")),f);
  for(const [x,model,expected] of [[-5,"plant",0],[0,"plant",1],[-30,"plant",1],[-5,"absent",1]]){
    w.maps.truong.scenery=[{model,x,z:0,rot:0}];
    writeFileSync(path,JSON.stringify(w));
    const r=spawnSync(process.execPath,["scripts/validate-world3d.mjs",path],{encoding:"utf8"});
    assert.equal(r.status,expected,r.stderr);
  }
});
