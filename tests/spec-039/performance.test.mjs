import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {Vector3,Group} from "three";

const read = f=>readFileSync(f,"utf8");
const json = f=>JSON.parse(read(f));
const content = dir=>json("content/"+dir+"/giao-vien-thpt.json");
const segments=content("professions").day_simulation.segments;
const ui=()=>read("src/game/GamePlayer.tsx");
const logic=()=>import("../../src/game/practice/performance.ts");
const poses=()=>import("../../src/game3d/performancePose.ts");

test("AC-039-01 bảy cảnh nối vai diễn, NPC, bàn ghế và lời phê", ()=>{
  const w=content("worlds"), d=content("worlds3d");
  assert.equal(segments.length,7);
  for(const seg of segments){
    const map=w.segments[seg.id].map, level=d.maps[map];
    for(const p of seg.pages){
      assert.ok(p.beat,seg.id);
      const {kind,npc}=p.beat;
      if(npc){
        assert.ok(w.npcs.some(n=>n.id===npc&&n.map===map));
        assert.ok(level.people.some(n=>n.id===npc&&(kind!=="answer"||n.pose==="sit")));
      }
      if(kind==="desk"||kind==="grade"){
        const [x,z]=level.targets[seg.id].look;
        assert.ok(level.props.some(o=>o.model==="desk"&&o.x===x&&o.z===z));
        assert.ok(level.props.some(o=>o.model==="chair"&&Math.abs(o.x-x)<.2&&o.z-z>.55&&o.z-z<.8));
      }
    }
  }
  const lesson=segments[2].pages.map(p=>p.beat);
  for(const kind of ["speak","ask","board"])assert.ok(lesson.some(b=>b.kind===kind));
  assert.equal(new Set(lesson.filter(b=>b.kind==="answer").map(b=>b.npc)).size,2);
  const pages=segments[4].pages;
  assert.equal(pages[pages.findIndex(p=>p.work?.kind==="annotate")+1].beat.kind,"grade");
});

test("AC-039-02 popup dùng câu vừa soạn, kết quả phản hồi theo nhánh và điểm neo",async()=>{
  const {spokenLine}=await logic();
  assert.equal(spokenLine({beat:{kind:"ask"},text:"Câu cũ"},"Tại sao?",null),"Tại sao?");
  for(const choice of [0,1]){
    assert.equal(spokenLine({beat:{kind:"phone"},text:"Ừ.",variants:["A","B"]},"?",choice),choice?"Ừ. B":"Ừ. A");
  }
  assert.ok(ui().includes("useAnchor(")&&ui().includes("spokenLine("));
  assert.match(ui(),/aria-live="polite"[\s\S]{0,500}page.speaker/);
});

async function rig(){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene}=await loader.parseAsync(Uint8Array.from(readFileSync("public/game3d/people/minh.glb")).buffer,"");
  scene.scale.setScalar(1.06);
  let b;
  scene.traverse(n=>{if(n.isSkinnedMesh)b=n.skeleton.bones});
  return {scene,b,rest:b[0].position.clone()};
}
test("AC-039-03 học sinh duỗi chân, đứng dậy và giơ tay theo lượt",async()=>{
  const {bodyPose}=await poses();
  const {b,rest}=await rig();
  bodyPose(b,rest,1.06,1,0,0,0,0);
  const hip=b[0].position.y, knee=b[49].rotation.x;
  const hand=b[26].getWorldPosition(new Vector3());
  bodyPose(b,rest,1.06,0,1,0,0,1);
  assert.ok(b[0].position.y>hip+.25&&b[49].rotation.x<knee-1);
  assert.ok(hand.distanceTo(b[26].getWorldPosition(new Vector3()))>.12);
  for(const f of ["src/game/scene.ts","src/game3d/scene3d.ts"])assert.match(read(f),/setBeat/);
});

test("AC-039-04 mốc mười giây, chặn đi tiếp và tạm dừng khi ẩn",async()=>{
  const {gradeState}=await logic();
  for(const [ms,fraction,remaining,done] of json("tests/spec-039/vectors.json"))
    assert.deepEqual(gradeState(ms),{fraction,remaining,done});
  assert.deepEqual(gradeState(NaN),gradeState(0));
  assert.match(ui(),/if \(grading\) return/);
  assert.match(ui(),/disabled=\{grading\}/);
  assert.match(ui(),/visibilitychange/);
});
test("AC-039-05 ngòi bút chạy trên mặt giấy khi ngồi",async()=>{
  const {bodyPose,writePose}=await poses();
  const {b,rest,scene}=await rig();
  const pen=new Group();
  b[26].add(pen);
  const tips=[];
  for(const t of [0,.05,.21,.6,1]){
    bodyPose(b,rest,1.06,1,0,0,0,0);
    writePose(b,scene,pen,t);
    const tip=pen.localToWorld(new Vector3(0,-.0775,0));
    assert.ok(Math.abs(tip.y-.80)<.005,JSON.stringify(tip));
    assert.ok(tip.z>.29&&tip.z<.61&&Math.abs(tip.x)<.225,JSON.stringify(tip));
    assert.ok(b[0].position.y<.6);
    assert.ok(b[26].getWorldPosition(new Vector3()).distanceTo(tip)<.155);
    tips.push(tip);
  }
  assert.ok(tips.some(t=>t.distanceTo(tips[0])>.02));
});

test("AC-039-03 trước và sau nhấc máy đều thấy người nghe bên cửa sổ",async()=>{
  const {shotAngle}=await poses();
  const {buildPlan,cameraBack}=await import("../../src/game3d/navigation.ts");
  const map=content("worlds3d").maps.truong;
  const {at:[x,z],look:[tx,tz]}=map.targets["s6-phu-huynh"];
  for(const page of segments[5].pages){
    const angle=shotAngle(Math.atan2(tx-x,tz-z),page.beat.kind);
    assert.equal(cameraBack(buildPlan(map),{x,z},angle,0,2.38,1.54),2.38);
  }
});
