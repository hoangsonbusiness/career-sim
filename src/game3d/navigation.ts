// SPEC-031, SPEC-037. Mọi kích thước tính theo mét. Không phụ thuộc renderer.
import type { Map3D, Feature } from "./types";

export interface V { x: number; z: number }
export interface Rect extends V { w: number; d: number; h: number }
export interface Plan { bounds: number[]; blocks: Rect[] }
type Size = [width: number, depth: number, height: number];
const R = .28, GRID = .2;
const { abs, sin, cos, min, max, hypot } = Math;

// [tâm cửa, đầu phòng, cuối phòng]. Cửa nằm bên phải hành lang.
export const schoolDesks = [0,8.9].flatMap(offset=>[3.5,5.65,7.8].flatMap(x=>[-2.6,-5.65,-7.35].map(z=>({x,z:z+offset}))));
export const rooms = [[-4,-10,-1.1],[2.45,-1.1,7.8],[10.2,7.8,14.45]];
export const corridorPlanters = [-11, 1, 8.5, 12.8];

export const doorPost = { offset: .89, w: .075, d: .126, h: 2.44 };

const furniture: Record<string, Size> = {
  desk:[1.52,.78,.85], chair:[.46,.43,.85], table:[.98,.98,.83], bookcase:[1,.45,1.95],
  cabinet:[1,.54,1.76], podium:[1.8,.83,.96], board:[4.69,.16,2.5], plant:[.5,.5,1.24], bin:[.44,.44,.54],
};
const workstation: Size = [1.76,.8,1.38];
export const equipment: Partial<Record<Feature["kind"], Size>> = {
  sofa:[2.2,.92,.94],bed:[1.66,2.1,1.12], lamp:[.36,.36,1.66],stove:[2.4,.88,2.4],
  island:[2.25,1,1.2],sink:[2.1,.8,1.36],cold:[1.45,.79,2.18],plates:[1.66,.6,1.9],
  counter:[3.2,.84,1.34],drugs:[2.6,.45,2.28],vault:[1.72,.95,2.32],atm:[.91,.9,1.8],
  bench:[2,.58,.88],patient:[1.08,2.19,1.2],cart:[.83,.56,1.1],screen:[1.56,.2,1.9],
  rack:[3.2,1.22,3.05],desk:workstation,code:workstation,chart:workstation,press:workstation,
  ledger:workstation,design:workstation,drawing:workstation,library:[2.16,.42,2.15],
  conference:[3.2,1.15,.83],pinboard:[2.64,.27,2.14],poster:[1.32,.19,2.17],
  model:[1.88,1.13,1.43],server:[1.83,.92,2.18],printer:[.7,.67,1.2],
  truck:[2.42,5.6,3.24],engine:[2.42,5.7,3.04],car:[1.91,4.12,1.54],lift:[3.2,4.2,3.5],
  crates:[2.2,1.3,1.86],locker:[2.01,.57,2.05],power:[1.72,.54,2.13],scaffold:[3.6,1.14,3.9],
  steel:[3.25,1.1,.64],barrier:[2.35,.28,1],tools:[1.97,.61,2.17],hose:[1.52,.78,1.47],
  bus:[2.54,6.45,3.12],stall:[2.9,1.24,2.7],lantern:[.49,.49,2.9],slide:[2.45,1.15,1.93],
  toys:[1.98,.52,1.2],kids:[1.68,1,.6],cot:[.85,1.63,.41],notice:[2.4,.25,1.9],
  partition:[3.7,.14,3.42],tripod:[.8,.8,1.58],sewing:[1.45,.68,1.38],bamboo:[.65,.65,2.1],
  fence:[3.7,.16,1.32]
};

