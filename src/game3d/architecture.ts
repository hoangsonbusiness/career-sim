// SPEC-031 R-12 — vật liệu và kiến trúc dùng chung. Tất cả khoảng cách theo mét.
import * as THREE from "three/webgpu";
import type { WorldMap } from "../game/types";
import type { Pos } from "../game/grid";
import type { FloorMaterial, Map3D, WallMaterial } from "./types";

const COLORS: Record<FloorMaterial | WallMaterial, string> = {
  grass: "#88be79", brick: "#c9785a", tile: "#e6dccb", wood: "#e7b782", concrete: "#b7b3ac", sand: "#e3cf9f",
  plaster: "#fff1d6", hedge: "#5f8f3e",
};

function texture(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function floorFinish(k: FloorMaterial) {
  return texture(c => {
    c.fillStyle = COLORS[k];
    c.fillRect(0, 0, 256, 256);
    if (k === "wood" || k === "brick") {
      const wood = k === "wood", rows = wood ? 4 : 8;
      for (let i = 0; i < rows; i++) {
        const h = 256 / rows, w = wood ? 256 : 64;
        for (let x = i % 2 ? -w / 2 : 0; x < 256; x += w) {
          c.fillStyle = ["#76331b12", "#fff1da24", "#f694470c", "#fff2d414"][i % 4];
          c.fillRect(x, i * h, w, h);
          c.strokeStyle = wood ? "#96543170" : "#fff8e582";
          c.lineWidth = wood ? 1.7 : 3;
          c.strokeRect(x, i * h, w, h);
        }
        if (wood) for (let j = 1; j < 11; j++) {
          const u = (j * 37 + i * 17) % 256, v = i * h + 5 * j;
          c.strokeStyle = "#a1573722";
          c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + 10, v + 2, u + 69, v); c.stroke();
        }
      }
    } else if (k === "tile" || k === "concrete") {
      c.lineWidth = 4;
      c.strokeStyle = "#816a5b55";
      c.strokeRect(0, 0, 256, 256);
      if (k === "tile") {
        c.fillStyle = "#51898a";
        for (const u of [0, 256]) for (const v of [0, 256]) {
          c.beginPath(); c.moveTo(u, v); c.lineTo(u ? 240 : 16, v);
          c.lineTo(u, v ? 240 : 16); c.fill();
        }
      }
    } else {
      c.fillStyle = "#376e4325";
      for (let i = 0; i < 100; i++) c.fillRect(i * 137 % 256, i * i * 31 % 251, 5, 8);
    }
  });
}

export function contactMaterial() {
  const map = texture(c => {
    const shadow = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    shadow.addColorStop(0, "#341c18a6");
    shadow.addColorStop(0.53, "#48271f50");
    shadow.addColorStop(1, "#48271f00");
    c.fillStyle = shadow;
    c.fillRect(0, 0, 256, 256);
  });
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

export function contactPlane() {
  return new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}

type Part = [color: string, x: number, y: number, z: number, width: number, height: number, depth: number];
interface Panel { x: number; z: number; first: number; end: number; scale: number }

// Một khối cơ sở dùng chung cho phào, chân tường, khung cửa và kính.
function wallParts(h: number, color: string, window: boolean): Part[] {
  const trim = "#965c3b", frame = "#fff6dd", teal = "#62978e";
  const parts: Part[] = [
    [color, 0, .42, 0, 1, .84, 0.18],
    [teal, 0, .33, 0, 1, .66, .19],
    [trim, 0, .07, 0, 1, .14, .22],
    [frame, 0, .69, 0, 1, .065, .215],
    [trim, 0, h - .05, 0, 1, .1, .21],
  ];
  if (!window) parts.push([color, 0, (h + .74) / 2, 0, 1, h - .94, 0.18]);
  else {
    const top = h - .28;
    parts.push(
      [color, 0, h - .19, 0, 1, .18, 0.18],
      ["#a7dfe8", 0, (top + .84) / 2, 0, 1, top - .84, .025],
      [frame, 0, top, 0, 1, .08, .135],
      [frame, 0, top - .39, 0, 1, .036, .08],
      [trim, 0, .86, 0, 1, .071, .32],
    );
    for (const x of [-.47, 0, .47]) parts.push([frame, x, (top + .84) / 2, 0, .053, top - .84, .11]);
  }
  return parts;
}

function wallsFor(group: THREE.Group, tiles: Pos[], m: Map3D) {
  const h = m.wall.height, color = COLORS[m.wall.material];
  const occupied = new Set(tiles.map(p => p.x + "," + p.y));
  const has = (x: number, y: number) => occupied.has(x + "," + y);
  const panels: Panel[] = [], parts: Part[] = [];
  for (const { x, y } of tiles) {
    const row = has(x - 1, y) || has(x + 1, y);
    const col = has(x, y - 1) || has(x, y + 1);
    const first = parts.length;
    const build = (vertical: boolean) => {
      const index = vertical ? y : x;
      const glass = h > 1.9 && m.wall.material === "plaster" && index % 5 >= 2 && index % 5 <= 3 && !(row && col);
      for (const [c, u, v, z, w, height, d] of wallParts(h, color, glass)) {
        parts.push(vertical ? [c, x + .5 + z, v, y + .5 + u, d, height, w] : [c, x + .5 + u, v, y + .5 + z, w, height, d]);
      }
    };
    if (h < 1.1) parts.push([color, x + .5, h / 2, y + .5, 1, h, 1]);
    else {
      if (row || !col) build(false);
      if (col) build(true);
    }
    panels.push({ x: x + .5, z: y + .5, first, end: parts.length, scale: 1 });
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ roughness: .92 }), parts.length);
  const mat = new THREE.Matrix4();
  const place = (i: number, scale: number) => {
    const [, x, y, z, w, height, d] = parts[i];
    mesh.setMatrixAt(i, mat.makeScale(w, height * scale, d).setPosition(x, y * scale, z));
  };
  parts.forEach(([c], i) => {
    place(i, 1);
    mesh.setColorAt(i, new THREE.Color(c));
  });
  mesh.computeBoundingSphere();
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return (x: number, z: number, yaw: number, smoothing: number) => {
    const fx = Math.sin(yaw), fz = -Math.cos(yaw);
    let dirty = false;
    for (const p of panels) {
      const depth = (p.x - x) * fx + (p.z - z) * fz;
      const goal = depth < -.55 ? .15 / h : 1;
      if (p.scale === goal) continue;
      p.scale = Math.abs(goal - p.scale) < .005 ? goal : p.scale + smoothing * (goal - p.scale);
      for (let i = p.first; i < p.end; i++) place(i, p.scale);
      dirty = true;
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  };
}

