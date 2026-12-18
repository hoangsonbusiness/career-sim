// SPEC-031 v8. npm run validate:world3d [-- <file> ...] [--types]
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv/dist/2020.js";
import { compile } from "json-schema-to-typescript";
import { buildPlan, canStand, routeToTarget } from "../src/game3d/navigation.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const worlds = opt("--worlds", join(root, "content/worlds"));
const pub = opt("--public", join(root, "public"));
const dir = join(root, "content/worlds3d");
const read = f => JSON.parse(readFileSync(f,"utf8"));
const schema = read(join(root,"schema/world3d.schema.json"));
const validate = new Ajv({ allErrors:true }).compile(schema);
const typeFile = join(root,"src/types/world3d.d.ts");
if (args.includes("--types")) {
  writeFileSync(typeFile, await compile(schema,"World3D"));
  process.exit(0);
}

function check(w,old) {
  const errors=[];
  const error = msg=>errors.push(msg);
  const match=(a,b,desc)=>{
    if(JSON.stringify([...a].sort())!==JSON.stringify([...b].sort()))error(desc+" không khớp");
  };
  match(Object.keys(w.maps),old.maps.map(m=>m.id),"Bản đồ");
  match(Object.keys(w.npc_models),old.npcs.map(n=>n.id),"NPC");
  const refs = new Set(), files=new Set();
  for(const [id,m] of Object.entries(w.maps)){
    const [x,z,x1,z1]=m.bounds;
    if(x>=x1||z>=z1){error(id+" biên bị đảo");continue}
    const inside = p=>p.x>=x && p.x<=x1 && p.z>=z && p.z<=z1;
    const plan=buildPlan(m), bare=buildPlan(m,false);
    let pos={x:m.spawn[0],z:m.spawn[1]};
    if(!canStand(plan,pos))error(id+" spawn bị chặn");
    const people=new Set();
    match(m.people.map(p=>p.id),old.npcs.filter(p=>p.map===id).map(p=>p.id),id+" nhân vật");
    for(const p of m.people){
      if(people.has(p.x+","+p.z)||!inside(p))error(p.id+" sai vị trí");
      people.add(p.x+","+p.z);
      if(p.pose==="sit"){
        if(!m.props.some(q=>q.model==="chair"&&q.x===p.x&&q.z===p.z))error(p.id+" thiếu ghế");
      } else if(!canStand(bare,p))error(p.id+" đứng trong vật cản");
    }
    for(const p of [...m.props,...m.features])if(!inside(p))error(id+" ngoài biên "+JSON.stringify(p));
    for(const p of m.scenery)if(inside(p)||p.x<x-12||p.x>x1+12||p.z<z-12||p.z>z1+12)error(id+" sai viền");
    const jobs=Object.keys(old.segments).filter(k=>old.segments[k].map===id);
    match(Object.keys(m.targets),jobs,id+" điểm việc");
    for(const k of jobs){
      const t=m.targets[k];
      if(!t)continue;
      const end={x:t.at[0],z:t.at[1]};
      const look={x:t.look[0],z:t.look[1]};
      if(!inside(look)||Math.hypot(end.x-look.x,end.z-look.z)<.01)error(k+" hướng nhìn sai");
      if(!routeToTarget(plan,pos,end))error(k+" không đến được "+t.at);
      pos=end;
    }
    if(m.outfit)refs.add(m.outfit);
    for(const p of [...m.props,...m.scenery]){
      refs.add(p.model);
      if(!w.models[p.model]?.file.includes("/fittings/"))error("đồ không hợp lệ "+p.model);
    }
  }
  const actors = new Set([w.player_model,...Object.values(w.npc_models),...Object.values(w.maps).map(m=>m.outfit).filter(Boolean)]);
  for(const k of actors)refs.add(k);
  for(const k of refs)if(!Object.hasOwn(w.models,k))error("thiếu model "+k);
  let bytes=0;
  for (const [k,m] of Object.entries(w.models)){
    if(!refs.has(k))error("model dư "+k);
    if(!existsSync(join(pub,m.license))||dirname(m.file)!==dirname(m.license))error(k+" thiếu giấy phép");
    if(actors.has(k)&&!m.file.includes("/people/"))error(k+" không phải model người");
    if(files.has(m.file))continue;
    files.add(m.file);
    const path=join(pub,m.file);
    if(!existsSync(path)){error("thiếu "+m.file);continue}
    const size=statSync(path).size;
    bytes+=size;
    if(size>2097152){error(m.file+" vượt 2097152 byte");continue}
    const b=readFileSync(path);
    if(b.toString("ascii",0,4)!=="glTF"||b.readUInt32LE(8)!==size){error(m.file+" GLB hỏng");continue}
    const g=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
    if(actors.has(k)){
      const joints=g.skins?.[0]?.joints.map(i=>g.nodes[i].name)??[];
      if(joints.length!==56||!["root","head","foot.L","foot.R","wrist.R","upperleg01.L"].every(n=>joints.includes(n)))error(m.file+" sai khung xương");
    }
  }
  if(bytes>12582912)error("vượt 12 MiB");
  return errors;
}

const filesIn=path=>readdirSync(path).filter(f=>f.endsWith(".json"));
if (!args.length) {
  if (await compile(schema,"World3D")!==readFileSync(typeFile,"utf8")){
    console.error("Kiểu cũ. Chạy npm run validate:world3d -- --types");
    process.exitCode=1;
  }
  for(const f of new Set([...filesIn(dir),...filesIn(worlds)]))args.push(join(dir,f));
}
for(const f of args){
  const name=basename(f);
  try{
    const w=read(f);
    if(!validate(w))throw Error(validate.errors.map(e=>e.instancePath+" "+e.message).join(", "));
    if(name!==w.profession_id+".json")throw Error("sai profession_id");
    const errors=check(w,read(join(worlds,name)));
    if(errors.length)throw Error(errors.join(", "));
    console.log("✓ "+name);
  } catch(e) {
    process.exitCode=1;
    console.error("✗ "+name+": "+e.message);
  }
}