export function buildPlan(m: Map3D, people = true): Plan {
  const blocks: Rect[] = [];
  const add = (x:number,z:number,w:number,d:number,h=3.45) => blocks.push({x,z,w,d,h});
  const item = (p:V & {rot:number}, size?:Size) => {
    if (!size) return;
    const [w,d,h]=size;
    if (p.rot % 180) add(p.x,p.z,d,w,h);
    else add(p.x,p.z,w,d,h);
  };
  for(const p of m.props) item(p,furniture[p.model]);
  for(const p of m.features) {
    item(p,equipment[p.kind]);
    if (p.kind === "door") {
      const { offset, w, d, h } = doorPost;
      for (const side of [-1, 1]) {
        if (p.rot % 180) add(p.x, p.z + side * offset, d, w, h);
        else add(p.x + side * offset, p.z, w, d, h);
      }
    }
    if(p.kind==="gate" || p.kind==="canopy") {
      for(const side of [-1,1]){
        const dx=p.kind==="gate"?2.3:2.5;
        if(p.kind==="gate")add(p.x+side*dx,p.z,2.34,.78);
        else for(const end of [-1,1])add(p.x+side*dx,p.z+end*1.59,.21,.21);
      }
    }
  }
  if(m.style==="school"){
    for(const {x,z} of schoolDesks)add(x,z,1.48,.55,.78);
    const zs=[m.bounds[1],...rooms.flatMap(([z])=>[z-.8,z+.8]),m.bounds[3]];
    for(let i=0;i<zs.length;i+=2) add(1.93,(zs[i]+zs[i+1])/2,.24,zs[i+1]-zs[i]);
    for(const [door,front] of rooms){
      add(5.8,front,7.65,.19);
      for(const s of [-1,1]) add(2.38,door+.80*s,.82,.09,2.47);
    }
    for(const z of corridorPlanters)add(1.23,z,.49,.49,1.45);
  }
  if(people)for(const p of m.people)add(p.x,p.z,.49,.43,p.pose==="sit"?1.29:1.77);
  return {bounds:m.bounds,blocks};
}

export function canStand({bounds:[x0,z0,x1,z1],blocks}:Plan,p:V):boolean {
  return p.x>=x0+R && p.z>=z0+R && p.x<=x1-R && p.z<=z1-R &&
    !blocks.some(b=>abs(p.x-b.x)<=b.w*.5+R && abs(p.z-b.z)<=b.d*.5+R);
}

// Khoảng giao đoạn với hộp theo hai trục. Mở rộng cả bốn cạnh theo bán kính.
function cut(a:V,b:V,box:Rect,pad:number):boolean {
  const dx=b.x-a.x,dz=b.z-a.z,w=box.w*.5+pad,d=box.d*.5+pad;
  const x=box.x-a.x,z=box.z-a.z;
  if((!dx && abs(x)>w)||(!dz && abs(z)>d))return false;
  const tx1=dx?(x-w)/dx:0, tx2=dx?(x+w)/dx:1;
  const tz1=dz?(z-d)/dz:0, tz2=dz?(z+d)/dz:1;
  return max(0,min(tx1,tx2),min(tz1,tz2))<=min(1,max(tx1,tx2),max(tz1,tz2));
}
export function clearLine(plan:Plan,a:V,b:V) {
  return canStand(plan,a)&&canStand(plan,b)&&!plan.blocks.some(o=>cut(a,b,o,R));
}

export function move(plan:Plan,p:V,dx:number,dz:number):V {
  const n=max(1,Math.ceil(hypot(dx,dz)/.08)), out={...p};
  for(let i=0;i<n;i++){
    if(canStand(plan,{x:out.x+dx/n,z:out.z}))out.x+=dx/n;
    if(canStand(plan,{x:out.x,z:out.z+dz/n}))out.z+=dz/n;
  }
  return out;
}
export function relativeMove(yaw:number,right:number,forward:number):V {
  const length=max(1,hypot(right,forward));
  return {x:(right*cos(yaw)-forward*sin(yaw))/length,z:(-right*sin(yaw)-forward*cos(yaw))/length};
}

export function floorHit(origin:V & {y:number},dir:V & {y:number}):V|null {
  if(dir.y>=0||origin.y<=0)return null;
  return {x:origin.x-origin.y*dir.x/dir.y,z:origin.z-origin.y*dir.z/dir.y};
}

export function cameraBack(plan:Plan,look:V,yaw:number,pitch:number,zoom:number,lift:number):number {
  const [x0,z0,x1,z1]=plan.bounds;
  const ux=sin(yaw)*cos(pitch),uz=cos(yaw)*cos(pitch);
  for(let d=.04;d<zoom;d+=.045){
    const x=look.x+d*ux,z=look.z+d*uz,y=lift+sin(pitch)*d;
    if (x<x0+.1 || z<z0+.1 || x>x1-.1 || z>z1-.1 || y<.15 ||
      plan.blocks.some(b=>b.h>y-.08 && abs(x-b.x)<b.w/2+.10 && abs(z-b.z)<b.d/2+.10))return max(.035,d-.06);
  }
  return zoom;
}

