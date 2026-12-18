// MakeHuman CC0 → rigged GLBs for SPEC-031. Offline, input manifest in public/game3d/people.
// node scripts/build-actors.mjs <input dir> [gltfpack]
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { execFileSync } from "node:child_process";
import { BufferGeometry, BufferAttribute } from "three";
import sharp from "sharp";

const [input, pack = join(homedir(),"opt/gltfpack/gltfpack")] = process.argv.slice(2);
if (!input) throw new Error("Thiếu đường dẫn dữ liệu MakeHuman");
const temp = mkdtempSync(join(tmpdir(),"makehuman-"));
const read = f => readFileSync(join(input,f));
const out = "public/game3d/people";
const axes = [0,1,2];

// HOSMHG01 stores positions as weighted bindings to three vertices of the fitted body.
function dress(base, name) {
  const b = read(name+".bin");
  if (base.toString("ascii",0,8)!=="HOSMHB01" || b.toString("ascii",0,8)!=="HOSMHG01") throw Error(name);
  const n=b.readUInt32LE(8), count=b.readUInt32LE(12), ic=b.readUInt32LE(16);
  const at=(v,k)=>base.readFloatLE(20+v*12+4*k);
  const scale=axes.map(k=>{
    const s=24+k*12;
    return Math.abs(at(b.readUInt32LE(s),k)-at(b.readUInt32LE(s+4),k))/b.readFloatLE(s+8);
  });
  const p=new Float32Array(count*3), uv=new Float32Array(count*2);
  const joints=new Uint8Array(count*4), weights=new Uint16Array(count*4);
  const offset=60+n*60;
  for(let i=0;i<count;i++) {
    const v=b.readUInt32LE(offset+i*12),rec=60+36*v, skin=60+48*n+12*v;
    for (const k of axes) {
      let value=b.readFloatLE(rec+24+4*k)*scale[k];
      for(const j of axes)value+=at(b.readUInt32LE(rec+j*4),k)*b.readFloatLE(rec+12+j*4);
      p[3*i+k]=value;
    }
    for(let k=0;k<2;k++)uv[i*2+k]=b.readFloatLE(offset+i*12+4+4*k);
    for(let k=0;k<4;k++){
      joints[i*4+k]=b[skin+k];
      weights[i*4+k]=b.readUInt16LE(skin+4+2*k);
    }
  }
  const ix=Uint16Array.from({length:ic},(_,i)=>b.readUInt32LE(offset+count*12+4*i));
  const mesh=new BufferGeometry();
  mesh.setAttribute("position",new BufferAttribute(p,3));
  mesh.setIndex(new BufferAttribute(ix,1));
  mesh.computeVertexNormals();
  return {POSITION:p,NORMAL:mesh.attributes.normal.array,TEXCOORD_0:uv,JOINTS_0:joints,WEIGHTS_0:weights,ix};
}

