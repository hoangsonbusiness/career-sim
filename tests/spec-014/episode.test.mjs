import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = f => readFileSync(f, "utf8");

test("AC-014-11 chuyển trang thuần, không vượt lựa chọn, ghi nhớ nhánh", async () => {
  const { advancePage } = await import("../../src/game/episode.ts");
  const start = Object.freeze({ page: 0, choice: null });
  const pages = [{text:"Trước"}, {text:"Chọn", choices:["A","B"]}, {text:"Sau"}];
  const pick = advancePage(pages, start, "next");
  assert.deepEqual(pick, {page:1, choice:null});
  assert.equal(advancePage(pages, pick, "next"), pick);
  assert.equal(advancePage(pages, start, 1), start);
  assert.equal(advancePage([], start, "next"), start);
  for (const choice of [0,1]) {
    const state = advancePage(pages, pick, choice);
    assert.deepEqual(state, {page:2,choice});
    assert.equal(advancePage(pages, state, "next"), null);
    assert.equal(advancePage([pages[1]], start, choice), null);
    const taken = {...pick,choice};
    assert.equal(advancePage(pages, taken, choice), taken);
  }
});

test("AC-014-12 GamePlayer giới thiệu tập, giữ nguồn, khóa phím tắt khi chọn và cho bỏ qua", () => {
  const src = read("src/game/GamePlayer.tsx");
  for (const part of ["hư cấu", "minh họa", ".paper", "<s>", "choices.map", "variants", "advancePage", "e.repeat", "summary", "Bỏ qua", "<Citation"]) {
    assert.ok(src.includes(part), part);
  }
});

test("AC-014-13 Câu em gạch đi có hai lộ trình qua đủ bảy cảnh", async () => {
  const sim = JSON.parse(read("content/professions/giao-vien-thpt.json")).day_simulation;
  assert.equal(sim.episode, "Câu em gạch đi");
  const { advancePage } = await import("../../src/game/episode.ts");
  assert.equal(sim.segments.length,7);
  assert.equal(sim.reflection_questions.length,3);
  for (const branch of [0,1]) {
    const events = [];
    let choice = null;
    for (const [i,s] of sim.segments.entries()) {
      assert.ok(s.basis.source_ids.length);
      let state = {page:0,choice};
      for (let j=0;j<s.pages.length;j++) {
        assert.equal(state.page,j);
        const page = s.pages[j];
        if (page.choices) assert.equal(i,4);
        if (page.variants) events.push([i, page.variants[state.choice]]);
        const action = page.choices ? branch : "next";
        state = advancePage(s.pages,state,action);
        if (page.choices) choice = branch;
        if (state) assert.equal(state.choice,choice);
      }
      assert.equal(state,null);
    }
    assert.deepEqual([...new Set(events.map(x=>x[0]))],[5,6]);
    assert.match(events.filter(([i])=>i===5).flat().join(" "), branch ? /viết lại cả bài/ : /nghe hết câu/);
    assert.match(events.filter(([i])=>i===6).flat().join(" "), branch ? /Gặp Linh/ : /Em nghĩ/);
  }
});
