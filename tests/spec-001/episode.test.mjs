import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "episode-"));
function run(edit) {
  const p = JSON.parse(readFileSync("content/professions/lap-trinh-vien.json"));
  const sim = p.day_simulation;
  sim.episode = "Tập thử";
  const pages = sim.segments.map(s => (s.pages = [{ text: "Đọc phiếu" }])[0]);
  pages[1].choices = ["A", "B"];
  pages[3].variants = ["Dòng A", "Dòng B"];
  edit?.(pages, sim);
  const file = join(dir, "case.json");
  writeFileSync(file, JSON.stringify(p));
  return spawnSync(process.execPath, ["scripts/validate.mjs", file], { encoding: "utf8" });
}

test("AC-001-15 schema trang có cặp lựa chọn, hệ quả và lời kể", () => {
  const ok = run();
  assert.equal(ok.status, 0, ok.stderr);
  for (const edit of [
    p => p[1].choices.pop(), p => p[3].variants.fill("trùng"),
    p => p[0].speaker = "  ", p => p[1].effect = {}, p => p[2].text = "",
  ]) {
    const r = run(edit);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /schema/);
  }
});

test("AC-001-16 không nhận tập thiếu nguồn, thiếu trang hay lựa chọn không có hệ quả về sau", () => {
  for (const edit of [
    (_, s) => delete s.episode, (_, s) => delete s.segments[0].pages,
    (_, s) => s.segments[0].basis.source_ids = [],
    p => delete p[1].choices, p => p[2].choices = ["a","b"],
    p => p[0].variants = ["a","b"], p => delete p[3].variants,
    p => p[1].action = "Tiếp", p => p[1].variants = ["a","b"],
  ]) {
    const r = run(edit);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /INVALID_EPISODE/);
  }
});
