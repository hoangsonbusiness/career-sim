import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Assets } from "./actors";
import type { Map3D } from "./types";

type XYZ = [number,number,number];
type Paint = number | string | T.MeshStandardMaterial;
export const brass=0xb3884e, ink=0x1c3033, paper=0xf8f0db, red=0xaf2e25, slate=0x354355;
export const PI=Math.PI;
const {cos,sin}=Math;

// Vật liệu theo m, ghép phần tĩnh theo lớp bề mặt. Tọa độ cục bộ theo từng cụm đồ.
export class Kit {
  readonly batches=new Map<T.Material,T.BufferGeometry[]>();
  readonly paint=new Map<string|number,T.MeshStandardMaterial>();
  readonly group=new T.Group();
  private seed=462;
  private placement = new T.Matrix4();
  readonly floor:T.MeshStandardMaterial;
  readonly plaster:T.MeshStandardMaterial;
  readonly wainscot:T.MeshStandardMaterial;
  readonly wood:T.MeshStandardMaterial;
  readonly stone:T.MeshStandardMaterial;
  readonly bark:T.MeshStandardMaterial;
  readonly patio:T.MeshStandardMaterial;
  readonly glass=new T.MeshStandardMaterial({color:0x63848e,transparent:true,opacity:.28,depthWrite:false,metalness:.52,roughness:.2});
  readonly steel=new T.MeshStandardMaterial({color:0x939f9f,metalness:.69,roughness:.35});
  readonly chrome=new T.MeshStandardMaterial({color:0x364343,metalness:.56,roughness:.41});
  readonly light=new T.MeshStandardMaterial({color:0xfff6e6,emissive:0xfff7e6,emissiveIntensity:1.3});
  readonly accent:T.MeshStandardMaterial;
  readonly map:Map3D;
  readonly assets:Assets;
  constructor(map:Map3D,assets:Assets) {
    this.map=map;
    this.assets=assets;
    const tile=(key:string,color:T.ColorRepresentation,roughness=.78)=>new T.MeshStandardMaterial({
      map:assets.textures.get(key),color,roughness
    });
    this.floor=tile("grey_tiles",0xfff7ed,.3);
    this.plaster=tile("plastered_wall_02",map.style==="school"?0xffe5b3:0xfff5e5);
    this.wainscot=tile("plastered_wall_02",map.style==="school"?0x6ba6ae:map.accent);
    this.wood=tile("brown_planks_03",0xe2ab76);
    this.stone=tile("concrete_floor_02",0xb7aaa1);
    this.bark=tile("bark_brown_02",0x785952);
    this.patio=tile("pavement_02",0xc7b7ab);
    this.accent=new T.MeshStandardMaterial({color:map.accent});
  }
  random(){return (this.seed=this.seed*16807%2147483647)/2147483647}
  at(x:number,z:number,degrees:number,draw:()=>void){
    const old=this.placement;
    this.placement=old.clone().multiply(new T.Matrix4().makeRotationY(-degrees*PI/180).setPosition(x,0,z));
    draw();
    this.placement=old;
  }
  add(geo:T.BufferGeometry,mat:Paint){
    let material:T.Material;
    if(mat instanceof T.Material)material=mat;
    else{
      if(!this.paint.has(mat))this.paint.set(mat,new T.MeshStandardMaterial({color:mat,roughness:.73}));
      material=this.paint.get(mat)!;
    }
    if(!this.batches.has(material))this.batches.set(material,[]);
    this.batches.get(material)!.push(geo.applyMatrix4(this.placement));
  }
  box(mat:Paint,x:number,y:number,z:number,w:number,h:number,d:number,rot=0){
    const g=new T.BoxGeometry(w,h,d);
    if(mat instanceof T.MeshStandardMaterial && mat.map){
      const {position:p,uv,normal:n}=g.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,
        Math.abs(n.getX(i))>.5?p.getZ(i)+z:p.getX(i)+x,
        Math.abs(n.getY(i))>.5?p.getZ(i)+z:p.getY(i)+y);
    }
    this.add(g.rotateY(rot).translate(x,y,z),mat);
  }
  rod(mat:Paint,a:XYZ,b:XYZ,r:number,rb=r,n=12){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
    const geo=new T.CylinderGeometry(rb,r,dir.length(),n);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    this.add(geo.translate(...u.lerp(v,.5).toArray()),mat);
  }
  ellipse(mat:Paint,x:number,y:number,z:number,w:number,h:number,d:number){
    this.add(new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z),mat);
  }
  label(x:number,y:number,z:number,w:number,h:number,rot:number,paint:(c:CanvasRenderingContext2D,w:number,h:number)=>void){
    const canvas=document.createElement("canvas");
    canvas.width=w>3?1024:w>1?512:256;
    canvas.height=Math.round(h/w*canvas.width);
    paint(canvas.getContext("2d")!,canvas.width,canvas.height);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),material);
    plane.position.set(x,y,z);
    plane.rotation.y=rot;
    plane.applyMatrix4(this.placement);
    this.group.add(plane);
    return texture;
  }
  sign(x:number,y:number,z:number,w:number,h:number,rot:number,text:string,bg="#163e60"){
    this.label(x,y,z,w,h,rot,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.strokeStyle="#f3ecd9";c.lineWidth=H*.021;c.strokeRect(5,5,W-10,H-10);
      c.fillStyle="#fff9ef";
      c.font="bold "+H*.56+"px Arial";
      c.textAlign="center";c.textBaseline="middle";c.fillText(text,W/2,H*.545,W*.87);
    });
  }

  // Bóng tiếp xúc cho vùng chân bàn và người cả ở cấu hình thấp.
  contact(x:number,z:number,w:number,d:number){
    this.add(new T.PlaneGeometry(w,d).rotateX(-PI/2).translate(x,.006,z),this.shade);
  }
  private shade=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:1});
  finish(){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=96;
    const c=canvas.getContext("2d")!,grad=c.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,"#160e09a1");grad.addColorStop(.6,"#12080547");grad.addColorStop(1,"#15090400");
    c.fillStyle=grad;c.fillRect(0,0,96,96);
    this.shade.map=new T.CanvasTexture(canvas);
    for(const [mat,list] of this.batches){
      const geo=mergeGeometries(list.map(g=>g.index?g.toNonIndexed():g));
      const mesh=new T.Mesh(geo,mat);
      mesh.castShadow=mat!==this.glass && mat!==this.shade && mat!==this.light;
      mesh.receiveShadow=mat!==this.shade;
      this.group.add(mesh);
    }
    this.batches.clear();
    return this.group;
  }
}
