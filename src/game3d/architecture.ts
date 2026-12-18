// SPEC-031/034 — kiến trúc cùng hệ tọa độ với navigation.ts
import * as THREE from "three";
import { Kit, PI, paper, red, ink, brass } from "./kit";
import { rooms, schoolDesks, corridorPlanters, equipment } from "./navigation";
import { collectPlacements, groupByModel, placementMatrix, shouldInstance } from "./instancing";
import type { Assets } from "./actors";
import type { Map3D, World3D } from "./types";
import { furnish } from "./equipment";

const {sin,cos}=Math;
const cream=0xf7ecd8, rail=0x35544f, door=0x275d5f, trim=0xd6d6bf;

function fittings(k:Kit,w:World3D){
  for(const {model,placements} of groupByModel(collectPlacements(k.map))){
    const spec=w.models[model],root=k.assets.models.get(spec.file)!;
    if(!shouldInstance(root.animations.length>0))throw Error("Nội thất phải tĩnh");
    root.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(root);
    const center=bounds.getCenter(new THREE.Vector3());
    const size=bounds.getSize(new THREE.Vector3());
    root.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      const mesh=new THREE.InstancedMesh(node.geometry,node.material,placements.length);
      mesh.userData.sharedGeometry=true;
      mesh.receiveShadow=true;
      mesh.castShadow=model!=="rug";
      placements.forEach((p,i)=>{
        const placement=new THREE.Matrix4().fromArray(placementMatrix(p,spec.scale,{x:0,y:model==="board"?.86:0,z:0}));
        placement.multiply(new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
        mesh.setMatrixAt(i,placement.multiply(node.matrixWorld));
        if(model!=="rug"&&p.z>=k.map.bounds[1]&&p.x>=k.map.bounds[0]){
          k.at(p.x,p.z,p.rot,()=>k.contact(0,0,size.x+.54,size.z+.52));
        }
      });
      mesh.computeBoundingSphere();
      k.group.add(mesh);
    });
  }
}

function tree(k:Kit,x:number,z:number,y:number){
  const greens=[0x2e5627,0x5a8125,0x748932,0x365b1d,0x90a53d,0x39673b];
  k.rod(k.bark,[x,y,z],[x+.18,y+3.54,z],.29,.17);
  for(let i=0;i<10;i++){
    const a=i*2.4,s=1+k.random()*1.7,h=y+3.84+k.random()*3.2;
    const ax=x+s*cos(a),az=z+s*sin(a);
    k.rod(k.bark,[x+.1,y+2.42,z],[ax,h,az],.113,.035);
    for(let j=0;j<53;j++){
      const b=k.random()*PI*2,r=Math.sqrt(k.random())*1.73;
      k.add(new THREE.OctahedronGeometry(1).scale(.14+k.random()*.22,.062,.22+k.random()*.19)
        .rotateX(k.random()-.5).rotateZ(k.random()*1.45-.75).rotateY(b)
        .translate(ax+r*cos(b),h-.32+k.random()*1.31,az+r*sin(b)),greens[j%6]);
    }
  }
}

function planter(k:Kit,x:number,z:number){
  k.rod(k.stone,[x,0,z],[x,.42,z],.15,.229,22);
  k.rod(cream,[x,.385,z],[x,.44,z],.236,.241,22);
  k.rod(ink,[x,.433,z],[x,.45,z],.21,.21);
  for(let i=0;i<32;i++){
    const a=i*2.4,b=k.random(),len=.39+k.random()*.58;
    k.add(new THREE.SphereGeometry(1,6,4).scale(.044,.52*len,.012).translate(0,len*.45,0)
      .rotateZ(b*.76).rotateY(a).translate(x,.43,z),i%2?0x447241:0x718f37);
  }
}

