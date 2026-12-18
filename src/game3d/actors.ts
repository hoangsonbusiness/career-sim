// SPEC-031 v8 — khung MakeHuman 56 khớp của mẫu 11A2.
import * as T from "three";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";
import { poseTool } from "./poseTool";
import type { Prop } from "../game/practice/work";
import type { Model } from "./types";
import { badgePath, stridePhase } from "./layout";

export type Assets = { models: Map<string,T.Group>; textures: Map<string,T.Texture> };

function outfitKey(m:Model) {
  return m.file.slice(m.file.lastIndexOf("/")+1,-4);
}
export function wardrobe(m:Model):string[] {
  const key=outfitKey(m);
  if(key==="minh")return ["ao","normal","coat","pony","boots"];
  const files=[key, key==="blouse"?"bob01":key==="field"?"short01":"short04",
    key==="blouse"||key==="mechanic"?"shoes05":"shoes04"];
  if(key!=="tailored")files.push(key+"-ao");
  return files;
}

const colors:Record<string,number> = {
  skin:0xc98865,hands:0xd39873,trousers:0x28323e,iris:0x381e15,pupil:0x100906,
  hair:0x2d1b16,brows:0x40251e,sclera:0xebe6db,shirt:0xfaf6ef,
};

// Color by height on the rest mesh, before the skeleton is posed.
function uniform(mesh:T.SkinnedMesh,model:Model,ao?:T.Texture) {
  const key=outfitKey(model), gear=model.gear;
  const shirt=new T.Color(model.tint),pants=new T.Color(0x233344), white=new T.Color(0xfaf6ee);
  const g=mesh.geometry.clone(),p=g.getAttribute("position");
  const colors=new Float32Array(p.count*3);
  const belt=key==="blouse"?.893:1.013;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=Math.abs(p.getX(i));
    let color=y>belt||x>.265?shirt:pants;
    if(gear==="scrubs" || gear==="fire" || gear==="mechanic")color=shirt;
    if((gear==="fire"||gear==="vest"||gear==="site") &&
        (Math.abs(y-1.11)<.029 || Math.abs(y-1.21)<.022 ||
        (x>.31 && Math.abs(y-1.04)<.035) || (gear==="fire" && Math.abs(y-.33)<.035))){
      color=white;
    }
    if(gear==="chef"&&y<1.10&&x<.29)color=pants;
    if(gear==="child" && y<.9)color=pants;
    color.toArray(colors,i*3);
  }
  g.setAttribute("color",new T.BufferAttribute(colors,3));
  mesh.geometry=g;
  return new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83,aoMap:ao??null,aoMapIntensity:1.4});
}

function dress(mesh:T.SkinnedMesh,model:Model,assets:Assets) {
  const key=outfitKey(model), gear=model.gear;
  const n=(mesh.material as T.Material).name;
  const tex=(file:string)=>assets.textures.get(file)!;
  const [cloth,hair,shoes]=wardrobe(model);
  if(!mesh.geometry.hasAttribute("normal"))mesh.geometry.computeVertexNormals();
  const standard=(color:T.ColorRepresentation,map?:T.Texture)=>new T.MeshStandardMaterial({
    color,map:map??null,roughness:.74,side:T.DoubleSide
  });
  switch(n){
    case "boots":return standard(0xffffff,tex("boots"));
    case "ponytail":case "styled":{
      const mat=standard(gear==="senior"?0xd6d1ca:0x6c5549,tex(n==="ponytail"?"pony":hair));
      mat.alphaTest=.34;
      return mat;
    }
    case "footwear":return standard(0xf5f5f5,tex(shoes));
    case "suit":{
      const mat=standard(model.tint??0xffffff,tex("coat"));
      mat.normalMap=tex("normal");mat.normalScale.set(.74,.74);
      mat.aoMap=tex("ao");mat.aoMapIntensity=.78;
      return mat;
    }
    case "fabric":
      if(key==="tailored")return standard(model.tint??0xffffff,tex(cloth));
      return uniform(mesh,model,tex(key+"-ao"));
    case "shirt":
      return standard(model.gear==="mechanic"?0x263442:0xc58968);
    case "trousers":return standard(key==="minh"?0xbb8061:gear==="scrubs"?model.tint!:0x253546);
    default:return standard(colors[n]??0x302418);
  }
}

