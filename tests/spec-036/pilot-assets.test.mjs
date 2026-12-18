// SPEC-036 — pilot B2: 10 model nội thất tự dựng bằng Blender, nén bằng gltfpack.
// Chỉ đọc GLB đã commit; KHÔNG gọi Blender (CI không có Blender — R-7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { collectPlacements, groupByModel, estimateDrawCalls } from "../../src/game3d/instancing.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");
const PILOT = "public/game3d/fittings";
const MODELS = ["bin", "cabinet", "board", "chair", "desk", "plant", "podium", "rug", "table", "bookcase"];

/** Đọc chunk JSON của GLB + kiểm magic: trả null nếu không phải GLB hợp lệ. */
function glbJson(file) {
  const b = readFileSync(file);
  if (b.length < 20 || b.toString("latin1", 0, 4) !== "glTF") return null;
  const len = b.readUInt32LE(12);
  return { bytes: b.length, json: JSON.parse(b.toString("utf8", 20, 20 + len)) };
}

/** Tam giác = indices.count/3, hoặc POSITION.count/3 nếu primitive không có indices. */
function triangles(j) {
  return j.meshes.reduce((n, m) => n + m.primitives.reduce((k, p) => {
    const acc = j.accessors[p.indices ?? p.attributes.POSITION];
    return k + Math.floor(acc.count / 3);
  }, 0), 0);
}
const primitives = (j) => j.meshes.reduce((n, m) => n + m.primitives.length, 0);

test("AC-036-01 đúng 10 GLB pilot, mỗi file ≤ 60 KB và ≤ 5 000 tam giác", () => {
  const dir = join(root, PILOT);
  assert.ok(existsSync(dir), `thiếu ${PILOT}/`);
  const files = readdirSync(dir).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4)).sort();
  assert.deepEqual(files, [...MODELS].sort());
  for (const m of MODELS) {
    const got = glbJson(join(dir, `${m}.glb`));
    assert.ok(got, `${m}.glb không phải GLB hợp lệ`);
    assert.ok(got.bytes <= 61440, `${m}.glb ${got.bytes} B > 61 440 B`);
    const tri = triangles(got.json);
    assert.ok(tri <= 5000, `${m}.glb ${tri} tam giác > 5 000`);
  }
});

test("AC-036-02 mọi GLB pilot nén meshopt + lượng tử hoá, không có ảnh", () => {
  for (const m of MODELS) {
    const { json } = glbJson(join(root, PILOT, `${m}.glb`));
    const req = json.extensionsRequired ?? [];
    assert.ok(req.includes("EXT_meshopt_compression"), `${m}: thiếu EXT_meshopt_compression`);
    assert.ok(req.includes("KHR_mesh_quantization"), `${m}: thiếu KHR_mesh_quantization`);
    assert.equal((json.images ?? []).length, 0, `${m}: còn ảnh nhúng`);
  }
});

test("AC-036-03 mỗi file có primitive và màu phẳng baseColorFactor", () => {
  for (const m of MODELS) {
    const { json } = glbJson(join(root, PILOT, `${m}.glb`));
    assert.ok(primitives(json) >= 1, `${m}: không có primitive`);
    assert.ok((json.materials ?? []).length >= 1, `${m}: không có material`);
    for (const mat of json.materials) {
      const f = mat.pbrMetallicRoughness?.baseColorFactor;
      assert.ok(Array.isArray(f) && f.length === 4, `${m}: material ${mat.name ?? "?"} thiếu baseColorFactor`);
    }
  }
});

