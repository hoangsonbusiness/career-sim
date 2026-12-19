// SPEC-031 v8 · Three.js. Nạp động khi bắt đầu chơi.
import type { Beat } from "../types/profession";
import { gradeState } from "../game/practice/performance";
import { shotAngle } from "./performancePose";
import { MarkingSheet } from "./markingSheet";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { GameHandle, GameCallbacks } from "../game/scene";
import type { WorldData } from "../game/types";
import type { Dir, Pos } from "../game/grid";
import type { World3D, Map3D, Target } from "./types";
import { Person, wardrobe, type Assets } from "./actors";
import { room, updateBoard } from "./architecture";
import { buildPlan, focusView, shoulderView, canStand, floorHit, move, relativeMove, routeToTarget, type Plan, type V } from "./navigation";
import { createKeyTracker, keyAction, type KeyEffect, chooseQuality, renderPixelRatio, dialogueOffset, followAlpha, isTap, lightingFor, modelKeys, turnAngle } from "./layout";

const {sin,cos,atan2,min,max,hypot,PI}=Math;
const rad=PI/180;
const surfaces:Record<string,number>={ grey_tiles:.7,plastered_wall_02:.32,brown_planks_03:.34,bark_brown_02:.5,concrete_floor_02:.48,pavement_02:.23 };
const views=[[2.52,.195],[1.44,.117],[3.9,.24]];
const clamp=(a:number,b:number,x:number)=>max(a,min(b,x));
type Environment = { group:T.Group; plan:Plan; npcs:Map<string,Person>; hero:Person };
type Pointer = {x:number;y:number;time:number;id:number;yaw:number;pitch:number};

async function load(assets:Assets,world:WorldData,data:World3D) {
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const textures=new T.TextureLoader();
  const files=new Set<string>(),clothes=new Set<string>();
  for(const id of Object.keys(data.maps))for(const key of modelKeys(world,data,id)){
    const model=data.models[key];
    files.add(model.file);
    if(model.file.includes("/people/"))for(const name of wardrobe(model))clothes.add(name);
  }
  const results=await Promise.allSettled([
    ...Array.from(files,async file=>{
      const gltf=await loader.loadAsync(file);
      assets.models.set(file,gltf.scene);
    }),
    ...[...Object.keys(surfaces),"sky",...clothes].map(async key=>{
      const face=key in surfaces;
      const path=face?"surfaces/"+key+".jpg":(key==="sky"?"surfaces/":"people/")+key+".webp";
      const texture=await textures.loadAsync("/game3d/"+path);
      if(key!=="normal"&&!key.endsWith("ao"))texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=4;
      if(face){
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.repeat.setScalar(surfaces[key]);
      }else if(key==="sky")texture.mapping=T.EquirectangularReflectionMapping;
      else texture.flipY=false;
      assets.textures.set(key,texture);
    })
  ]);
  for(const result of results)if(result.status==="rejected")throw result.reason;
}

function contact(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=96;
  const c=canvas.getContext("2d")!, g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,"#180c07ae");g.addColorStop(.6,"#15090738");g.addColorStop(1,"#15090700");
  c.fillStyle=g;c.fillRect(0,0,96,96);
  const shadow=new T.Mesh(new T.PlaneGeometry(.93,.69).rotateX(-PI/2),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }));
  shadow.position.y=-.015;
  return shadow;
}

