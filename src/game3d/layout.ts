// SPEC-031 — chọn renderer, điều khiển, tư thế và ánh sáng.
import type { Dir } from "../game/grid";
import type { WorldData } from "../game/types";
import type { Map3D, World3D } from "./types";

// R-12. Giữ nguyên mật độ điểm ảnh khi GPU chỉ cần giảm hiệu ứng.
export function renderPixelRatio(width: number, height: number, dpr: number, software: boolean): number {
  const positive = (n: number) => Number.isFinite(n) && n > 0 ? n : 1;
  const w = positive(width);
  return software
    ? Math.min(1, 840 / w, 640 / positive(height))
    : Math.min(positive(dpr), 1.6, 2000 / w);
}

/** R-12: trung vị 120 khung cuối; đã "low" thì giữ "low". */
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
  return (Math.max(0, meters) / 1.27) % 1;
}

export function modelKeys(world: WorldData, d: World3D, id: string): string[] {
  const m = d.maps[id];
  if (!m) return [];
  return [...new Set([
    m.outfit ?? d.player_model,
    ...world.npcs.filter(n => n.map === id).map(n => d.npc_models[n.id]),
    ...m.props.map(p => p.model),
    ...(m.scenery ?? []).map(p => p.model),
  ])];
}

export function lightingFor(m: Map3D, returning: boolean) {
  return returning && m.return_lighting ? m.return_lighting : m.lighting;
}

// R-10a. Khoảng cách chiếu ngang của hai người trên trục phải camera.
export function dialogueOffset(dx: number, dz: number, yawRad: number, hasNpc: boolean): number {
  return hasNpc && Math.abs(dx * Math.cos(yawRad) + dz * Math.sin(yawRad)) < .75 ? 65 : 0;
}

// Các mốc vải theo hệ tọa độ xương spine01, từ vai phải xuống giữa thẻ.
export function badgePath(file: string): [number, number, number][] {
  const depths: Record<string, number[]> = {
    "minh.glb":     [.025, .077, .122, .147, .153, .149],
    "blouse.glb":   [.012, .078, .117, .145, .154, .145],
    "shirt.glb":    [.149, .187, .210, .217, .221, .222],
    "tailored.glb": [.147, .185, .208, .220, .227, .228],
  };
  const z = depths[file.slice(file.lastIndexOf("/") + 1)] ?? depths["shirt.glb"];
  return [
    [.10, .15, z[0]], [.10, .10, z[1]], [.075, .05, z[2]],
    [.05, 0, z[3]], [.025, -.07, z[4]], [0, -.157, z[5]],
  ];
}
