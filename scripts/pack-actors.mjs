// SPEC-031. Đóng gói lại từ GLB Kenney gốc (giữ rig, tên node và nhúng bảng màu).
// node scripts/pack-actors.mjs <thư mục GLB gốc> [gltfpack]
import { cpSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { homedir, tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

const [src, pack = join(homedir(), "opt/gltfpack/gltfpack")] = process.argv.slice(2);
if (!src) throw new Error("Thiếu thư mục nguồn GLB");
const world = JSON.parse(readFileSync("content/worlds3d/giao-vien-thpt.json"));
const tmp = mkdtempSync(join(tmpdir(),"actor-"));
try {
  cpSync("public/game3d/kenney-mini/Textures", join(tmp, "Textures"), { recursive: true });
  for (const model of Object.values(world.models)) {
    if (!model.file.startsWith("/game3d/kenney-mini/")) continue;
    const out = "public" + model.file;
    const name = out.split("/").pop();
    const bytes = readFileSync(join(src, name));
    const end = 20 + bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.toString("utf8", 20, end));
    doc.animations = doc.animations.filter(a => ["Idle", "Walk", "sit"].includes(a.name));
    if (doc.animations.length !== 3) throw new Error(name + " thiếu clip");
    // Giữ khối nhị phân. gltfpack sẽ bỏ accessor và bufferView không còn ai tham chiếu.
    const json = Buffer.from(JSON.stringify(doc));
    const pad = Buffer.alloc((4-json.length%4)%4, 32);
    const glb = Buffer.concat([bytes.subarray(0,20), json, pad, bytes.subarray(end)]);
    glb.writeUInt32LE(glb.length, 8);
    glb.writeUInt32LE(json.length + pad.length, 12);
    const file = join(tmp,name);
    writeFileSync(file,glb);
    execFileSync(pack, ["-i", file, "-o", out, "-kn", "-cc"]);
  }
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