class Scene implements GameHandle {
  private host:HTMLElement;
  private world:WorldData;
  private data:World3D;
  private cb:GameCallbacks;
  private reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  private renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(53,1,.035,110);
  private sun=new T.DirectionalLight(0xffe3b3,3.2);
  private bounce=new T.DirectionalLight(0xfff0dc,.72);
  private hemi=new T.HemisphereLight(0xe3eeff,0xffecd2,1.37);
  private lamp=new T.PointLight(0xffdea3,0,12);
  private assets:Assets={models:new Map(),textures:new Map()};
  private levels=new Map<string,Environment>();
  private visited=new Set<string>();
  private level!:Environment;
  private mapId="";
  private job!:Target;
  private segmentId="";
  private pos:V={x:0,z:0};
  private face=PI;
  private yaw=0;
  private pitch=.195;
  private zoom=2.52;
  private view=0;
  private meters=0;
  private speed=0;
  private route:V[]=[];
  private auto=false;
  private walkEnabled=false;
  private target:Pos|null=null;
  private focus:ReturnType<typeof focusView>|null=null;
  private last=0;
  private readonly software: boolean;
  private quality:"high"|"low"="high";
  private fps:number[]=[];
  private killed=false;
  private tracker=createKeyTracker();
  private held=new Set<Dir>();
  private pressed=new Set<Dir>();
  private shift=false;
  private drag:Pointer|null=null;
  private resizeObserver=new ResizeObserver(()=>this.resize());
  private events=new AbortController();
  private flag=document.createElement("button");
  private rain=document.createElement("div");
  private shade=document.createElement("div");