export function routeToTarget(plan:Plan,start:V,end:V):V[]|null {
  if(!canStand(plan,start)||!canStand(plan,end))return null;
  if(start.x===end.x && start.z===end.z)return [];
  if(clearLine(plan,start,end))return [end];
  // BFS trên lưới phụ. Hai đầu giữ tọa độ thực, không làm tròn khi vào cửa.
  const [x0,z0,x1,z1]=plan.bounds;
  const width=Math.ceil((x1-x0)/GRID)+1,height=Math.ceil((z1-z0)/GRID)+1;
  const fromIndex=(i:number)=>({x:x0+i%width*GRID,z:z0+Math.floor(i/width)*GRID});
  const prev=new Int32Array(width*height).fill(-1);
  const queue:number[]=[];
  const sx=Math.round((start.x-x0)/GRID),sz=Math.round((start.z-z0)/GRID);
  for(let z=sz-1;z<=sz+1;z++)for(let x=sx-1;x<=sx+1;x++){
    const i=z*width+x;
    if(clearLine(plan,start,fromIndex(i))){prev[i]=-2;queue.push(i)}
  }
  for(let k=0;k<queue.length;k++){
    const i=queue[k],p=fromIndex(i);
    if(abs(p.x-end.x)<.36&&abs(p.z-end.z)<.36&&clearLine(plan,p,end)){
      const reverse=[end];
      for(let j=i;j!==-2;j=prev[j])reverse.push(fromIndex(j));
      const route:V[]=[];
      let current=start;
      for(let j=reverse.length-1;j>=0;){
        let next=0;
        while(next<j&&!clearLine(plan,current,reverse[next]))next++;
        current=reverse[next];
        route.push(current);
        j=next-1;
      }
      return route;
    }
    for(const j of [i-width,i+1,i+width,i-1]){
      if(prev[j]!==-1)continue;
      const v=fromIndex(j);
      if(!canStand(plan,v)){prev[j]=-3;continue}
      prev[j]=i;
      queue.push(j);
    }
  }
  return null;
}

// Chỉ lùi từ vai khi cả tia lùi và đoạn nối người với máy đều thông.
export function shoulderView(plan: Plan, pos: V, yaw: number, pitch: number, zoom: number, lift: number, side: 1 | -1) {
  const offset = side * cameraBack(plan, pos, yaw + side * Math.PI / 2, 0, .32, lift);
  const look = { x: pos.x + offset * cos(yaw), z: pos.z - offset * sin(yaw) };
  const distance = cameraBack(plan, look, yaw, pitch, zoom, lift);
  const horizontal = distance * cos(pitch);
  const dx = look.x - pos.x + horizontal * sin(yaw);
  const dz = look.z - pos.z + horizontal * cos(yaw);
  const dy = distance * sin(pitch);
  const diagonal = hypot(dx, dy, dz);
  if (cameraBack(plan, pos, Math.atan2(dx, dz), Math.atan2(dy, hypot(dx, dz)), diagonal, lift) < diagonal) {
    return { look: pos, distance: cameraBack(plan, pos, yaw, pitch, zoom, lift) };
  }
  return { look, distance };
}

// Chọn một lần khi bắt đầu lời kể, tránh đổi vai liên tục trong lúc xoay.
export function focusView(plan: Plan, pos: V, angle: number, offset: number, pitch: number, zoom: number, lift: number) {
  let best = { yaw: angle, side: 1 as 1 | -1 };
  let farthest = -1;
  for (const delta of new Set([offset, -offset, 0, .42, -.42, Math.PI / 2, -Math.PI / 2])) {
    const yaw = angle + delta;
    const sides: (1 | -1)[] = delta < 0 ? [-1, 1] : [1, -1];
    for (const side of sides) {
      const { distance } = shoulderView(plan, pos, yaw, pitch, zoom, lift, side);
      if (distance >= min(zoom, 2.1)) return { yaw, side };
      if (distance > farthest) {
        best = { yaw, side };
        farthest = distance;
      }
    }
  }
  return best;
}