function courtyard(k:Kit){
  k.box(k.patio,-17,-3.77,0,55,.21,90);
  k.box(k.plaster,-.14,-1.94,0,3.8,3.64,29);
  for(const [x,z,rot] of [[-25,0,270],[0,-23,0],[0,23,180]]){
    k.at(x,z,rot,()=>{
      k.box(k.plaster,0,1,-2,52,10.5,4);
      k.box(red,0,6.64,-1.5,53,.82,5.4);
      for(const y of [-3.55,0,3.55]){
        k.box(cream,0,y-.1,1.04,52,.2,2.6);
        k.box(k.wainscot,0,y+.45,2.22,52,.98,.14);
        k.box(cream,0,y+.98,2.22,52,.07,.2);
        for(let j=-7;j<=7;j++){
          k.box(cream,j*3.54,y+1.74,2.18,.33,3.53,.33);
          k.box(door,j*3.54+.9,y+1.61,.05,1.86,1.62,.1);
          for(const dx of [-.5,0,.5])k.box(cream,j*3.54+.9+dx,y+1.61,.11,.055,1.62,.045);
        }
      }
    });
  }
  for(const z of [-14,-7,3,11,18])tree(k,-6.4+k.random(),z,-3.65);
  for(const z of [-12,1,9])tree(k,-17,z,-3.65);
}

