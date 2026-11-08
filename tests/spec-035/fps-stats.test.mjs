// SPEC-035 — thống kê khung hình cho harness đo FPS (B0 của ADR-009).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { percentile, summarize } from "../../scripts/lib/fps-stats.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");
const V = JSON.parse(read("tests/spec-035/vectors.json"));
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} ≠ ${b}`);

test("AC-035-01 percentile khớp toàn bộ conformance vectors", () => {
  for (const v of V.percentile) close(percentile(v.values, v.p), v.expect, JSON.stringify(v));
});

test("AC-035-02 summarize khớp toàn bộ conformance vectors", () => {
  for (const v of V.summarize) {
    const got = summarize(v.deltas);
    close(got.duration_s, v.expect.duration_s, `${v.name} duration_s`);
    close(got.fps_avg, v.expect.fps_avg, `${v.name} fps_avg`);
    close(got.fps_p5, v.expect.fps_p5, `${v.name} fps_p5`);
    close(got.fps_min, v.expect.fps_min, `${v.name} fps_min`);
    assert.equal(got.count, v.expect.count, `${v.name} count`);
    assert.equal(got.long_frames, v.expect.long_frames, `${v.name} long_frames`);
  }
});

test("AC-035-03 mảng rỗng hoặc toàn delta âm trả toàn số 0, không ném", () => {
  for (const input of [[], [-5, -1, 0], [NaN, -2]]) {
    const got = summarize(input);
    assert.equal(got.count, 0, JSON.stringify(input));
    for (const k of ["duration_s", "fps_avg", "fps_p5", "fps_min"]) assert.equal(got[k], 0, `${k} ${JSON.stringify(input)}`);
    assert.equal(got.long_frames, 0);
  }
});

test("AC-035-04 harness lái Chrome bằng CDP, không dùng dependency ngoài", () => {
  const src = read("scripts/measure-fps.mjs");
  for (const must of [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "Emulation.setCPUThrottlingRate",
    "--remote-debugging-port=0",
    "requestAnimationFrame",
  ]) assert.ok(src.includes(must), `thiếu ${must}`);
  const imports = [...src.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  for (const spec of imports) {
    const ok = spec.startsWith("node:") || spec === "./lib/fps-stats.mjs";
    assert.ok(ok, `import ngoài node:/nội bộ: ${spec}`);
  }
});

test("AC-035-05 npm run fps tồn tại và KHÔNG nằm trong npm run check", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts.fps, "node scripts/measure-fps.mjs");
  assert.equal(pkg.scripts.check.includes("fps"), false, pkg.scripts.check);
});

test("AC-035-06 harness có đủ mã lỗi, mốc thời gian và đường dẫn ghi kết quả", () => {
  const src = read("scripts/measure-fps.mjs");
  for (const must of ["E_NO_CHROME", "E_NO_START", "E_NO_CANVAS", "E_BUILD", "ms_click_to_canvas", "specs/research/b0-fps", "${angle}.json", "gl_renderer"]) {
    assert.ok(src.includes(must), `thiếu ${must}`);
  }
});

test("AC-035-07 --help exit 0 và in đường dẫn trang mặc định", () => {
  const file = join(root, "scripts/measure-fps.mjs");
  if (!existsSync(file)) assert.fail("thiếu scripts/measure-fps.mjs");
  const r = spawnSync(process.execPath, [file, "--tier", "low", "--seconds", "3", "--help"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok((r.stdout + r.stderr).includes("/nghe/giao-vien-thpt/mot-ngay/"), r.stdout + r.stderr);
});
