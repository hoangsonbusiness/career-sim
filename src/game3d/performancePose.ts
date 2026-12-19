import type { Beat } from "../types/profession";
import { Quaternion, Vector3, type Bone, type Object3D } from "three";

export function shotAngle(face: number, kind: Beat["kind"]) {
  return face + (kind === "phone" ? -1.67 : kind === "answer" ? .58 : -.72);
}

const { sin, cos } = Math;
const mix = (a: number, b: number, t: number) => a + t * (b - a);

// Pha bước do người gọi truyền vào. Nội suy cả chậu và hai chân khi đổi tư thế.
export function bodyPose(b: Bone[], rest: Vector3, scale: number, seat: number, speak: number,
  phase: number, speed: number, seconds: number) {
  const root = b[0], stride = sin(phase)*speed, breathe = sin(seconds*1.9);
  const gesture = speak*(.82+.18*sin(seconds*4));
  root.position.copy(rest);
  root.position.y = mix(rest.y+.017*speed*cos(phase*2)+.001*breathe, .55/scale, seat);
  root.position.x += .024*stride+.016*(1-speed)*(1-seat);
  root.rotation.z = -.016*(1-speed)*(1-seat);
  root.rotation.y = -.082*stride;
  b[3].rotation.set(mix(-.029,.087,seat)+.006*breathe,.178*stride-.12*gesture,.018*stride);
  b[44].rotation.set(.018+.02*sin(.64*seconds)+.065*speak*sin(seconds*5),
    -.11*stride+.081*sin(.68*seconds)+.11*gesture,0);
  for (const s of [1,-1]) {
    const j=s===1?5:24,k=s===1?48:52;
    const swing=stride*s, fold=Math.max(0,s*cos(phase))**2*speed;
    const lift = s === -1 ? gesture : gesture*.28;
    b[j].rotation.set(mix(.31*swing+.073+.034*s,-.44,seat)-.62*lift,
      .04*s-.2*lift, (-.535+.016*breathe+.21*lift)*s);
    b[j+1].rotation.set(mix(.42-.1*swing,-.32,seat)-1.05*lift,.05*s+.32*lift,.001*s);
    b[j+2].rotation.set(.01+.23*lift,.02*s,.08*s+.32*lift);
    b[k].rotation.set(mix(-.386*swing-.21*fold-.042,-1.47,seat),0,-.117*s);
    b[k+1].rotation.set(mix(.076+.77*fold,1.56,seat),0,.009*s);
    b[k+2].rotation.set(mix(.31*swing-.33*fold-.025,-.08,seat),0,.038*s);
  }
}

// Tọa độ theo mét, tương đối với ghế. Đầu dòng nằm bên trái người viết.
export function inkPoint(fraction: number) {
  const row = Math.min(2, Math.floor(fraction*3));
  const along = fraction*3-row;
  return new Vector3(.024-.176*along, .80, .464-row*.033+.004*sin(along*90));
}

// Giải tam giác vai, khuỷu và cổ tay. Xương MakeHuman có trục nghỉ khác nhau
// nên xoay hướng thực của từng đoạn trong hệ tọa độ của xương cha.
function reach(arm: Bone, elbow: Bone, wrist: Bone, end: Vector3, out: Vector3) {
  const start = arm.getWorldPosition(new Vector3());
  const axis = end.clone().sub(start);
  const length = axis.length();
  axis.normalize();
  const a = elbow.getWorldPosition(new Vector3()).distanceTo(start);
  const c = wrist.getWorldPosition(new Vector3()).distanceTo(elbow.getWorldPosition(new Vector3()));
  const d = (a*a-c*c+length*length)/(2*length);
  const bend = out.addScaledVector(axis,-out.dot(axis)).normalize();
  const mid = start.addScaledVector(axis,d).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-d*d)));
  for (const [bone, child, target] of [[arm,elbow,mid],[elbow,wrist,end]] as const) {
    const dir = bone.parent!.worldToLocal(target.clone()).sub(bone.position).normalize();
    bone.quaternion.setFromUnitVectors(child.position.clone().normalize(),dir);
  }
}

export function writePose(b: Bone[], actor: Object3D, pen: Object3D, fraction: number) {
  const scale = actor.scale.y;
  const rot = actor.getWorldQuaternion(new Quaternion());
  const world = (p: Vector3) => actor.localToWorld(p.divideScalar(scale));
  b[3].rotation.set(.32,-.1,0);
  b[44].rotation.set(.42,-.08,0);
  const tip = inkPoint(fraction);
  const grip = tip.clone().add(new Vector3(-.013,.055,-.015));
  const hand = grip.clone().add(new Vector3(-.044,.02,-.077));
  reach(b[24],b[25],b[26],world(hand),new Vector3(-1,-1,-.35).applyQuaternion(rot));
  reach(b[5],b[6],b[7],world(new Vector3(.17,.855,.348)),new Vector3(1,-1,-.35).applyQuaternion(rot));
  for (const [i,side] of [[26,-1],[7,1]]) {
    const direction = new Vector3(-side*.044,-.02,.077).normalize();
    const q = new Quaternion().setFromUnitVectors(new Vector3(side*.035,-.052,.082).normalize(),direction);
    b[i].quaternion.copy(b[i].parent!.getWorldQuaternion(new Quaternion()).invert()).multiply(rot).multiply(q);
  }
  const up = grip.sub(tip).normalize().applyQuaternion(rot);
  pen.quaternion.copy(b[26].getWorldQuaternion(new Quaternion()).invert())
    .multiply(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),up));
  pen.position.copy(b[26].worldToLocal(world(tip).addScaledVector(up,.0775*scale)));
}