function school(k:Kit){
  const b=k.box.bind(k);
  courtyard(k);
  b(k.floor,3.82,-.12,0,11.84,.24,29);
  b(cream,3.82,3.54,0,12.12,.24,29);
  b(k.plaster,9.56,1.7,0,.24,3.4,29);
  b(k.wainscot,9.44,.52,0,.04,1.04,29);
  for(const z of [-14.4,...rooms.map(r=>r[1]),14.45]){
    b(k.plaster,5.77,1.71,z,7.5,3.42,.16);b(k.wainscot,5.77,.53,z,7.5,1.06,.19);
    b(k.chrome,5.77,.055,z,7.5,.11,.21);
  }
  for(let z=-13.8;z<=14;z+=3.45){
    b(k.plaster,-1.92,1.74,z,.36,3.49,.4);b(k.wainscot,-1.92,.5,z,.384,1,.425);
    b(trim,-1.92,3.12,z,.43,.1,.48);b(cream,0,3.31,z,4,.3,.33);
    b(k.chrome,0,3.378,z+1.71,.2,.08,1.35);b(k.light,0,3.329,z+1.71,.13,.043,1.29);
  }
  b(k.wainscot,-1.94,.185,0,.2,.37,28.9);b(cream,-1.94,.38,0,.26,.055,28.9);
  for(const y of [.48,.95,1.07])b(rail,-1.92,y,0,.07,.055,29);
  for(let i=-95;i<=95;i++)b(rail,-1.92,.717,i*.15,.022,.625,.022);
  const windows=[-12,-7.1,-1.26,5.55,12.89];
  const pieces=[...windows.map(z=>[z,1.2]),...rooms.map(([z])=>[z,.87]),[14.5,0]];
  let prev=-14.5;
  for(const [z,half] of pieces.sort((a,b)=>a[0]-b[0])){
    const len=z-half-prev,mid=prev+len/2;
    b(k.plaster,1.93,2.18,mid,.2,2.49,len);b(k.wainscot,1.93,.47,mid,.21,.94,len);
    b(trim,1.93,.95,mid,.235,.05,len);b(k.chrome,1.93,.06,mid,.235,.12,len);
    prev=z+half;
    if(half===1.2){
      b(k.wainscot,1.93,.47,z,.21,.94,2.4);b(cream,1.93,2.98,z,.21,.92,2.4);
      b(k.glass,1.93,1.72,z,.015,1.61,2.4);
      for(let i=-2;i<=2;i++)b(door,1.93,1.72,z+i*.59,.14,1.63,.055);
      for(const y of [.96,2.13,2.53])b(door,1.93,y,z,.16,.056,2.4);
      b(k.stone,1.93,.91,z,.38,.074,2.56);
      for(let j=-5;j<=5;j++)b(k.chrome,1.863,1.73,z+.202*j,.012,1.56,.012);
    }
    if(half!==.87)continue;
    b(k.plaster,1.93,2.98,z,.21,.92,1.75);b(door,1.91,2.47,z,.3,.1,1.83);
    for(const s of [-1,1]){
      b(door,1.92,1.23,z+s*.825,.27,2.46,.085);
      const t=z+s*.805;
      b(door,2.34,1.21,t,.79,2.4,.065);
      for(const y of [.59,1.77])b(0x336b68,2.34,y,t,.644,1.01,.079);
      for(let j=0;j<7;j++)b(door,2.34,1.66+j*.085,t,.604,.052,.093);
      b(brass,2.64,1.1,t,.05,.17,.11);
    }
    const name=z===-4?"11A2":z===2.45?"10A5":"PHÒNG GV";
    k.sign(1.811,2.865,z,1.21,.35,-PI/2,z===10.2?"PHÒNG GIÁO VIÊN":"LỚP "+name);
    b(k.chrome,1.46,2.74,z+.908,.79,.37,.032);
    k.sign(1.46,2.74,z+.934,.76,.355,0,name);k.sign(1.46,2.74,z+.884,.76,.355,PI,name);
  }
  for(const z of corridorPlanters)planter(k,1.23,z);
  for(const {x,z} of schoolDesks){
    b(k.wood,x,.755,z,1.48,.05,.55);
    b(k.wood,x,.56,z-.245,1.35,.32,.036);
    for(const dx of [-.63,.63])for(const dz of [-.2,.2])b(rail,x+dx,.37,z+dz,.04,.74,.04);
    for(const dx of [-.37,.37])if(k.random()<.73)b(paper,x+dx,.79,z,.245,.016,.32,k.random()*.45-.21);
    k.contact(x,z,2,1.23);
  }

  for(const [i,[,front,back]] of rooms.entries()){
    for(const x of [3.5,5.65,7.8])for(const t of [.2,.5,.8]){
      const z=front+t*(back-front);
      b(k.chrome,x,3.34,z,1.36,.14,.21);b(k.light,x,3.259,z,1.3,.02,.18);
    }
    const badge=k.map.features.filter(f=>f.kind==="sign")[i].label!;
    k.sign(5.7,2.88,front+.136,4.3,.37,0,i<2?"TIÊN HỌC LỄ   •   HẬU HỌC VĂN":badge,"#a32b22");
    if(i===2)continue;
    const texture = k.label(5.7,1.66,front+.287,4.54,1.44,0,(c,w,h)=>{
      c.fillStyle="#163c34";c.fillRect(0,0,w,h);
      for(let j=0;j<235;j++){c.fillStyle="rgba(213,230,224,0.017)";c.fillRect(k.random()*w,k.random()*h,k.random()*90,k.random()*12)}
      c.font="italic 39px serif";c.fillStyle="#e5f0de";c.fillText("Ngữ văn   ·   "+badge,66,71);
      c.font="italic 32px serif";c.fillStyle="#efe0aa";
      c.fillText(i===0?"Em hiểu thế nào về hành động của người cha?":"Theo em, vì sao đèn còn sáng?",66,138);
      c.fillStyle="#e4f1df";c.font="italic 28px serif";
      c.fillText(i===0?"Đến đầu ngõ, tôi ngoái lại.":"Chuyến xe cuối đã về bến.",88,211);
      c.fillText(i===0?"Cánh cổng vẫn hé.":"Bà vẫn để đèn ngoài ngõ.",88,255);
    });
    if (i === 1) k.group.userData.lessonBoard = texture;
  }
  for(const z of [-5.66,3.87]){
    b(k.wood,1.764,1.8,z,.075,1.08,1.32);b(0x12584c,1.71,1.8,z,.045,.999,1.25);
    for(let j=0;j<4;j++)b(j===1?trim:paper,1.68,1.88-.067*(j%2),z-.415+.273*j,.009,.39,.24);
    k.sign(1.673,2.16,z,.97,.164,-PI/2,"BẢNG TIN","#226358");
  }
}