test("AC-036-04 worlds3d khai 10 model pilot, ≥ 8 ở trường và ≥ 5 ở nhà, validate:world3d xanh", () => {
  const w = JSON.parse(read("content/worlds3d/giao-vien-thpt.json"));
  let used = 0;
  for (const m of MODELS) {
    const entry = w.models[m];
    assert.ok(entry, `thiếu model ${m} trong worlds3d`);
    assert.equal(entry.license, "/game3d/fittings/License.txt", `${m}: license sai`);
    assert.ok(existsSync(join(root, "public", entry.file)), `${m}: file ${entry.file} không tồn tại`);
  }
  const inProps = new Set(w.maps.truong.props.map((p) => p.model));
  for (const m of MODELS) if (inProps.has(m)) used++;
  assert.ok(used >= 8, `chỉ ${used} model pilot được dùng trong props của trường`);
  const inHome = new Set(w.maps.nha.props.map((p) => p.model));
  const homeUsed = MODELS.filter((m) => inHome.has(m)).length;
  assert.ok(homeUsed >= 5, `chỉ ${homeUsed} model pilot được dùng ở nhà`);
  const r = spawnSync("npm run -s validate:world3d", { cwd: root, shell: true, encoding: "utf8" });
  assert.equal(r.status, 0, (r.stdout + r.stderr).slice(-1500));
});

test("AC-036-05 có License.txt và CREDITS.md ghi đúng môi trường dựng", () => {
  for (const f of [`${PILOT}/License.txt`, `${PILOT}/CREDITS.md`]) {
    assert.ok(existsSync(join(root, f)), `thiếu ${f}`);
  }
  const c = read(`${PILOT}/CREDITS.md`);
  for (const must of [
    "Blender 4.5.15 LTS",
    "gltfpack 1.3",
    "0d2b8bb2efe97e6c8eb57de6b7322f8800e1984e3125b60decca5f6771e4773e",
  ]) assert.ok(c.includes(must), `CREDITS.md thiếu "${must}"`);
});

test("AC-036-06 assets:pilot tất định, báo lỗi rõ, không nằm trong check", () => {
  const src = read("scripts/build-pilot-assets.mjs");
  for (const must of ["--factory-startup", "gltfpack", "-cc", "E_NO_BLENDER", "E_NO_GLTFPACK", "E_BUDGET"]) {
    assert.ok(src.includes(must), `thiếu ${must}`);
  }
  const py = read("scripts/blender/build-pilot-assets.py");
  assert.ok(py.includes("export_format"), "script Python thiếu export_format");
  assert.ok(py.includes("export_apply=True"), "script Python thiếu export_apply=True");
  assert.equal(/^import random|from random/m.test(py), false, "script Python dùng random (R-5)");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  for (const spec of imports) assert.ok(spec.startsWith("node:") || spec.startsWith("./"), `import ngoài node: ${spec}`);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts["assets:pilot"], "node scripts/build-pilot-assets.mjs");
  assert.equal(pkg.scripts.check.includes("assets:pilot"), false);
  assert.ok(existsSync(join(root, "scripts/blender/build-pilot-assets.py")), "thiếu script Python của Blender");
});

test("AC-036-07 draw call bản đồ trường sau khi thay model ≤ 60", () => {
  const w = JSON.parse(read("content/worlds3d/giao-vien-thpt.json"));
  const prims = Object.fromEntries(Object.entries(w.models).map(([k, v]) => [
    k, primitives(glbJson(join(root, "public", v.file)).json),
  ]));
  const calls = estimateDrawCalls(groupByModel(collectPlacements(w.maps.truong)), prims);
  assert.ok(calls <= 60, `draw call ${calls} > 60`);
});

test("AC-036-09 đồ dùng theo mét của mẫu sau vai",async()=>{
  const {GLTFLoader}=await import("three/addons/loaders/GLTFLoader.js");
  const {MeshoptDecoder}=await import("three/addons/libs/meshopt_decoder.module.js");
  const {Box3,Vector3}=await import("three");
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const dims=async k=>{
    const bytes=readFileSync(join(PILOT,k+".glb"));
    const asset=await loader.parseAsync(Uint8Array.from(bytes).buffer,"");
    return new Box3().setFromObject(asset.scene).getSize(new Vector3());
  };
  assert.ok((await dims("board")).x>=3);
  assert.ok((await dims("chair")).x<.6);
  const h=(await dims("desk")).y;
  assert.ok(h>=.72&&h<=.9);
});
