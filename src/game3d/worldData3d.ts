// SPEC-031 — đọc và ghi công tài nguyên cục bộ tại thời điểm build.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { World3D } from "./types";

export function loadWorld3D(professionId: string): World3D | null {
  const file=join(process.cwd(),"content/worlds3d",professionId+".json");
  return existsSync(file) ? JSON.parse(readFileSync(file,"utf8")) as World3D : null;
}

export function assetCredits(w:World3D):string[]{
  const licenses=new Set([...Object.values(w.models).map(m=>m.license),"/game3d/surfaces/License.txt"]);
  return [...licenses].map(f=>readFileSync(join(process.cwd(),"public",f),"utf8").trim().split(/\r?\n/)[0].trim());
}