// Đèn đọc sách cho bàn soạn ở phòng có cảnh tối. Chụp đèn hướng về cuốn vở.
function readingLamp(group: THREE.Group, desk: Pos) {
  const lamp = new THREE.Group();
  lamp.position.set(desk.x + .96, .796, desk.y + .6);
  const paint = new THREE.MeshStandardMaterial({ color: "#168782", roughness: .32 });
  const brass = new THREE.MeshStandardMaterial({ color: "#ffbe67", roughness: .44 });
  const part = (material: THREE.Material, top: number, bottom: number, height: number, x: number, y: number, tilt = 0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 16), material);
    mesh.castShadow = true;
    mesh.position.set(x, y, 0);
    mesh.rotation.z = tilt;
    lamp.add(mesh);
  };
  part(paint, .09, .118, .045, 0, .022);
  part(brass, .019, .019, .41, 0, .23);
  part(brass, .02, .02, .19, -.07, .48, .98);
  part(paint, .062, .137, .16, -.16, .46, -.36);
  part(brass, .137, .14, .019, -.19, .38, -.36);
  group.add(lamp);
}

export function architecture(group: THREE.Group, m: WorldMap, d: Map3D) {
  const desk = d.props.find(p => p.model === "desk");
  if (desk && d.return_lighting === "evening") readingLamp(group, desk);
  const covered = new Set(d.props.filter(p => p.blocks).map(p => p.y * m.width + p.x));
  const floors = new Map<FloorMaterial, Pos[]>(), walls: Pos[] = [];
  const regions = [...d.floor.regions].reverse();
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    const region = regions.find(r => x >= r.x && x < r.x+r.w && y >= r.y && y < r.y+r.h);
    const k = region?.material ?? d.floor.default;
    if (!floors.has(k)) floors.set(k, []);
    floors.get(k)!.push({ x, y });
    const i = y*m.width+x;
    if (m.solid[i] && !covered.has(i)) walls.push({ x, y });
  }
  const mat = new THREE.Matrix4();
  const plane = contactPlane();
  for (const [k, tiles] of floors) {
    const material = new THREE.MeshStandardMaterial({ map: floorFinish(k), roughness: .88 });
    const floor = new THREE.InstancedMesh(plane, material, tiles.length);
    tiles.forEach((p,i) => floor.setMatrixAt(i, mat.makeTranslation(p.x+.5, 0, p.y+.5)));
    floor.receiveShadow = true;
    floor.computeBoundingSphere();
    group.add(floor);
  }
  const wooden = d.floor.default === "wood";
  const ground = new THREE.Mesh(new THREE.BoxGeometry(m.width+80, .1, m.height+80),
    new THREE.MeshStandardMaterial({ color: wooden ? "#31454e" : COLORS[d.floor.default] }));
  ground.position.set(m.width/2, wooden ? -.47 : -.061, m.height/2);
  ground.receiveShadow = true;
  group.add(ground);
  if (wooden) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(m.width, .42, m.height), new THREE.MeshStandardMaterial({color:"#955539"}));
    base.position.set(m.width/2,-.215,m.height/2);
    group.add(base);
  }
  return wallsFor(group, walls, d);
}
