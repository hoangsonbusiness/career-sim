import * as T from "three";
import { inkPoint } from "./performancePose";

// Tờ bài trên cuốn sổ đã có trong GLB. Vẽ thêm từng chữ khi đầu bút đi qua.
export class MarkingSheet {
  private canvas = document.createElement("canvas");
  private texture = new T.CanvasTexture(this.canvas);
  readonly mesh = new T.Mesh(new T.PlaneGeometry(.278,.306),
    new T.MeshBasicMaterial({map:this.texture,toneMapped:false}));
  private last = -1;
  private lines: string[] = [];

  constructor() {
    this.canvas.width = 556;
    this.canvas.height = 612;
    this.texture.anisotropy = 4;
    this.texture.colorSpace = T.SRGBColorSpace;
    this.mesh.rotation.x = -Math.PI/2;
    this.mesh.visible = false;
  }

  place(x:number,z:number, writing:string) {
    this.mesh.position.set(x+.068,.822,z-.493);
    this.mesh.visible = true;
    const words = writing.split(" ");
    this.lines = [];
    for (let row=0;row<3;row++) {
      const limit = words.join(" ").length/(3-row);
      let line = words.shift() ?? "";
      while(words.length && (row===2 || line.length + words[0].length/2 < limit))
        line += " " + words.shift();
      this.lines.push(line);
    }
    this.last = -1;
    this.draw(0);
  }

  draw(fraction:number) {
    const step = Math.floor(fraction*150);
    if(step===this.last)return;
    this.last=step;
    const c=this.canvas.getContext("2d")!;
    c.fillStyle="#fffaea";
    c.fillRect(0,0,556,612);
    c.strokeStyle="#acc1c8";
    c.beginPath();
    for(let y=63;y<612;y+=33){ c.moveTo(0,y);c.lineTo(556,y); }
    c.stroke();
    c.fillStyle="#224369";
    c.font="bold 25px serif";
    c.fillText("Bài luyện viết",190,62);
    c.font="bold italic 22px serif";
    c.fillText("Người bố rất yêu thương con.",60,157);
    c.fillText("Em nghĩ bố cũng muốn đi theo.",60,223);
    c.fillRect(58,215,291,2);
    c.fillStyle="#a20b17";
    c.font="bold italic 27px serif";
    this.lines.forEach((line,i)=>{
      const t=Math.min(1,Math.max(0,3*fraction-i));
      const p=inkPoint(i/3);
      const x=(.139-.068-p.x)*2000, y=(.153+.493-p.z)*2000;
      c.save();
      c.beginPath(); c.rect(x,y-35,t*352,47); c.clip();
      c.translate(x,y);
      c.scale(352/Math.max(1,c.measureText(line).width),1);
      c.fillText(line,0,0);
      c.restore();
    });
    this.texture.needsUpdate=true;
  }
}
