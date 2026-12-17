// SPEC-031 — hàm thuần của cảnh 3D: toạ độ, camera, ánh xạ phím, chọn ô bằng tia, chất lượng, renderer.
// Không phụ thuộc Three.js để test được không cần trình duyệt. Chỉ import kiểu (Node chạy .ts cần đuôi file).
import type { Dir, Pos } from "../game/grid";
import type { WorldData } from "../game/types";
import type { Map3D, World3D } from "./types";

export type Quarter = 0 | 1 | 2 | 3;
export interface Vec3 { x: number; y: number; z: number }

const DIRS: Dir[] = ["up", "right", "down", "left"];
const YAW: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

/** R-4b: 1 ô = 1 m; tâm ô. */
export function tileToWorld(p: Pos): { x: number; z: number } {
  return { x: p.x + 0.5, z: p.y + 0.5 };
}

/** R-4b */
export function worldToTile(x: number, z: number, width: number, height: number): Pos | null {
  const tx = Math.floor(x);
  const ty = Math.floor(z);
  if (tx < 0 || ty < 0 || tx >= width || ty >= height) return null;
  return { x: tx, y: ty };
}

/** R-6: "lên" luôn là đi xa khỏi camera. */
export function rotateDir(d: Dir, q: Quarter): Dir {
  return DIRS[(DIRS.indexOf(d) + q) % 4];
}

/** R-7 */
export function snapQuarter(yawDeg: number): Quarter {
  return ((((Math.round(yawDeg / 90) % 4) + 4) % 4) as Quarter);
}

/** R-8: giao tia với mặt đất y = 0. */
export function pickTile(origin: Vec3, dir: Vec3, width: number, height: number): Pos | null {
  if (dir.y >= 0) return null;
  const s = -origin.y / dir.y;
  return worldToTile(origin.x + s * dir.x, origin.z + s * dir.z, width, height);
}

function dirBetween(from: Pos, to: Pos): Dir | null {
  if (to.x > from.x) return "right";
  if (to.x < from.x) return "left";
  if (to.y < from.y) return "up";
  if (to.y > from.y) return "down";
  return null;
}

/** R-5: chặn t vào [0,1] rồi nội suy tuyến tính; from = to → yaw 180. */
export function stepPose(from: Pos, to: Pos, t: number): { x: number; z: number; yawDeg: number } {
  const k = Math.min(1, Math.max(0, t));
  const a = tileToWorld(from);
  const b = tileToWorld(to);
  const d = dirBetween(from, to);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yawDeg: d === null ? 180 : YAW[d] };
}

/** R-14: trung vị 120 khung cuối; đã "low" thì giữ "low". */
export function chooseQuality(fps: number[], current: "high" | "low"): "high" | "low" {
  if (current === "low") return "low";
  if (fps.length < 120) return current;
  const s = fps.slice(-120).sort((a, b) => a - b);
  const median = (s[59] + s[60]) / 2;
  return median < 45 ? "low" : "high";
}

/** R-16 */
export function chooseRenderer(has3d: boolean, caps: { webgl2: boolean }): "three" | "phaser" {
  return has3d && caps.webgl2 ? "three" : "phaser";
}

/** R-9 */
export function isTap(dxPx: number, dyPx: number, ms: number): boolean {
  return Math.hypot(dxPx, dyPx) < 8 && ms < 300;
}

const KEY_CODES: Record<string, Dir | "interact"> = {
  KeyW: "up", ArrowUp: "up", KeyD: "right", ArrowRight: "right",
  KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left",
  KeyE: "interact", Space: "interact", Enter: "interact", NumpadEnter: "interact",
};

/** R-6b (BUG-005): tra theo vị trí phím vật lý, không theo ký tự — bộ gõ Telex không làm sai được. */
export function keyAction(code: string): Dir | "interact" | null {
  return Object.prototype.hasOwnProperty.call(KEY_CODES, code) ? KEY_CODES[code] : null;
}

export type KeyEffect = { kind: "press" | "release" | "tap"; dir: Dir } | { kind: "interact" } | null;
export interface KeyTracker { down(code: string, keyCode: number): KeyEffect; up(code: string): KeyEffect; imeSeen(): boolean }

/**
 * R-6c (BUG-005): Unikey/EVKey hay nuốt keydown thật của W/A/S/D và chèn sự kiện giả code = "", keyCode = 231;
 * keyup thật vẫn tới đúng code. Phím nhả mà chưa từng thấy keydown → coi là một lần bấm (tap).
 */
export function createKeyTracker(): KeyTracker {
  const down = new Set<string>();
  let ime = false;
  return {
    down(code, keyCode) {
      const a = keyAction(code);
      if (a === null) {
        if (code === "" && (keyCode === 229 || keyCode === 231)) ime = true;
        return null;
      }
      down.add(code);
      return a === "interact" ? { kind: "interact" } : { kind: "press", dir: a };
    },
    up(code) {
      const a = keyAction(code);
      if (a === null) return null;
      if (down.delete(code)) return a === "interact" ? null : { kind: "release", dir: a };
      return a === "interact" ? { kind: "interact" } : { kind: "tap", dir: a };
    },
    imeSeen: () => ime,
  };
}

// SPEC-031 R-12. Thời gian bám tính bằng giây, thời gian xoay bằng mili giây.
export function followAlpha(dt: number, reduced: boolean) {
  return reduced ? 1 : -Math.expm1(-Math.max(0, dt) / 0.085);
}

export function turnAngle(from: number, to: number, ms: number, reduced: boolean) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * (reduced ? 1 : Math.min(1, Math.max(0, ms / 100)));
}

export function stridePhase(meters: number) {
  return (Math.max(0, meters) / 2) % 1;
}

export function modelKeys(world: WorldData, d: World3D, id: string): string[] {
  const m = d.maps[id];
  if (!m) return [];
  return [...new Set([
    d.player_model,
    ...world.npcs.filter(n => n.map === id).map(n => d.npc_models[n.id]),
    ...m.props.map(p => p.model),
    ...(m.scenery ?? []).map(p => p.model),
    ...(m.seating?.npcs.length ? [m.seating.model] : []),
  ])];
}

export function lightingFor(m: Map3D, returning: boolean) {
  return returning && m.return_lighting ? m.return_lighting : m.lighting;
}

// Khoảng cách ngang tới đoạn nối ngực nhân vật với camera và độ cao tại điểm chiếu.
export function obstructs(px: number, pz: number, cx: number, cz: number, cy: number,
  x: number, z: number, height: number, radius: number) {
  const dx = cx - px, dz = cz - pz;
  const t = ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz);
  return t > 0 && t < 1 && height > 0.75 + t * (cy - 0.75)
    && (x - px - t * dx) ** 2 + (z - pz - t * dz) ** 2 < radius ** 2;
}

// R-10a. Khoảng cách chiếu ngang của hai người trên trục phải camera.
export function dialogueOffset(dx: number, dz: number, yawRad: number, hasNpc: boolean): number {
  return hasNpc && Math.abs(dx * Math.cos(yawRad) + dz * Math.sin(yawRad)) < .75 ? 65 : 0;
}