function skyline(k:Kit,ground:number){
  // Dãy nhà phố qua cửa sổ, tầng trệt và ban công.
  const b=k.box.bind(k);
  b(k.patio,0,ground-.12,0,72,.21,72);
  for(const angle of [0,90,180,270])k.at(0,0,angle,()=>{
    for(let j=-4;j<=4;j++){
      const x=j*5.15,steps=3+Math.floor(k.random()*4);
      b(j%2?0xe1cfab:0xc1c1ac,x,ground+steps*1.65,-26,5.1,steps*3.3,5);
      for(let i=0;i<steps;i++){
        const y=ground+i*3.3;
        b(door,x,y+1.53,-23.4,3.17,2.54,.1);
        b(cream,x,y+2.32,-23.29,3.3,.068,.06);
        for(const dx of [-.83,0,.83])b(trim,x+dx,y+1.42,-23.29,.038,2.48,.06);
        b(cream,x,y+.07,-22.97,5.15,.16,1.38);
        b(rail,x,y+.61,-22.32,4.78,.93,.07);
        b(paper,x,y+1.1,-22.31,4.91,.08,.1);
      }
    }
  });
  for(const x of [-14,14])for(const z of [-9,1,10])tree(k,x,z,ground);
  for(const x of [-7,2,8])tree(k,x,-15,ground);
}

