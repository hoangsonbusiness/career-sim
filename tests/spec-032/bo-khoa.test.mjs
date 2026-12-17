// SPEC-032 — bỏ cơ chế khóa test (specs/locks + scripts/lib/lock.mjs).
// AC-032-04..06 chạy trên bản chép repo (như tests/tooling/bug-001.test.mjs) để không đổi trạng thái spec thật.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
      })
    : [];

/** Bản chép repo, bỏ .git/node_modules/out/.next và toàn bộ tests (gây đệ quy, cần dependency). */
const SKIP = [".git", "node_modules", "out", ".next", "tests"];
function sandbox({ tests: dirs = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "spec032-"));
  cpSync(root, dir, {
    recursive: true,
    filter: (src) => {
      const r = relative(root, src);
      return !SKIP.some((s) => r === s || r.startsWith(s + sep));
    },
  });
  for (const d of dirs) cpSync(join(root, "tests", d), join(dir, "tests", d), { recursive: true });
  return dir;
}
// Node đặt NODE_TEST_CONTEXT cho tiến trình test; `node --test` lồng nhau thấy biến này sẽ bỏ qua việc chạy test.
const env = { ...process.env };
delete env.NODE_TEST_CONTEXT;
const run = (dir, args) => spawnSync(process.execPath, [join(dir, "scripts/spec.mjs"), ...args], { cwd: dir, encoding: "utf8", env });

test("AC-032-01 mã nguồn không còn tham chiếu cơ chế khóa", () => {
  const banned = ["lock.mjs", "verifyLock", "writeLock", "readLock", "removeLock"];
  const hits = walk(join(root, "scripts"))
    .filter((p) => p.endsWith(".mjs"))
    .flatMap((p) =>
      banned.filter((b) => readFileSync(p, "utf8").includes(b)).map((b) => `${relative(root, p)} chứa ${b}`),
    );
  assert.deepEqual(hits, []);
  assert.equal(existsSync(join(root, "scripts/lib/lock.mjs")), false, "scripts/lib/lock.mjs phải bị xóa");
});

test("AC-032-02 thư mục specs/locks không còn", () => {
  assert.equal(existsSync(join(root, "specs/locks")), false);
});

test("AC-032-03 trace --check xanh trên repo hiện tại", () => {
  const r = spawnSync(process.execPath, [join(root, "scripts/trace.mjs"), "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stderr.trim(), "");
});

test("AC-032-04 approve trên spec implemented giữ nguyên implemented, không tạo lock", () => {
  const dir = sandbox();
  assert.match(readFileSync(join(dir, "specs/SPEC-006-world-game.md"), "utf8"), /^status: implemented$/m);
  const r = run(dir, ["approve", "SPEC-006", "--by", "agent"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const fm = readFileSync(join(dir, "specs/SPEC-006-world-game.md"), "utf8");
  assert.match(fm, /^status: implemented$/m);
  assert.match(fm, /^approved_by: agent$/m);
  assert.equal(existsSync(join(dir, "specs/locks")), false, "approve không được tạo specs/locks");
});

test("AC-032-05 npm run next không còn nhắc khóa test hay chờ người", () => {
  const dir = sandbox();
  const r = run(dir, ["next"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.includes("test đã khóa"), false, r.stdout);
  assert.equal(r.stdout.includes("Cần ANH SON"), false, r.stdout);
});

test("AC-032-06 complete chuyển implemented và không tạo lock", () => {
  const dir = sandbox({ tests: ["spec-002", "fixtures", "lib"] });
  const file = join(dir, "specs/SPEC-002-day-simulation-engine.md");
  writeFileSync(file, readFileSync(file, "utf8").replace(/^status: \w+$/m, "status: approved"));
  const r = run(dir, ["complete", "SPEC-002"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(readFileSync(file, "utf8"), /^status: implemented$/m);
  assert.equal(existsSync(join(dir, "specs/locks")), false, "complete không được tạo specs/locks");
});

test("AC-032-07 tài liệu không còn nhắc cơ chế khóa", () => {
  const banned = ["specs/locks", "lock.json", "khóa test"];
  const hits = ["AGENTS.md", "CLAUDE.md", "README.md", "specs/README.md"].flatMap((f) =>
    banned.filter((b) => read(f).includes(b)).map((b) => `${f} chứa ${b}`),
  );
  assert.deepEqual(hits, []);
});

test("AC-032-08 AGENTS.md trỏ đúng hook và dòng phân vai không lặp", () => {
  const t = read("AGENTS.md");
  assert.ok(t.includes(".codex/hooks.json"), "phải trỏ .codex/hooks.json");
  assert.ok(t.includes(".claude/settings.json"), "phải trỏ .claude/settings.json");
  assert.equal(t.includes(".Codex/"), false, "không được còn .Codex/ (sai hoa thường)");
  const vai = t.split("\n").filter((l) => l.includes(": research, nội dung, engine"));
  assert.equal(vai.length, 1, vai.join("\n"));
  assert.ok(vai[0].startsWith("Agent (Claude Code, Codex): research, nội dung, engine."), vai[0]);
});

test("AC-032-09 specs/README.md mô tả đúng 2 lớp và không nhắc mục chờ người", () => {
  const t = read("specs/README.md");
  const body = t.slice(t.indexOf("## Chống"), t.indexOf("## Roadmap"));
  const items = [...body.matchAll(/^(\d+)\. /gm)].map((m) => m[1]);
  assert.deepEqual(items, ["1", "2"], body.slice(0, 400));
  assert.equal(t.includes("Cần ANH SON"), false);
});

test("AC-032-10 SPEC-014 từ v4 giữ mười AC gốc và không khôi phục khóa", () => {
  const t = read("specs/SPEC-014-story-mode.md");
  const version = Number(t.match(/^version: (\d+)$/m)?.[1]);
  assert.ok(version >= 4);
  const rows = [...t.matchAll(/^\| (AC-014-\d{2}) .*/gm)];
  const original = Array.from({length: 10}, (_, i) => "AC-014-" + String(i + 1).padStart(2, "0"));
  assert.deepEqual(rows.slice(0, 10).map(r => r[1]), original);
  if (version === 4) assert.equal(rows.length, 10);
  for (const [row] of rows) assert.doesNotMatch(row, /verifyLock|lock\.mjs|locks\/|khóa test|hash test|test đã khóa/i);
});

test("AC-032-11 test cũ không còn import hay kiểm tra lock", () => {
  const banned = ["verifyLock", "lock.mjs", "locks/"];
  const hits = ["tests/spec-014/story.test.mjs", "tests/tooling/bug-001.test.mjs"].flatMap((f) =>
    banned.filter((b) => read(f).includes(b)).map((b) => `${f} chứa ${b}`),
  );
  assert.deepEqual(hits, []);
});

test("AC-032-12 ADR-007 ghi đủ bối cảnh, phương án, lựa chọn, hệ quả", () => {
  const p = join(root, "specs/adr/ADR-007-bo-khoa-test.md");
  assert.ok(existsSync(p), "thiếu specs/adr/ADR-007-bo-khoa-test.md");
  const t = readFileSync(p, "utf8");
  for (const h of ["## Bối cảnh", "## Các phương án", "## Lựa chọn", "## Hệ quả"]) assert.ok(t.includes(h), `thiếu ${h}`);
});