function accessories(bones:T.Bone[],model:Model) {
  const gear=model.gear,head=bones[44],chest=bones[3],lady=outfitKey(model)==="blouse";
  const capHeight=lady?.142:.153;
  const add=(bone:T.Bone,g:T.BufferGeometry,c:number,x:number,y:number,z:number)=>{
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.62}));
    m.position.set(x,y,z); m.castShadow=true; bone.add(m); return m;
  };
  const box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
    add(chest,new T.BoxGeometry(w,h,d),c,x,y,z);
  if(gear==="vest"||gear==="site"||gear==="fire"){
    const color=gear==="fire"?0xb52f20:gear==="site"?0xfaf5e4:0xf5a921;
    const brim=add(head,new T.CylinderGeometry(.126,.13,.013,28),color,0,capHeight-.061,.002);
    brim.scale.set(1,1,1.35);
    const cap=add(head,new T.SphereGeometry(.131,24,12,0,Math.PI*2,0,Math.PI/2),color,0,capHeight-.056,0);
    cap.scale.set(.92,.86,1.14);
    add(head,new T.BoxGeometry(.054,.023,.20),color,0,capHeight+.026,.001);
    add(head,new T.BoxGeometry(.052,.042,.013),0x284358,0,capHeight-.015,.136);
    if(gear==="fire"){
      box(0x202932,0,-.01,-.123,.25,.5,.10);
      const tank=add(chest,new T.CapsuleGeometry(.084,.35,6,16),0xd7c5a2,0,.02,-.205);
      tank.rotation.x=.06;
      for(const y of [-.08,.11])add(chest,new T.CylinderGeometry(.087,.087,.04,20),0x222c33,0,y,-.205);
    }
  }
  if(gear==="chef"){
    add(head,new T.CylinderGeometry(.13,.114,.135,28),0xfff8e6,0,capHeight+.005,0);
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4;
      add(head,new T.SphereGeometry(.077,10,8),0xfff8ed,.074*Math.cos(t),capHeight+.093,.074*Math.sin(t));
    }
  }
  if(gear==="press"||gear==="guide"||gear==="staff"||gear==="medical"||gear==="scrubs"){
    const path = badgePath(model.file);
    const z = path[path.length - 1][2];
    for (const side of [-1, 1]) {
      const curve = new T.CatmullRomCurve3(path.map(([x,y,z]) => new T.Vector3(side*x,y,z)));
      add(chest,new T.TubeGeometry(curve,16,.005,6,false),0x245481,0,0,0);
    }
    box(0xf3f6fa,0,-.157,z,.092,.061,.011);
    box(0x174483,0,-.139,z+.007,.081,.012,.004);
    if(gear==="medical"){
      const curve=new T.CatmullRomCurve3([
        new T.Vector3(-.123,.14,.12),new T.Vector3(-.133,-.026,.18),
        new T.Vector3(-.079,-.079,.21),new T.Vector3(-.026,.059,.204),new T.Vector3(-.041,.154,.109),
      ]);
      add(chest,new T.TubeGeometry(curve,18,.005,6,false),0x1a4851,0,0,0);
      add(chest,new T.SphereGeometry(.024,12,8),0x7a8f94,-.083,-.079,.21);
    }
    if(gear==="press"){
      box(0x202c33,0,-.158,z+.051,.175,.102,.096);
      add(chest,new T.CylinderGeometry(.046,.046,.125,16),0x16202c,0,-.157,z+.14).rotation.x=Math.PI/2;
    }
  }
}