  constructor(host:HTMLElement,world:WorldData,data:World3D,cb:GameCallbacks){
    this.host=host;
    this.world=world;
    this.data=data;
    this.cb=cb;
    const gl = this.renderer.getContext();
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    this.software = /SwiftShader|llvmpipe/i.test(gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    if (this.software) this.quality = "low";
  }

  async init(){
    const r=this.renderer;
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
    r.shadowMap.enabled = this.quality === "high";
    r.shadowMap.type=T.PCFShadowMap;
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(2048,2048);
    Object.assign(this.sun.shadow.camera,{left:-16,right:16,bottom:-14,top:14,near:1,far:66});
    this.sun.shadow.normalBias=.013;this.sun.shadow.bias=-.00014;
    this.bounce.position.set(2,5,8);
    this.scene.add(this.sun,this.sun.target,this.hemi,this.bounce,this.lamp);
    this.scene.fog=new T.FogExp2(0xc9dbea,.026);
    await load(this.assets,this.world,this.data);
    this.scene.background=this.assets.textures.get("sky")!;
    if(this.quality==="high")this.scene.environment=this.scene.background;
    this.scene.environmentIntensity=.34;
    this.resize();
    for(const [id,m] of Object.entries(this.data.maps)){
      const group=room(m,this.data,this.assets);
      const hero=new Person(this.assets,this.data.models[m.outfit??this.data.player_model]);
      const npcs=new Map<string,Person>();
      group.add(hero.root);
      hero.root.add(contact());
      for(const p of m.people){
        const person=new Person(this.assets,this.data.models[this.data.npc_models[p.id]],p.pose==="sit");
        person.root.position.set(p.x,.021,p.z);
        person.root.rotation.y=p.yaw*rad;
        person.root.add(contact());
        person.pose(0,0,p.x);
        group.add(person.root);
        npcs.set(p.id,person);
      }
      this.levels.set(id,{group,plan:buildPlan(m),hero,npcs});
    }
    const first=Object.keys(this.world.segments)[0];
    await this.showMap(this.world.segments[first].map,first);
    this.frame(performance.now());
    r.domElement.style.cssText="display:block;width:100%;height:100%;touch-action:none";
    this.flag.className="waypoint";
    this.flag.type="button";
    this.flag.hidden=true;
    this.rain.className="game-rain";
    this.rain.hidden=true;
    this.shade.style.cssText="position:absolute;inset:0;background:#101e23;pointer-events:none;opacity:0;transition:opacity .18s";
    this.host.append(r.domElement,this.rain,this.flag,this.shade);
    this.resizeObserver.observe(this.host);
    this.listen();
    r.setAnimationLoop(this.frame);
  }

  private resize(){
    const w=this.host.clientWidth||1,h=this.host.clientHeight||1;
    const factor = renderPixelRatio(w, h, devicePixelRatio, this.software);
    this.renderer.setPixelRatio(factor);
    this.renderer.setSize(w,h,false);
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
  }

  private lighting(m:Map3D,back:boolean,time:string){
    const hour=Number(time.slice(0,2)), evening=lightingFor(m,back)==="evening"||hour>=18;
    const dusk=hour>=16,wet=this.job.rain;
    this.rain.hidden=!wet||this.reduced;
    this.scene.backgroundIntensity=evening?.09:wet?.58:dusk?1:1.48;
    this.sun.position.set(dusk?23:-24,evening?8:dusk?10:15,-17);
    this.sun.color.set(evening?0x7488c5:wet?0xbdc8d2:dusk?0xffbf79:0xffe3b3);
    this.sun.intensity=evening?.65:wet?.98:3.2;
    this.hemi.intensity=evening?.87:wet?1.36:1.57;
    this.hemi.color.set(evening?0xa5bfff:0xe3eeff);
    this.lamp.color.set(evening?0xffc784:0xfff3de);
    this.lamp.intensity=m.style==="home"?(evening?34:19):evening?24:14;
    const [x,z]=this.job.at;
    this.lamp.position.set(x,2.97,z);
    (this.scene.fog as T.FogExp2).color.set(evening?0x233353:wet?0x9eabab:0xc9dbea);
  }
  private reset(m:Map3D){
    this.clearKeys();
    this.route=[];this.auto=false;
    this.pos={x:m.spawn[0],z:m.spawn[1]};
    this.yaw=m.yaw*rad;
    this.face=PI+this.yaw;
    this.view=0;
    [this.zoom,this.pitch]=views[0];
    this.speed=this.meters=0;
  }

  async showMap(mapId:string,segmentId?:string,time="08:00"){
    if(this.killed)return;
    const m=this.data.maps[mapId];
    const changed=this.mapId!==mapId;
    const fade=changed&&this.mapId&&!this.reduced;
    this.setBeat(null,0,"");
    this.level?.hero.hold(null);
    this.setWalkEnabled(false);
    if(fade){
      this.shade.style.opacity="1";
      await new Promise(done=>setTimeout(done,185));
      if(this.killed)return;
    }
    if(changed){
      if(this.level)this.scene.remove(this.level.group);
      this.level=this.levels.get(mapId)!;
      this.scene.add(this.level.group);
      this.mapId=mapId;
      this.reset(m);
    }
    this.segmentId=segmentId??Object.keys(m.targets)[0];
    this.job=segmentId?m.targets[segmentId]:m.targets[this.segmentId];
    this.lighting(m,changed&&this.visited.has(mapId),time);
    this.visited.add(mapId);
    this.flag.setAttribute("aria-label","Đi tới "+this.job.name);
    this.flag.title=this.job.name;
    if(fade)this.shade.style.opacity="0";
  }

  private clearKeys(){
    this.held.clear();
    this.pressed.clear();
    this.tracker=createKeyTracker();
    this.shift=false;this.drag=null;
  }
  private key(effect:KeyEffect) {
    if(!effect)return;
    if(effect.kind==="interact"){this.interact();return;}
    if(effect.kind==="release")this.held.delete(effect.dir);
    else{
      if(effect.kind==="press")this.held.add(effect.dir);
      this.pressed.add(effect.dir);
      this.route=[];this.auto=false;
    }
  }
  private listen(){
    const cv=this.renderer.domElement,options={signal:this.events.signal};
    window.addEventListener("keydown",e=>{
      if(!this.walkEnabled||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.code==="ShiftLeft"||e.code==="ShiftRight")this.shift=true;
      if(e.target instanceof Element && e.target.closest("a,button,summary") &&
          (e.code==="Enter"||e.code==="Space"))return;
      if(keyAction(e.code))e.preventDefault();
      if(e.repeat)return;
      if(e.code==="KeyR")this.reset(this.data.maps[this.mapId]);
      if(e.code==="KeyV"){
        this.view=(this.view+1)%views.length;
        [this.zoom,this.pitch]=views[this.view];
      }
      this.key(this.tracker.down(e.code,e.keyCode));
    },options);
    window.addEventListener("keyup",e=>{
      if(!this.walkEnabled)return;
      if(e.code==="ShiftLeft"||e.code==="ShiftRight")this.shift=false;
      if(e.target instanceof Element && e.target.closest("a,button,summary") &&
          (e.code==="Enter"||e.code==="Space"))return;
      this.key(this.tracker.up(e.code));
    },options);
    window.addEventListener("blur",()=>this.clearKeys(),options);
    document.addEventListener("visibilitychange",()=>this.clearKeys(),options);
    this.flag.addEventListener("click",()=>this.walkTo(this.target),options);
    cv.addEventListener("pointerdown",e=>{
      if(!this.walkEnabled||!e.isPrimary)return;
      cv.setPointerCapture(e.pointerId);
      this.drag={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp,yaw:this.yaw,pitch:this.pitch};
    },options);
    cv.addEventListener("pointermove",e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      if(hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
      this.yaw=d.yaw-(e.clientX-d.x)*.005;
      this.pitch=clamp(-.16,.57,d.pitch+(e.clientY-d.y)*.004);
    },options);
    cv.addEventListener("pointercancel",()=>this.drag=null,options);
    cv.addEventListener("pointerup",e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      this.drag=null;
      if(!isTap(e.clientX-d.x,e.clientY-d.y,e.timeStamp-d.time))return;
      const box=cv.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2),this.camera);
      const hit=floorHit(ray.ray.origin,ray.ray.direction);
      if(!hit)return;
      if(this.target&&hypot(hit.x-this.job.at[0],hit.z-this.job.at[1])<.6)this.walkTo(this.target);
      else if(canStand(this.level.plan,hit)){
        const route=routeToTarget(this.level.plan,this.pos,hit);
        if(route){this.route=route;this.auto=false}
      }
    },options);
    cv.addEventListener("wheel",e=>{
      if(!this.walkEnabled)return;
      e.preventDefault();
      this.zoom=clamp(1.16,4.6,this.zoom+e.deltaY*.002);
    },{...options,passive:false});
  }

  walkTo(target:Pos|null){
    if(!this.walkEnabled||!target||!this.target||target.x!==this.target.x||target.y!==this.target.y)return;
    const [x,z]=this.job.at;
    const route=routeToTarget(this.level.plan,this.pos,{x,z});
    if(route===null)return;
    this.route=route;
    this.auto=true;
  }
  private interact(){
    if(!this.walkEnabled||!this.target)return;
    const [x,z]=this.job.at;
    if(hypot(this.pos.x-x,this.pos.z-z)>.86)return;
    const [tx,tz]=this.job.look;
    this.face=atan2(tx-this.pos.x,tz-this.pos.z);
    this.setWalkEnabled(false);
    this.cb.onInteract();
  }

  private beat: Beat | null = null;
  private elapsed = 0;
  private seat: V | null = null;
  private sheet?: MarkingSheet;

  setBeat(beat:Beat | null, elapsed:number, writing:string) {
    if (this.killed) return;
    this.elapsed = elapsed;
    if (this.beat === beat) return;
    this.beat = beat;
    if (this.sheet) this.sheet.mesh.visible = false;
    this.seat = null;
    if (!beat) {
      this.camera.updateProjectionMatrix();
      return;
    }
    if (beat.kind === "desk" || beat.kind === "grade") {
      const [x,z] = this.job.look;
      const chair = this.data.maps[this.mapId].props.find(p =>
        p.model==="chair" && Math.abs(p.x-x)<.2 && p.z-z>.55 && p.z-z<.8);
      if (!chair) return;
      this.seat = chair;
      if (beat.kind === "grade") {
        this.level.hero.hold("pen");
        this.sheet ??= new MarkingSheet();
        this.level.group.add(this.sheet.mesh);
        this.sheet.place(chair.x,chair.z,writing);
      }
    }
  }

  // Chỉ khi đang diễn. Góc cận giữ người nói ở giữa và chừa chỗ cho lời thoại.
  private perform(dt:number, seconds:number) {
    const {hero,npcs}=this.level;
    const beat=this.beat!;
    const {kind}=beat;
    const speaker=beat.npc ? npcs.get(beat.npc) : hero;
    const {x,z}=this.seat ?? this.pos;
    const [tx,tz]=this.job.look;
    const grading=kind==="grade";
    const board=kind==="board";
    const talking=kind==="speak" || kind==="ask";
    const direction=this.seat||board ? PI : atan2(tx-x,tz-z);
    this.face=turnAngle(this.face,direction,dt*850,this.reduced);
    hero.root.rotation.y=this.face;
    hero.root.visible=true;
    // Dịch sang ghế trước khi hạ người. Các trang liên tiếp tại bàn giữ tư thế.
    const ease=(value:number,goal:number) => this.reduced ? goal :
      value + clamp(-dt*1.85,dt*1.85,goal-value);
    const seat=ease(hero.seat,Number(!!this.seat));
    const slide=min(1,seat*2.5);
    hero.root.position.set(this.pos.x+(x-this.pos.x)*slide,.022,this.pos.z+(z-this.pos.z)*slide);
    const progress=gradeState(this.elapsed).fraction;
    const pen=grading ? progress : this.seat && seat===1 ? .3+.08*sin(seconds*2) : undefined;
    hero.pose(this.meters,0,seconds,seat,Number(talking&&speaker===hero),
      this.reduced && pen!==undefined ? .5 : pen);
    if (grading) this.sheet?.draw(progress);
    for (const person of npcs.values()) {
      person.root.visible=true;
      const reply=person===speaker && kind==="answer";
      const seated=ease(person.seat,Number(person.seated&&!reply));
      person.pose(0,0,seconds,seated,Number(person===speaker && (talking||reply)));
    }

    const camera=this.camera;
    const portrait=camera.aspect<.93;
    const sidePanel=this.host.clientWidth>=1000 && (["desk","work","board"].includes(kind) || (kind==="phone" && !hero.isCalling()));
    const shift=sidePanel ? .49 : 0;
    if (this.seat) {
      const distance=grading ? (portrait ? 1.23 : .87) : 1.34;
      camera.position.set(x+distance,grading ? 1.62 : 1.42,z+(grading ? .1 : -.46));
      camera.lookAt(x,portrait ? .73 : grading ? .91 : .88,z-.25);
    } else if(board) {
      camera.position.set(x+1.22,1.62,z+1.83);
      camera.lookAt(x+.28,1.31,z-.55);
    } else {
      const actor=speaker ?? hero;
      const pos=actor.root.position;
      const face=actor===hero ? direction : actor.root.rotation.y;
      const angle = shotAngle(face,kind);
      const distance=portrait ? 2.38 : 1.96;
      camera.position.set(pos.x+distance*sin(angle),1.54,pos.z+distance*cos(angle));
      camera.lookAt(pos.x,kind==="work" ? 1.05 : 1.41,pos.z);
    }
    // Dành chỗ cho phiếu bên phải mà không dịch máy xuyên tường.
    camera.projectionMatrix.elements[8]=shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }

  setWork(prop: import("../game/practice/work").Prop | null, question?: string, word?: string) {
    if (this.killed || !this.level) return;
    this.level.hero.hold(prop);
    if (question) {
      for (const level of this.levels.values()) updateBoard(level.group, question, word);
    }
    if (prop === "off") {
      this.lamp.intensity = 0;
      this.hemi.intensity = .23;
      this.scene.environmentIntensity = .06;
    }
  }

  setTarget(t:Pos|null){
    this.target=t;
    if(!t)this.flag.hidden=true;
  }
  setWalkEnabled(on: boolean){
    this.walkEnabled=on;
    if(on)return;
    this.route=[];this.auto=false;this.clearKeys();
    this.speed = 0;
    this.level?.hero.pose(this.meters,0,0);
  }
  focusOn(target:Pos|null){
    if(!target){
      this.focus=null;
      if (this.beat) {
        for (const person of this.level.npcs.values()) person.pose(0,0,0);
      }
      return;
    }
    const [tx,tz]=this.job.look,dx=tx-this.pos.x,dz=tz-this.pos.z;
    const angle=atan2(-dx,-dz);
    const npc=!!this.world.segments[this.segmentId].npc;
    const offset=dialogueOffset(dx,dz,-angle,npc)*rad;
    const {pitch,zoom,lift}=this.cameraSettings();
    this.focus=focusView(this.level.plan,this.pos,angle,offset*.56,pitch,zoom,lift);
  }
  anchorOf(id:string|null){
    const actor=id?this.level.npcs.get(id):this.level.hero;
    if(!actor)return null;
    const p=actor.bones[44].getWorldPosition(new T.Vector3());
    p.y+=.21;
    p.project(this.camera);
    if(Math.abs(p.z)>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    return {x:(p.x+1)*this.host.clientWidth/2,y:(1-p.y)*this.host.clientHeight/2};
  }
  emote(){} // SPEC-014 đã bỏ biểu cảm chấm điểm.

  private travel(dt:number){
    const held=(d:Dir)=>Number(this.held.has(d)||this.pressed.has(d));
    const v=relativeMove(this.yaw,held("right")-held("left"),held("up")-held("down"));
    this.pressed.clear();
    const p=this.pos;
    let distance=0;
    if(v.x||v.z){
      const step=dt*(this.shift?2.65:1.55);
      this.route=[];this.auto=false;
      this.pos=move(this.level.plan,p,v.x*step,v.z*step);
      distance=hypot(this.pos.x-p.x,this.pos.z-p.z);
    }else if(this.route.length){
      const to=this.route[0],dx=to.x-p.x,dz=to.z-p.z;
      const left=hypot(dx,dz);
      distance=min(left,dt*2.25);
      if(distance===left)this.pos=this.route.shift()!;
      else this.pos={x:p.x+dx*distance/left,z:p.z+dz*distance/left};
      if(!this.drag&&left>0)this.yaw=turnAngle(this.yaw,atan2(-dx,-dz),dt*410,this.reduced);
    }
    if(distance>0){
      this.face=turnAngle(this.face,atan2(this.pos.x-p.x,this.pos.z-p.z),dt*1000,this.reduced);
      this.meters+=distance;
    }
    this.speed=distance?this.speed+(1-this.speed)*followAlpha(dt,this.reduced):0;
    if(!this.route.length&&this.auto){
      this.auto=false;
      this.interact();
    }
  }

  private cameraSettings(){
    const lift=this.zoom<1.9?1.32:Math.max(1.02,this.level.hero.height*.61);
    const zoom=this.zoom*(this.camera.aspect<.85?1.17:1);
    const pitch=min(this.pitch,Math.asin(min(1,2.07/zoom)));
    return {lift,zoom,pitch};
  }

  private updateCamera(dt:number){
    if(this.focus)this.yaw=turnAngle(this.yaw,this.focus.yaw,dt*545,this.reduced);
    const {lift,zoom,pitch}=this.cameraSettings();
    const {look,distance:d}=shoulderView(this.level.plan,this.pos,this.yaw,pitch,zoom,lift,this.focus?.side??1);
    this.camera.position.set(look.x+d*sin(this.yaw)*cos(pitch),lift+d*sin(pitch),look.z+d*cos(this.yaw)*cos(pitch));
    this.camera.lookAt(look.x,lift,look.z);
    this.camera.updateMatrixWorld();
    this.level.hero.root.visible=d>.64;
    if(!this.target||!this.walkEnabled)return;
    const [x,z]=this.job.at;
    const mark=new T.Vector3(x,1.04,z).project(this.camera);
    const onScreen=Math.abs(mark.x)<.95&&Math.abs(mark.y)<.88&&Math.abs(mark.z)<1;
    const dist=hypot(x-this.pos.x,z-this.pos.z);
    const direction=atan2(this.pos.x-x,this.pos.z-z)-this.yaw;
    const left=onScreen?50+mark.x*50:50-sin(direction)*44;
    const top=onScreen?50-mark.y*50:50-cos(direction)*32;
    this.flag.hidden=false;
    this.flag.style.left=clamp(6,94,left>31&&left<53&&top>16?56:left)+"%";
    this.flag.style.top=clamp(20,80,top)+"%";
    this.flag.style.setProperty("--angle",onScreen?"180deg":-direction+"rad");
    const label=dist<.86?"E":Math.ceil(dist)+" m";
    if(this.flag.textContent!==label)this.flag.textContent=label;
  }

  private frame=(now:number)=>{
    if(!this.level||this.killed)return;
    const tick=(now-this.last)*.001,dt=clamp(0,.12,tick);
    this.last=now;
    if(this.walkEnabled)this.travel(dt);
    if (this.beat) {
      this.perform(dt,this.reduced?0:now*.001);
    } else {
      this.walkFrame(dt,now);
    }
    this.renderer.render(this.scene,this.camera);
    this.monitorQuality(tick);
  };

  private walkFrame(dt:number,now:number) {
    const hero=this.level.hero;
    hero.root.position.set(this.pos.x,.022,this.pos.z);
    hero.root.rotation.y=this.face;
    hero.pose(this.meters,this.speed,this.reduced?0:now*.001);
    this.updateCamera(dt);
    const gaze=this.camera.getWorldDirection(new T.Vector3());
    for(const person of this.level.npcs.values()){
      const delta=person.root.position.clone().sub(this.camera.position);
      const visible=delta.dot(gaze)>-.6 && delta.lengthSq()<400;
      person.root.visible=visible;
      if(visible&&!this.reduced)person.pose(0,0,now*.001+person.root.position.x);
    }
  }

  private monitorQuality(tick:number) {
    if(this.quality==="high"&&tick>0){
      this.fps.push(1/tick);
      if(this.fps.length===120){
        this.quality=chooseQuality(this.fps,"high");
        if(this.quality==="low"){
          this.scene.environment=null;
          this.renderer.shadowMap.enabled = false;
        }
        this.fps=[];
      }
    }
  }

  destroy(){
    this.killed=true;
    this.renderer.setAnimationLoop(null);
    this.events.abort();this.resizeObserver.disconnect();
    const resources=new Set<{dispose():void}>();
    for(const group of [...this.assets.models.values(),...Array.from(this.levels.values(),x=>x.group)]){
      group.traverse(node=>{
        if(!(node instanceof T.Mesh))return;
        if(node instanceof T.InstancedMesh)resources.add(node);
        if(node instanceof T.SkinnedMesh)resources.add(node.skeleton);
        resources.add(node.geometry);
        for(const mat of Array.isArray(node.material)?node.material:[node.material]){
          resources.add(mat);
          if(mat.map)resources.add(mat.map);
        }
      });
    }
    this.assets.textures.forEach(t=>resources.add(t));
    resources.forEach(item=>item.dispose());
    this.sun.shadow.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.flag.remove();this.shade.remove();this.rain.remove();
    this.levels.clear();
  }
}

export async function mountGame3D(host:HTMLElement, world:WorldData, world3d:World3D, cb:GameCallbacks): Promise<GameHandle> {
  let instance:Scene|undefined;
  try{
    instance=new Scene(host,world,world3d,cb);
    await instance.init();
    return instance;
  }catch(cause){
    instance?.destroy();
    throw Object.assign(new Error("Không mở được không gian 3D",{cause}),{code:"RENDER_3D_FAILED"});
  }
}