function build(name,src,clothes=[],replace=[]) {
  const g=JSON.parse(read(src+".gltf")), bytes=read(src+".bin");
  const doc={asset:{version:"2.0",copyright:"MakeHuman CC0 1.0"},scene:0,scenes:[{nodes:[0,56]}],
    nodes:g.nodes,skins:g.skins,meshes:[{primitives:[]}],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const chunks=[];
  let offset=0;
  function add(info,buf) {
    const data=Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength);
    const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1;
    const pad=(4-data.length%4)%4;
    chunks.push(data,Buffer.alloc(pad));
    offset+=data.length+pad;
    return doc.accessors.push({...info,bufferView:view})-1;
  }
  function copy(a) {
    const {bufferView, ...info}=g.accessors[a], v=g.bufferViews[bufferView];
    const start=v.byteOffset??0;
    return add(info,bytes.subarray(start,start+v.byteLength));
  }
  doc.skins[0].inverseBindMatrices=copy(g.skins[0].inverseBindMatrices);
  function primitive(key,attributes,indices){
    const material=doc.materials.push({name:key,pbrMetallicRoughness:{metallicFactor:0},doubleSided:true})-1;
    doc.meshes[0].primitives.push({attributes,indices,material});
  }
  // Keep exposed forearms and neck. Delete covered triangles using the wardrobe's
  // original coverage mask, so the underlying mesh cannot pierce the fabric.
  const body=src==="teacher"?null:read(src+".base.bin");
  const hidden=new Set();
  for (const [,garment] of clothes){
    const b=read(garment+".bin");
    const first=b.length-b.readUInt32LE(20)*4;
    for(let i=first;i<b.length;i+=4)hidden.add(b.readUInt32LE(i));
  }
  let start=0;
  for(const p of g.meshes[0].primitives){
    const key=g.materials[p.material].name;
    const first=start;
    start+=g.accessors[p.attributes.POSITION].count;
    if(replace.includes(key))continue;
    let index;
    if(body && key==="shirt"){
      const offset=body.length-body.readUInt32LE(16)*24;
      const acc=g.accessors[p.indices],v=g.bufferViews[acc.bufferView];
      const list=[];
      for(let i=0;i<acc.count;i+=3){
        const tri=axes.map(k=>bytes.readUInt16LE(v.byteOffset+(acc.byteOffset??0)+2*(i+k)));
        if(!tri.every(j=>hidden.has(body.readUInt32LE(offset+(first+j)*24))))list.push(...tri);
      }
      index=add({type:"SCALAR",componentType:5123,count:list.length},Uint16Array.from(list));
    } else index=copy(p.indices);
    primitive(key,Object.fromEntries(Object.entries(p.attributes).map(([k,a])=>[k,copy(a)])),index);
  }
  for(const [key,cloth] of clothes) {
    const {ix,...attrs}=dress(read(src+".base.bin"),cloth);
    const entries={};
    for(const [k,v] of Object.entries(attrs)){
      const size=k==="TEXCOORD_0"?2:k==="JOINTS_0"||k==="WEIGHTS_0"?4:3;
      const info={type:"VEC"+size,count:v.length/size,componentType:v instanceof Float32Array?5126:v instanceof Uint8Array?5121:5123};
      if(k==="WEIGHTS_0")info.normalized=true;
      if(k==="POSITION"){
        info.min=axes.map(i=>Math.min(...v.filter((_,j)=>j%3===i)));
        info.max=axes.map(i=>Math.max(...v.filter((_,j)=>j%3===i)));
      }
      entries[k]=add(info,v);
    }
    primitive(key,entries,add({type:"SCALAR",componentType:5123,count:ix.length},ix));
  }
  doc.buffers.push({uri:name+".bin",byteLength:offset});
  writeFileSync(join(temp,name+".bin"),Buffer.concat(chunks));
  const gltf=join(temp,name+".gltf");
  writeFileSync(gltf,JSON.stringify(doc));
  execFileSync(pack,["-i",gltf,"-o",join(out,name+".glb"),"-cc","-kn","-km","-kv","-vpf","-vtf","-vp","16"]);
}

build("minh","teacher");
const fits=[
  ["shirt","male","male_casualsuit03","short04","shoes04"],
  ["tailored","male","male_elegantsuit01","short04","shoes04"],
  ["field","male","male_casualsuit01","short01","shoes04"],
  ["mechanic","male","male_worksuit01","short04","shoes05"],
  ["blouse","female","female_casualsuit01","bob01","shoes05"],
];
for(const [name,gender,cloth,hair,shoe] of fits){
  const casual=gender==="female"||name==="mechanic";
  build(name,"makehuman_"+gender,[["fabric",cloth],["styled",hair],["footwear",shoe]],casual?["shoes","trousers"]:["shirt","trousers","shoes"]);
  await sharp(read(cloth+"_diffuse.png")).resize(768).webp({quality:82}).toFile(join(out,name+".webp"));
  if(name!=="tailored")await sharp(read(cloth+"_ao.png")).resize(768).greyscale().webp({quality:85}).toFile(join(out,name+"-ao.webp"));
  for(const id of [hair,shoe]){
    await sharp(read(id+"_diffuse.png")).resize(512).webp({quality:84}).toFile(join(out,id+".webp"));
  }
}