export class Person {
  readonly root:T.Group;
  readonly bones:T.Bone[];
  readonly rest:T.Vector3;
  readonly height:number;

  private prop: Prop | null = null;
  private tools = new Map<Prop, T.Mesh>();

  hold(prop: Prop | null) {
    if (this.prop === prop) return;
    this.prop = prop;
    for (const tool of this.tools.values()) tool.visible = false;
    if (!prop || prop === "off") return;
    const existing = this.tools.get(prop);
    if (existing) {
      existing.visible = true;
      return;
    }
    const shape = prop === "phone" ? new T.BoxGeometry(.078,.16,.014)
      : prop === "paper" ? new T.BoxGeometry(.23,.30,.004)
      : new T.CylinderGeometry(.006,.006,prop === "pen" ? .155 : .084,10);
    const color = prop === "phone" ? 0x162735 : prop === "pen" ? 0xb52e27 : 0xfff8df;
    const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({color}));
    this.bones[prop === "paper" ? 7 : 26].add(mesh);
    this.tools.set(prop, mesh);
  }

  constructor(assets:Assets,model:Model,readonly seated=false) {
    this.root=cloneSkeleton(assets.models.get(model.file)!) as T.Group;
    this.root.scale.setScalar(model.scale);
    this.height=(seated?1.29:outfitKey(model)==="minh"||outfitKey(model)==="blouse"?1.6:1.74)*model.scale;
    let bones!:T.Bone[];
    this.root.traverse(node=>{
      if(!(node instanceof T.SkinnedMesh))return;
      bones=node.skeleton.bones;
      node.material=dress(node,model,assets);
      node.castShadow=true;
      node.receiveShadow=true;
      node.frustumCulled=false;
    });
    this.bones=bones;
    this.rest=bones[0].position.clone();
    if(model.gear==="child")bones[44].scale.setScalar(1.19);
    accessories(bones,model);
    this.pose(0,0,0);
  }

  // Cánh tay, chân và vai cùng pha theo quãng đường thực đi, kể cả khi trượt dọc tường.
  pose(meters:number, speed:number, seconds:number) {
    const phase=stridePhase(meters)*Math.PI*2;
    const {sin,cos}=Math;
    const b=this.bones, root=b[0], sit=this.seated;
    const stride=sin(phase)*speed,breathe=sin(seconds*1.9);
    root.position.copy(this.rest);
    root.position.y=sit?.55/this.root.scale.y:this.rest.y+.017*speed*cos(phase*2)+.001*breathe;
    root.position.x+=.024*stride+(sit?0:.016*(1-speed));
    root.rotation.z=sit?0:-.016*(1-speed);
    root.rotation.y=-.082*stride;
    b[3].rotation.set((sit?.087:-.029)+.006*breathe,.178*stride,.018*stride);
    b[44].rotation.set(.018+.02*sin(.64*seconds),-.11*stride+.081*sin(.68*seconds),0);
    for(const s of [1,-1]){
      const j=s===1?5:24,k=s===1?48:52;
      const swing=stride*s, fold=Math.max(0,s*cos(phase))**2*speed;
      b[j].rotation.set(sit?-.44:.31*swing+.073+.034*s,.04*s,(-.535+.016*breathe)*s);
      b[j+1].rotation.set(sit?-.32:.42-.1*swing,.05*s,.001*s);
      b[j+2].rotation.set(.01,.02*s,.08*s);
      b[k].rotation.set(sit?-1.47:-.386*swing-.21*fold-.042,0,-.117*s);
      b[k+1].rotation.set(sit?1.56:.076+.77*fold,0,.009*s);
      b[k+2].rotation.set(sit?-.08:.31*swing-.33*fold-.025,0,.038*s);
    }
    if (this.prop && this.prop !== "off") {
      poseTool(b, this.prop, this.tools.get(this.prop)!, seconds);
    }
  }
}
