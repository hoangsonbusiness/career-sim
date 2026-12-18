#!/usr/bin/env node
// SPEC-036 — dựng 10 model nội thất bằng Blender rồi nén bằng gltfpack, sau đó kiểm ngân sách.
//   npm run assets:pilot                 # dựng lại toàn bộ (cần Blender + gltfpack)
//   npm run assets:pilot -- --check      # chỉ kiểm ngân sách trên file đã có (không cần Blender)
//   npm run assets:pilot -- --blender <file> --gltfpack <file>
// KHÔNG nằm trong `npm run check` (R-7): CI không có Blender; test chỉ đọc GLB đã commit.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(root, "public/game3d/fittings");
const PY_SCRIPT = join(root, "scripts/blender/build-pilot-assets.py");
const MODELS = ["bin", "cabinet", "board", "chair", "desk", "plant", "podium", "rug", "table", "bookcase"];
const MAX_BYTES = 61440; // R-1: 60 KB
const MAX_TRIS = 5000; // R-1

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const checkOnly = args.includes("--check");

function die(code, msg) {
  console.error(`✗ ${code}: ${msg}`);
  process.exit(1);
}

function findBin(explicit, envVar, candidates, name) {
  for (const c of [explicit, process.env[envVar], ...candidates]) {
    if (c && existsSync(c)) return c;
  }
  for (const n of [name]) {
    const r = spawnSync("command", ["-v", n], { shell: true, encoding: "utf8" });
    const p = (r.stdout || "").trim();
    if (p) return p;
  }
  return null;
}

/** Đọc chunk JSON của GLB (magic "glTF"). */
function glbInfo(file) {
  const b = readFileSync(file);
  if (b.length < 20 || b.toString("latin1", 0, 4) !== "glTF") return null;
  const json = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  const prims = json.meshes.reduce((n, m) => n + m.primitives.length, 0);
  const tris = json.meshes.reduce((n, m) => n + m.primitives.reduce((k, p) => {
    const acc = json.accessors[p.indices ?? p.attributes.POSITION];
    return k + Math.floor(acc.count / 3);
  }, 0), 0);
  return { bytes: b.length, prims, tris, images: (json.images ?? []).length, required: json.extensionsRequired ?? [] };
}

/** R-1..R-4: kiểm từng file, in bảng, trả về danh sách vi phạm. */
function checkBudget() {
  const bad = [];
  console.log("\n  model        byte    tam giác  prim  ext");
  for (const m of MODELS) {
    const file = join(OUT_DIR, `${m}.glb`);
    if (!existsSync(file)) { bad.push(`${m}.glb không tồn tại`); continue; }
    const i = glbInfo(file);
    if (!i) { bad.push(`${m}.glb không phải GLB hợp lệ`); continue; }
    if (i.bytes > MAX_BYTES) bad.push(`${m}.glb ${i.bytes} B > ${MAX_BYTES} B`);
    if (i.tris > MAX_TRIS) bad.push(`${m}.glb ${i.tris} tam giác > ${MAX_TRIS}`);
    if (i.images > 0) bad.push(`${m}.glb còn ${i.images} ảnh (R-3)`);
    for (const ext of ["EXT_meshopt_compression", "KHR_mesh_quantization"]) {
      if (!i.required.includes(ext)) bad.push(`${m}.glb thiếu ${ext}`);
    }
    console.log(`  ${m.padEnd(12)} ${String(i.bytes).padStart(6)}  ${String(i.tris).padStart(8)}  ${String(i.prims).padStart(4)}  ${i.required.join(",")}`);
  }
  return bad;
}

if (checkOnly) {
  const bad = checkBudget();
  if (bad.length) die("E_BUDGET", "\n   - " + bad.join("\n   - "));
  console.log(`\n✓ ${MODELS.length} model trong ngân sách (≤ ${MAX_BYTES} B, ≤ ${MAX_TRIS} tam giác)`);
  process.exit(0);
}

const blender = findBin(opt("--blender", null), "BLENDER", [join(homedir(), "opt/blender-4.5.15-linux-x64/blender")], "blender");
if (!blender) die("E_NO_BLENDER", "không tìm thấy Blender; cài hoặc truyền --blender <file>");
const gltfpack = findBin(opt("--gltfpack", null), "GLTFPACK", [join(homedir(), "opt/gltfpack/gltfpack")], "gltfpack");
if (!gltfpack) die("E_NO_GLTFPACK", "không tìm thấy gltfpack; tải binary hoặc truyền --gltfpack <file>");

const raw = mkdtempSync(join(tmpdir(), "pilot-raw-"));
const env = { ...process.env, PILOT_OUT: raw };
console.log(`→ Blender: ${blender}`);
const b = spawnSync(blender, ["-b", "--factory-startup", "--python", PY_SCRIPT], { cwd: root, env, encoding: "utf8" });
if (b.status !== 0) {
  rmSync(raw, { recursive: true, force: true });
  die("E_BLENDER", "Blender exit khác 0:\n" + (b.stdout + b.stderr).split("\n").slice(-40).join("\n"));
}
const exported = (b.stdout || "").split("\n").filter((l) => l.includes("PILOT_EXPORTED")).length;
if (exported !== MODELS.length) {
  rmSync(raw, { recursive: true, force: true });
  die("E_BLENDER", `Blender chỉ xuất ${exported}/${MODELS.length} model`);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const m of MODELS) {
  const src = join(raw, `${m}.glb`);
  if (!existsSync(src)) { rmSync(raw, { recursive: true, force: true }); die("E_BLENDER", `thiếu ${m}.glb từ Blender`); }
  const out = join(OUT_DIR, `${m}.glb`);
  // -cc: meshopt + lượng tử hoá; -kn: giữ tên node (R-2). Không -tc: pilot không có texture (R-3).
  const g = spawnSync(gltfpack, ["-i", src, "-o", out, "-cc", "-kn"], { cwd: root, encoding: "utf8" });
  if (g.status !== 0) { rmSync(raw, { recursive: true, force: true }); die("E_GLTFPACK", `${m}: ` + (g.stdout + g.stderr).slice(-500)); }
}
rmSync(raw, { recursive: true, force: true });

const bad = checkBudget();
const total = MODELS.reduce((n, m) => n + statSync(join(OUT_DIR, `${m}.glb`)).size, 0);
console.log(`\n  tổng: ${total} B cho ${MODELS.length} model`);
if (bad.length) die("E_BUDGET", "\n   - " + bad.join("\n   - "));
console.log(`✓ ${MODELS.length} model trong ngân sách (≤ ${MAX_BYTES} B, ≤ ${MAX_TRIS} tam giác)`);

if (readdirSync(OUT_DIR).filter((f) => f.endsWith(".glb")).length !== MODELS.length) {
  die("E_BUDGET", "thư mục pilot có file GLB lạ");
}
