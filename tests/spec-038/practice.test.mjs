import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const read = f => readFileSync(f, "utf8");
const json = f => JSON.parse(read(f));
const sim = f => json("content/professions/" + f).day_simulation;
const ui = () => read("src/game/GamePlayer.tsx");

test("AC-038-01 thao tác chỉ có kết quả khi đủ dữ liệu và không sửa đầu vào", async () => {
  const { resolveWork } = await import("../../src/game/practice/work.ts");
  for (const [kind, marked, text, picks, expected] of json("tests/spec-038/vectors.json")) {
    const draft = Object.freeze({ marked, text, picks: Object.freeze(picks) });
    assert.deepEqual(resolveWork({kind,items:["A","B"]}, draft), expected, kind);
  }
});

test("AC-038-02 bảy cảnh làm việc và hai lời phê của cô Minh", async () => {
  const list = sim("giao-vien-thpt.json").segments.map(s=>s.pages.filter(p=>p.work));
  assert.deepEqual(list.map(arr=>arr.length), Array(7).fill(1));
  assert.deepEqual(list.map(([p])=>p.work.kind), ["revise","file","underline","compose","annotate","call","schedule"]);
  const { resolveWork } = await import("../../src/game/practice/work.ts");
  for(const branch of [0,1]){
    const [page]=list[4];
    assert.deepEqual(resolveWork(page.work,{marked:true,text:"",picks:[branch]}),
      {value:page.choices[branch],choice:branch});
  }
  for(const f of readdirSync("content/professions").filter(f=>f.endsWith(".json")&&f!=="giao-vien-thpt.json"))
    assert.ok(!sim(f)?.segments.some(s=>s.pages?.some(p=>p.work)));
});

test("AC-014-14 trang thao tác không đi tiếp bằng phím tắt, giữ kết quả và nguồn", () => {
  assert.match(ui(),/page\?\.choices \|\| page\?\.work/);
  for(const part of ["<Practice", "setResults", "<WorkSummary", "<Citation"])assert.ok(ui().includes(part), part);
});

test("AC-038-03 giấy, bảng và điện thoại hỗ trợ bàn phím, kéo và xác nhận", () => {
  const source = read("src/game/practice/Practice.tsx");
  for(const part of ["onPointerUp", "onPointerDown", "onClick", "<textarea", "disabled=", "resolveWork","aria-pressed","switch"])assert.ok(source.includes(part),part);
});

test("AC-038-04 thao tác 3D đồng bộ bảng, đạo cụ và ánh sáng qua API dùng chung", () => {
  assert.match(read("src/game/scene.ts"),/setWork\?/);
  assert.match(ui(),/setWork\?\./);
  const src = read("src/game3d/scene3d.ts");
  for(const part of ["setWork(", "lamp.intensity", "updateBoard", "hero.hold"]) assert.ok(src.includes(part), part);
});