function shell(k:Kit){
  const m=k.map,b=k.box.bind(k),[x,z,r,f]=m.bounds;
  const w=r-x,d=f-z, home=m.style==="home";
  const outside=["yard","heritage","site"].includes(m.style);
  const shed=["workshop","warehouse"].includes(m.style);
  const tall=shed?5.7:3.42;
  const trimColor=m.style==="clinic"?0xcce4e1:home?0x956e50:0xdbd7c9;
  skyline(k,m.style==="office"?-7:0);
  b(outside?k.patio:home?k.wood:shed?k.stone:k.floor,0,-.13,(f+z)/2,w,.26,d);
  if(outside){
    for(const side of [-1,1]) {
      b(k.plaster,side*(r+.1),.68,(z+f)/2,.19,1.36,d);
      b(k.accent,side*(r+.1),1.39,(z+f)/2,.31,.095,d);
      for(let j=z;j<f;j+=3.1)b(k.plaster,side*r,.83,j,.27,1.66,.36);
      if(m.style==="heritage")for(let j=z;j<f;j+=3.2)tree(k,side*(r+1.24),j,0);
    }
    b(k.plaster,0,.63,z-.1,w,1.26,.2);b(k.accent,0,1.31,z-.1,w,.12,.3);
    if(m.style==="site"){
      for(const i of [-1,1])for(let j=-1;j<=1;j++){
        b(k.stone,i*(r-.02),2.1,j*5,.29,4.2,.32);
        b(k.stone,i*(r-.02),4,.02,.36,.47,d);
        b(k.stone,0,4,j*5,w,.47,.31);
      }
    }
    return;
  }
  b(cream,0,tall+.075,(z+f)/2,w,.15,d);
  // Các cửa dọc nhà lấy nắng từ phố. Khung gỗ ở nhà, khung nhôm ở công sở.
  for(const side of [-1,1]){
    const xx=side*(r+.064);
    b(k.plaster,xx,tall-.34,(z+f)/2,.15,.68,d);
    b(k.plaster,xx,.42,(z+f)/2,.15,.84,d);
    b(trimColor,xx,.859,(z+f)/2,.31,.045,d);
    b(k.glass,xx,tall/2,(z+f)/2,.02,tall-1.3,d);
    for(let j=z;j<=f;j+=d/(home?5:9)){
      b(home?k.wood:k.chrome,xx,tall/2,j,.126,tall,.07);
      if(shed)b(k.chrome,xx,tall/2,j,.243,tall,.16);
    }
    for(const y of [2.35,tall-.71])b(home?k.wood:k.chrome,xx,y,(z+f)/2,.103,.057,d);
    b(k.chrome,xx,.068,(z+f)/2,.185,.136,d);
    const end=side===1?f+.074:z-.074;
    b(k.plaster,0,tall/2,end,w,tall,.14);
    b(home?k.wood:k.wainscot,0,.45,end,w,.9,.17);
    b(trimColor,0,.91,end,w,.047,.2);
    b(k.chrome,0,.061,end,w,.12,.2);
  }
  const count=home?2:4;
  for(let i=0;i<count;i++){
    const zz=z+d*(i+.5)/count;
    if(shed)b(k.chrome,0,tall-.17,zz,w,.33,.15);
    for(let j=0;j<count;j++){
      const xx=x+w*(j+.5)/count;
      b(trimColor,xx,tall-(shed?.4:.048),zz,home?.8:1.24,.098,.29);
      b(k.light,xx,tall-(shed?.46:.103),zz,home?.69:1.15,.018,.21);
    }
  }
  if(!home){
    if(!m.features.some(f=>f.kind==="sign"&&Math.abs(f.x)<3&&f.z<0)) k.sign(.1,2.63,z+.132,4.32,.57,0,m.title,m.accent);
    if(!m.features.some(f=>f.kind==="sign"&&Math.abs(f.x)<3&&f.z>0)) k.sign(.1,2.64,f-.132,4.32,.57,PI,m.title,m.accent);
  }else {
    b(k.wood,-.59,1.8,z+.053,2.93,1.65,.1);
    b(0x72969c,-.59,1.8,z+.111,2.76,1.48,.018);
    for(const dx of [-1.38,0,1.38])b(cream,-.6+dx,1.8,z+.127,.054,1.52,.04);
    b(cream,-.6,2.2,z+.127,2.76,.04,.04);
    for(const dx of [-1,1])for(let j=0;j<7;j++)
      b(j%2?0xcebaa1:0xf6e5ca,-.6+dx*(1+j*.084),1.77,z+.17+j%2*.035,.12,1.98,.046);
  }
}

// Chỉ vẽ lại dòng câu hỏi và nét phấn khi người chơi sửa phiếu.
export function updateBoard(group: THREE.Group, question: string, word?: string) {
  const texture = group.userData.lessonBoard as THREE.CanvasTexture<HTMLCanvasElement> | undefined;
  if (!texture) return;
  const ctx = texture.image.getContext("2d")!;
  ctx.fillStyle = "#163c34";
  ctx.fillRect(45, 92, 950, 76);
  ctx.fillRect(75, 260, 900, 22);
  ctx.font = "italic 32px serif";
  ctx.fillStyle = "#efe0aa";
  ctx.fillText(question, 66, 138, 910);
  const line = "Bà vẫn để đèn ngoài ngõ.";
  if (word && line.includes(word)) {
    ctx.font = "italic 28px serif";
    const x = 88 + ctx.measureText(line.slice(0, line.indexOf(word))).width;
    ctx.fillRect(x, 264, ctx.measureText(word).width, 4);
  }
  texture.needsUpdate = true;
}

export function room(map:Map3D,w:World3D,assets:Assets){
  const k=new Kit(map,assets);
  if(map.style==="school")school(k);
  else shell(k);
  fittings(k,w);
  for(const f of map.features){
    if(f.kind==="sign"&&map.style==="school")continue;
    k.at(f.x,f.z,f.rot,()=>{
      const size=equipment[f.kind];
      if(size)k.contact(0,0,size[0]+.66,size[1]+.66);
      furnish(k,f);
    });
  }
  return k.finish();
}
