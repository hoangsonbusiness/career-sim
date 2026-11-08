// SPEC-034 — gom prop và cảnh trí của cảnh 3D thành nhóm để vẽ bằng InstancedMesh.
// Hàm thuần, KHÔNG import three: scene3d.ts dựng ma trận 4×4 từ mảng cột-major trả về ở đây.
// Lý do: đo được 361 draw call khi mỗi món đồ là một object riêng (báo cáo research ADR-009 mục 2.4).
import type { Map3D } from "./types";

export interface Placement {
  model: string;
  x: number;
  y: number;
  rot: number;
}

export interface PlacementGroup {
  model: string;
  placements: Placement[];
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** R-1: props trước, cảnh trí sau; giữ nguyên thứ tự trong file, không bỏ sót hay nhân đôi. */
export function collectPlacements(map: Pick<Map3D, "props" | "scenery">): Placement[] {
  const take = (list: { model: string; x: number; y: number; rot: number }[] | undefined): Placement[] =>
    (list ?? []).map((p) => ({ model: p.model, x: p.x, y: p.y, rot: p.rot }));
  return [...take(map.props), ...take(map.scenery)];
}

/** R-2: gom theo model; thứ tự nhóm = lần xuất hiện đầu; thứ tự trong nhóm = thứ tự vào. */
export function groupByModel(placements: Placement[]): PlacementGroup[] {
  const groups = new Map<string, PlacementGroup>();
  for (const p of placements) {
    let g = groups.get(p.model);
    if (!g) {
      g = { model: p.model, placements: [] };
      groups.set(p.model, g);
    }
    g.placements.push(p);
  }
  return [...groups.values()];
}

/**
 * R-3: cột-major 4×4 = T(tâm ô + offset) · Ry(-rot) · S(scale).
 * Bằng đúng hierarchy cũ của `instance()`: root(T tâm ô) → inner(identity) → obj(T offset · Ry · S).
 */
export function placementMatrix(p: Placement, scale: number, offset: Vec3): number[] {
  const a = -Math.PI / 180 * p.rot;
  const c = Math.cos(a);
  const s = Math.sin(a);
  // Cùng quy ước với `tileToWorld` của layout.ts (R-4b: 1 ô = 1 m, tâm ô). Viết inline để module này
  // không import giá trị nào — nhờ vậy test chạy được bằng Node mà không cần cấu hình resolve.
  const wx = p.x + 0.5;
  const wz = p.y + 0.5;
  return [
    c * scale, 0, -s * scale, 0,
    0, scale, 0, 0,
    s * scale, 0, c * scale, 0,
    wx + offset.x, offset.y, wz + offset.z, 1,
  ];
}

/** R-8: mỗi (model, primitive) là một lượt vẽ, không nhân với số placement. */
export function estimateDrawCalls(groups: PlacementGroup[], primitivesPerModel: Record<string, number>): number {
  return groups.reduce((n, g) => n + (primitivesPerModel[g.model] ?? 0), 0);
}

/** R-6: model có animation không được instance — mỗi bản cần AnimationMixer riêng. */
export function shouldInstance(hasAnimations: boolean): boolean {
  return !hasAnimations;
}
