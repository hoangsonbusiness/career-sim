// SPEC-033 — bỏ mọi cổng chờ người duyệt còn lại trên repo (hoàn thiện ADR-008).
// Test tĩnh: đọc file và so chuỗi. Không cần build, không cần node_modules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const lines = (rel) => read(rel).split("\n");
const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
      })
    : [];
const hits = (files, banned) =>
  files.flatMap((f) => banned.filter((b) => read(f).includes(b)).map((b) => `${f} chứa "${b}"`));
const scripts = () => walk(join(root, "scripts")).filter((p) => p.endsWith(".mjs")).map((p) => relative(root, p));

test("AC-033-01 không còn file CODEOWNERS ở bất kỳ vị trí nào", () => {
  for (const p of ["CODEOWNERS", ".gitlab/CODEOWNERS", "docs/CODEOWNERS"]) {
    assert.equal(existsSync(join(root, p)), false, `còn ${p}`);
  }
});

test("AC-033-02 Code Owner approval chỉ còn xuất hiện trong câu cấm bật", () => {
  const bad = [];
  for (const f of [".gitlab-ci.yml", "README.md", "specs/README.md"]) {
    for (const [i, line] of lines(f).entries()) {
      if (line.includes("Code Owner approval") && !/không/i.test(line)) bad.push(`${f}:${i + 1} ${line.trim()}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("AC-033-03 công cụ không còn câu bắt chờ người", () => {
  const bad = hits(scripts(), ["người duyệt", "người review", "chờ người", "CHỈ CON NGƯỜI"]);
  assert.deepEqual(bad, []);
  assert.equal(read("scripts/scope.mjs").includes("CODEOWNERS"), false, "scope.mjs còn nhắc CODEOWNERS");
});

test("AC-033-04 template spec không còn khai người duyệt", () => {
  const t = read("specs/_template.md");
  assert.equal(t.includes("người duyệt"), false);
  assert.match(t, /^owner: agent$/m);
});

test("AC-033-05 STANDARD.md không còn nhãn Review chờ người", () => {
  const cells = [...read("specs/STANDARD.md").matchAll(/\|\s*(Review|Agent tự kiểm[^|]*)\s*\|/g)].map((m) => m[1].trim());
  assert.deepEqual(cells.filter((c) => c === "Review"), []);
  assert.ok(cells.some((c) => c.startsWith("Agent tự kiểm")), cells.join(","));
});

test("AC-033-06 AGENTS.md và CLAUDE.md: bỏ cổng người cho meta.status, giữ kiểm chéo", () => {
  for (const f of ["AGENTS.md", "CLAUDE.md"]) {
    const t = read(f);
    assert.equal(t.includes("Chỉ con người mới được đổi sang"), false, `${f} còn câu cũ`);
    assert.ok(t.includes("kiểm chéo"), `${f} thiếu kiểm chéo`);
    assert.ok(t.includes("Tự merge"), `${f} thiếu luật Tự merge`);
  }
});

test("AC-033-07 PRD mục 8 bỏ bước Review người, giữ kiểm chéo", () => {
  const t = read("PRD.md");
  const s = t.slice(t.indexOf("## 8."), t.indexOf("## 9."));
  assert.equal(s.includes("Review người"), false);
  assert.ok(s.includes("kiểm chéo"), s);
});

test("AC-033-08 SPEC-008 v2: R-6, R-12 và bảng trạng thái không còn người duyệt", () => {
  const t = read("specs/SPEC-008-deep-profession-pack.md");
  assert.match(t, /^version: 2$/m);
  const s3 = t.slice(t.indexOf("## 3."), t.indexOf("## 4."));
  const s5 = t.slice(t.indexOf("## 5."), t.indexOf("## 6."));
  assert.equal(s3.includes("người duyệt"), false, s3.match(/.{0,60}người duyệt.{0,60}/)?.[0] ?? "");
  assert.equal(s5.includes("người duyệt"), false, s5.match(/.{0,60}người duyệt.{0,60}/)?.[0] ?? "");
  assert.ok(s3.includes("kiểm chéo"));
  assert.equal(t.includes("(chỉ con người"), false);
});

test("AC-033-09 SPEC-015/016/018 bỏ 'do người duyệt'", () => {
  const files = [
    "specs/SPEC-015-duoc-si.md",
    "specs/SPEC-016-luat-su.md",
    "specs/SPEC-018-giao-dich-vien-ngan-hang.md",
  ];
  assert.deepEqual(hits(files, ["do người duyệt"]), []);
});

test("AC-033-10 hook chỉ nhắc việc, không dựng lại cổng duyệt", () => {
  for (const f of [".claude/settings.json", ".codex/hooks.json"]) {
    const t = read(f);
    assert.ok(t.includes("npm run -s next"), `${f} không chạy npm run next`);
    for (const b of ["approve", "CODEOWNERS"]) assert.equal(t.includes(b), false, `${f} chứa ${b}`);
  }
});

test("AC-033-11 npm run next không còn mục chờ người", () => {
  const r = spawnSync(process.execPath, [join(root, "scripts/spec.mjs"), "next"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const b of ["Chờ ANH SON", "Cần ANH SON"]) assert.equal(r.stdout.includes(b), false, b);
  const human = r.stdout.split("\n").filter((l) => /^\s*(⏳|🚩)/.test(l));
  assert.deepEqual(human, []);
});

test("AC-033-12 không còn dấu vết chức năng của cơ chế khóa test", () => {
  const files = [...scripts(), "AGENTS.md", "CLAUDE.md", "README.md", "specs/README.md", ".gitlab-ci.yml"];
  assert.deepEqual(hits(files, ["specs/locks", "verifyLock", "lock.mjs"]), []);
  assert.equal(existsSync(join(root, "specs/locks")), false);
});

test("AC-033-13 ADR-008 được giữ và ghi việc thi hành bằng SPEC-033", () => {
  const t = read("specs/adr/ADR-008-bo-cong-approve-nguoi.md");
  assert.ok(t.includes("## Hệ quả"));
  assert.ok(t.includes("## Ghi lúc implement"));
  assert.ok(t.includes("SPEC-033"));
});

test("AC-033-14 ADR-006 không còn trạng thái chờ anh Son", () => {
  const line = lines("specs/adr/ADR-006-three-3d-world.md").find((l) => l.startsWith("- Trạng thái:"));
  assert.ok(line, "thiếu dòng Trạng thái");
  assert.equal(line.includes("chờ anh Son"), false, line);
});
