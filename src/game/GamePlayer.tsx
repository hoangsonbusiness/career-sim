"use client";
// SPEC-006 + SPEC-014 — game 2D "xem và nghe kể": màn tiêu đề HTML, cảnh Phaser tải lười, lớp HTML phủ
// (HUD, nhiệm vụ, bong bóng lời kể, thẻ "Ngoài đời thật"). Vòng chơi do story.ts; không chấm điểm (R-2).
import { useCallback, useEffect, useRef, useState } from "react";
import type { CitationView } from "../profile/view";
import { Citation } from "../profile/components";
import type { GameHandle } from "./scene";
import { createStory, reduce, type StoryAction, type StoryState } from "./story";
import type { WorldData } from "./types";
import type { World3D } from "../game3d/types";
import { chooseRenderer } from "../game3d/layout";
import type { DaySimulation, Item, Segment } from "../types/profession";
import { advancePage, type PageAction, type PageState } from "./episode";

import { gradeState, spokenLine } from "./practice/performance";
import styles from "./practice/performance.module.css";
import { Practice, WorkSummary, LightSwitch } from "./practice/Practice";
import type { Prop, Results, Result } from "./practice/work";

type Confidence = NonNullable<Item["confidence"]>;

/** Phần của file nghề mà game cần (R-6: không đọc `task`). */
export type StorySimulation = Pick<DaySimulation, "persona" | "episode" | "reflection_questions"> & {
  segments: (Pick<Segment, "id" | "time" | "title" | "narrative" | "pages"> & {
    basis: Pick<Item, "text" | "confidence">;
  })[];
};

interface Props {
  professionId: string;
  name: string;
  sim: StorySimulation;
  world: WorldData;
  /** SPEC-031: dữ liệu 3D nếu nghề đã có; null = chạy Phaser 2D. */
  world3d?: World3D | null;
  /** SPEC-031 R-19: ghi công các bộ asset 3D. */
  credits3d?: string[];
  citations: Record<string, CitationView[]>;
}

// SPEC-031 R-20, R-21: khung HUD dùng biến --hud-* trong globals.css.
const frame = "hud";
const primary = "hud-btn";

/** SPEC-031 R-16: WebGL2 có sẵn không; lỗi thì coi là không. */
function hasWebGL2(): boolean {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}

/** R-5: nhãn mức tin cậy. */
const CONFIDENCE: Record<Confidence, { label: string; cls: string }> = {
  verified: { label: "Đã kiểm chứng", cls: "bg-emerald-100 text-emerald-900" },
  single_source: { label: "Một nguồn", cls: "bg-sky-100 text-sky-900" },
  needs_verification: { label: "⚠ Cần kiểm chứng thêm", cls: "bg-amber-100 text-amber-900" },
};

type Anchor = { x: number; y: number } | null;

/** Theo dõi điểm neo của nhân vật mỗi khung hình (camera có thể đang dịch). */
function useAnchor(game: GameHandle | null, id: string | null, active: boolean): Anchor {
  const [a, setA] = useState<Anchor>(null);
  useEffect(() => {
    if (!active || !game) return;
    let raf = 0;
    const tick = () => {
      const n = game.anchorOf(id);
      setA((old) => (n && old && Math.abs(n.x - old.x) < 0.5 && Math.abs(n.y - old.y) < 0.5 ? old : n));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [game, id, active]);
  return a;
}

export function GamePlayer({ professionId, name, sim, world, world3d = null, credits3d = [], citations }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<GameHandle | null>(null);
  const storyRef = useRef<StoryState>(createStory(sim.segments.length, (sim.reflection_questions ?? []).length));

  const [story, setStory] = useState<StoryState>(storyRef.current);
  const [cursor, setCursor] = useState<PageState>({ page: 0, choice: null });
  const [results, setResults] = useState<Results>({});
  const [loading, setLoading] = useState(false);
  const [changing, setChanging] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [renderer, setRenderer] = useState<"three" | "phaser" | null>(null);
  const [coarse, setCoarse] = useState(false);
  // SPEC-031 R-6d: phát hiện bộ gõ tiếng Việt (keydown giả code rỗng, keyCode 229/231); giữ tới hết phiên.
  const [imeOn, setImeOn] = useState(false);
  useEffect(() => { try { setCoarse(window.matchMedia("(pointer: coarse)").matches); } catch { /* giữ mặc định */ } }, []);

  const dispatch = useCallback((a: StoryAction) => {
    const next = reduce(storyRef.current, a);
    storyRef.current = next;
    setStory(next);
    return next;
  }, []);

  const mode = story.mode;
  const seg = mode === "walk" || mode === "scene" ? sim.segments[story.index] : null;
  const ws = seg ? world.segments[seg.id] : null;
  const pages = seg?.pages;
  const page = pages?.[cursor.page];

  const beat = mode === "scene" ? page?.beat : undefined;
  const speaking = !page?.work && !!beat && ["speak","ask","answer","phone"].includes(beat.kind);
  const [elapsed, setElapsed] = useState(0);
  const grade = gradeState(elapsed);
  const grading = beat?.kind === "grade" && !grade.done;

  const lightSwitch = !!results.schedule && !!pages && cursor.page === pages.length - 1 &&
    story.index === story.total - 1;
  const preview = useCallback((prop: Prop | null, word?: string) => {
    game.current?.setWork?.(prop, results.revise, word ?? results.underline);
  }, [results]);

  useEffect(() => {
    if (page?.work || beat?.kind === "grade") return;
    if (mode === "scene" && results.call && !results.schedule && pages?.some(p=>p.work?.kind === "call")) {
      preview("phone");
    } else if (mode === "scene" || mode === "walk") {
      preview(null);
    }
  }, [mode, page, pages, results, preview, beat]);

  useEffect(() => {
    const handle = game.current;
    if (!beat || !handle?.setBeat) return;
    const draw = (ms: number) => handle.setBeat?.(beat, ms, results.annotate ?? "");
    draw(0);
    if (beat.kind !== "grade") return () => handle.setBeat?.(null,0,"");

    // Dùng cùng đồng hồ cho nét bút và nút tiếp. Tab ẩn không tiêu mất lượt chấm.
    let start = performance.now(), accumulated = 0, raf = 0;
    const tick = () => {
      const value = accumulated + performance.now() - start;
      draw(value);
      setElapsed(value);
      if (!gradeState(value).done) raf = requestAnimationFrame(tick);
    };
    const visibility = () => {
      if (document.hidden) {
        accumulated += performance.now() - start;
        cancelAnimationFrame(raf);
      } else {
        start = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    if (!document.hidden) raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", visibility);
      handle.setBeat?.(null,0,"");
      handle.setWork?.(null);
      setElapsed(0);
    };
  }, [beat, results.annotate]);

  const enterSegment = useCallback(async (s: StoryState) => {
    const segment = sim.segments[s.index];
    const w = world.segments[segment.id];
    setChanging(true);
    try {
      await game.current!.showMap(w.map, segment.id, segment.time);
      game.current?.setTarget(w.target);
      game.current?.setWalkEnabled(true);
    } finally {
      setChanging(false);
    }
  }, [sim, world]);

  const openScene = useCallback(() => {
    if (storyRef.current.mode !== "walk") return;
    const s = dispatch("interact");
    game.current?.setWalkEnabled(false);
    game.current?.setTarget(null);
    game.current?.focusOn(world.segments[sim.segments[s.index].id].target);
  }, [dispatch, sim, world]);

  const start = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const cb = { onInteract: () => openScene() };
      let used: "three" | "phaser" = chooseRenderer(world3d !== null, { webgl2: hasWebGL2() });
      if (used === "three") {
        try {
          // SPEC-031 R-17: Three.js chỉ tải lúc này, và chỉ trên đường "three".
          const { mountGame3D } = await import("../game3d/scene3d");
          if (!host.current) return;
          const handle = await mountGame3D(host.current, world, world3d!, cb);
          if (!host.current) { handle.destroy(); return; }
          game.current = handle;
        } catch (e) {
          console.warn("Không mở được cảnh 3D, chuyển sang bản 2D", e);
          used = "phaser";
        }
      }
      if (used === "phaser") {
        const { mountGame } = await import("./scene"); // SPEC-006 R-16: Phaser chỉ tải lúc này
        if (!host.current) return;
        game.current = mountGame(host.current, world, cb);
      }
      setRenderer(used);
      await enterSegment(dispatch("start"));
    } catch (e) {
      console.error("Không tải được game", e);
      game.current?.destroy();
      game.current = null;
      setLoadError(true); // SPEC-006 3.5: giữ intro
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => () => game.current?.destroy(), []);

  /** R-7, R-10 */
  const next = useCallback(async (action: PageAction = "next") => {
    if (grading) return;
    if (storyRef.current.mode === "scene" && pages) {
      const move = advancePage(pages, cursor, action);
      if (move) {
        setCursor(move);
        return;
      }
      setCursor({ page: 0, choice: action === "next" ? cursor.choice : action });
    }
    const s = dispatch("continue");
    game.current?.focusOn(null);
    if (s.mode === "walk") await enterSegment(s);
  }, [cursor, dispatch, enterSegment, pages, grading]);

  useEffect(() => {
    if (mode !== "walk" || imeOn) return;
    const onKey = (e: KeyboardEvent) => { if (e.code === "" && (e.keyCode === 229 || e.keyCode === 231)) setImeOn(true); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [mode, imeOn]);

  const finishWork = (result: Result) => {
    if (!page?.work || storyRef.current.mode !== "scene") return;
    setResults({ ...results, [page.work.kind]: result.value });
    game.current?.setWork?.(null, results.revise, results.underline);
    void next(result.choice ?? "next");
  };

  // R-7: phím Space/Enter/E cũng là "Tiếp tục" khi đang xem cảnh.
  useEffect(() => {
    if (mode !== "scene" || grading || page?.choices || page?.work || lightSwitch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || e.target instanceof Element && e.target.closest("a,summary,button")) return;
      if (e.key === " " || e.key === "Enter" || e.key.toLowerCase() === "e") { e.preventDefault(); void next(); }
    };
    // Bỏ qua phím vừa dùng để tương tác mở cảnh.
    const t = setTimeout(() => window.addEventListener("keydown", onKey), 200);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
  }, [mode, next, page, lightSwitch, grading]);

  const question = results.revise;
  const revisedSheet = pages?.some(p => p.work?.kind === "revise");
  const lesson = pages?.some(p => p.work?.kind === "underline");
  const questions = sim.reflection_questions ?? [];
  const wide = renderer === "three";
  const place = wide && world3d && ws && seg ? world3d.maps[ws.map] : null;
  const anchor = useAnchor(game.current, speaking ? beat?.npc ?? null : ws?.npc ?? null,
    speaking || (mode === "scene" && !page && !wide));
  const conf = seg?.basis.confidence ? CONFIDENCE[seg.basis.confidence] : null;

  const links = seg && <>
    {conf && <span className={`rounded px-1.5 text-xs ${conf.cls}`}>{conf.label}</span>}
    {(citations[seg.id] ?? []).map((c) => <span key={c.id} className="min-w-0 text-slate-900"><Citation c={c} /></span>)}
  </>;
  const source = seg && beat && <>
    <p className="text-sm">{seg.basis.text}</p>
    <div className="flex flex-wrap items-center gap-2">{links}</div>
  </>;

  return (
    <div data-renderer={renderer ?? "intro"} data-mode={mode}
      className={`${wide ? "fixed inset-0 z-40 h-[100dvh]" : "relative h-[75vh] min-h-[420px] rounded-lg"} w-full overflow-hidden bg-[#2a1f18] select-none`}
      style={{ fontFamily: "var(--hud-font)" }}>
      <div ref={host} className="absolute inset-0" />

      {mode === "intro" && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className={`${frame} max-h-full max-w-md space-y-3 overflow-auto p-5 text-center`}>
            {sim.episode ? <>
              <h2 className="text-2xl font-bold text-[var(--hud-accent)]">{sim.episode}</h2>
              <p>{sim.persona}</p>
              <p className="text-sm hud-muted">Câu chuyện hư cấu · Giờ giấc chỉ để minh họa</p>
            </> : <p>{sim.persona.split(/[—.]/)[0].trim()}</p>}
            <button className={primary} onClick={start} disabled={loading}>Bắt đầu ngày làm việc</button>
            {loading && <p className="text-sm hud-muted">Đang mở bản đồ…</p>}
            {loadError && <p className="text-sm text-red-300">Không tải được game. Thử lại</p>}
            <p className="text-xs hud-muted">Phím mũi tên / WASD để đi · Space để xem việc · hoặc chạm vào nơi muốn tới</p>
          </div>
        </div>
      )}

      {/* HUD (R-8): chỉ giờ minh họa và số phần, không chỉ số */}
      {seg && (
        <div className="game-clock pointer-events-none absolute left-2 top-2">
          <div className={`${frame} px-2 py-1 text-xs font-bold`}>~{seg.time} · Phần {story.index + 1}/{story.total}</div>
        </div>
      )}

      {mode === "walk" && ws && (
        <div className="game-objective absolute left-1/2 top-12 -translate-x-1/2">
          <button
            type="button"
            disabled={changing}
            onClick={() => game.current?.walkTo(ws.target)}
            className={`${frame} pointer-events-auto px-3 py-1.5 text-sm font-bold`}
          >▶ {ws.quest}</button>
        </div>
      )}

      {wide && <a href={`/nghe/${professionId}/`} className="game-exit" aria-label="Rời game, về hồ sơ nghề">Thoát</a>}
      {place && seg && mode === "walk" && <div className="game-place">
        <strong>{place.targets[seg.id].name}</strong>
        <span>{place.title}</span>
      </div>}

      {/* SPEC-031 R-22: thanh gợi ý phím */}
      {mode === "walk" && renderer && (
        <div className="game-controls pointer-events-none absolute bottom-2 left-2">
          <div className={`${frame} flex max-w-[min(36rem,90vw)] flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 text-xs`}>
            {coarse ? (
              <>
                <span><span className="hud-key">Chạm</span>Đi tới</span>
                {renderer === "three" && <span><span className="hud-key">Kéo</span>Xoay camera</span>}
              </>
            ) : (
              <>
                <span><span className="hud-key">W A S D / ←↑↓→</span>Di chuyển</span>
                <span><span className="hud-key">E</span>Tương tác</span>
                {renderer === "three" && <span><span className="hud-key">Kéo chuột</span>Xoay camera</span>}
                {wide && <span><span className="hud-key">V</span>Góc máy</span>}
              </>
            )}
            {imeOn && <span className="w-full text-[var(--hud-accent)]">⚠ Bộ gõ tiếng Việt đang bật: tắt bộ gõ (thường là Ctrl + Shift) hoặc dùng phím mũi tên để giữ phím đi liên tục.</span>}
          </div>
        </div>
      )}

      {/* Cảnh (R-4, R-5, R-6) */}
      {mode === "scene" && seg && (
        <>
          {speaking && page && <div className={styles.bubble} key={cursor.page}
            style={{"--x":anchor ? anchor.x+"px" : "50%", "--y":anchor ? anchor.y+"px" : "38%"} as React.CSSProperties}
            aria-live="polite" data-speaker={beat?.npc ?? "player"}>
            <strong>{page.speaker}</strong>
            <p>{spokenLine(page,question,cursor.choice)}</p>
          </div>}
          {!page && !wide && <div
            className="pointer-events-none absolute z-10 w-[min(22rem,80%)] -translate-x-1/2 -translate-y-full"
            style={anchor ? { left: anchor.x, top: anchor.y - 8 } : { left: "50%", top: "40%" }}
          >
            <div className={`${frame} px-3 py-2 text-sm`}>{seg.narrative}</div>
          </div>}
          <div data-beat={beat?.kind} className="game-panel absolute inset-x-2 bottom-2 z-20 flex max-h-[calc(100%-3rem)] justify-center">
            <div key={cursor.page} className={`${frame} w-full max-w-xl space-y-2 overflow-y-auto p-3`}>
              {wide && !page && <section className="space-y-2 border-b border-[var(--hud-border)] pb-3">
                <p className="text-sm font-bold text-[var(--hud-accent)]">{seg.title}</p>
                <p>{seg.narrative}</p>
              </section>}
              {page?.work && <Practice page={page} work={page.work} results={results} preview={preview} onDone={finishWork} />}
              {beat?.kind === "grade" && <div className={styles.grading}>
                <div><strong>{grading ? "Đang chấm bài của Linh" : "Đã ghi lời phê"}</strong>
                  <span>{grade.remaining} giây</span></div>
                <progress value={grade.fraction} max={1} aria-label="Tiến độ chấm bài" />
                <blockquote>{results.annotate}</blockquote>
              </div>}
              {page && !page.work && !speaking && beat?.kind !== "grade" && <section aria-live="polite" className="space-y-2 border-b border-[var(--hud-border)] pb-3">
                <p className="text-sm font-bold text-[var(--hud-accent)]">{page.speaker ?? seg.title}</p>
                {(page.paper || page.crossed) && (
                  <blockquote className="rounded-sm border-l-4 border-amber-600 bg-amber-50 px-4 py-2 text-base whitespace-pre-line text-slate-900">
                    {question && (revisedSheet || lightSwitch) ? question : page.paper}
                    {lesson && question && <span className="block italic">{question}</span>}
                    {page.crossed && <span className="block"><s>{page.crossed}</s></span>}
                  </blockquote>
                )}
                {results.annotate && pages?.some(p=>p.work?.kind === "annotate") &&
                  <blockquote className="rounded bg-amber-50 p-3 text-red-900 italic">{results.annotate}</blockquote>}
                {results.call && cursor.page === 1 && pages?.[0].work?.kind === "call" &&
                  <p className="text-sm italic hud-muted">Bạn · {results.call}</p>}
                <p>{page.text}{page.variants && cursor.choice !== null && <> {page.variants[cursor.choice]}</>}</p>
                {page.choices && page.choices.map((line, i) => (
                  <button type="button" key={line} onClick={() => void next(i === 0 ? 0 : 1)}
                    className="block w-full cursor-pointer rounded-md border border-[var(--hud-border)] bg-amber-50 p-3 text-left text-sm text-red-950 italic hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2">
                    {line}
                  </button>
                ))}
              </section>}
              <div className={beat ? styles.actions : "contents"}>
                {beat ? (
                  <details className={styles.source}>
                    <summary className="text-xs font-bold uppercase tracking-wide hud-muted">Ngoài đời thật · {seg.title}</summary>
                    {source}
                  </details>
                ) : <>
                  <p className="text-xs font-bold uppercase tracking-wide hud-muted">Ngoài đời thật · {seg.title}</p>
                  <p className="text-sm">{seg.basis.text}</p>
                </>}
                <div className={beat ? "contents" : "flex flex-wrap items-center gap-2"}>
                  {!beat && links}
                  {lightSwitch && <LightSwitch onOff={() => { preview("off"); void next(); }} />}
                  {!lightSwitch && !page?.work && !page?.choices &&
                    <button disabled={grading} className={`${primary} ml-auto`} onClick={() => void next()}>
                      {page?.action ?? "Tiếp tục"}
                    </button>}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Nhìn lại một ngày (R-10) */}
      {mode === "reflection" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-4">
          <div className={`${frame} max-w-md space-y-3 p-5`}>
            <p className="text-sm font-bold">Nhìn lại một ngày</p>
            <p className="text-lg">💭 {questions[story.question]}</p>
            <div className="flex justify-end gap-4">
              {sim.episode && <button className="underline" onClick={() => {
                for (let i = story.question; i < questions.length; i++) dispatch("continue");
              }}>Bỏ qua</button>}
              <button className={primary} onClick={() => void next()}>Tiếp</button>
            </div>
          </div>
        </div>
      )}

      {/* Kết thúc (R-9) */}
      {mode === "done" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4">
          <div className={`${frame} max-h-full w-full max-w-md space-y-3 overflow-auto p-5`}>
            <p className="text-xl font-bold">Hết một ngày làm {name}</p>
            {results.revise && <WorkSummary results={results} />}
            <p className="text-sm">{results.revise ? "Những việc bạn đã làm" : "Hôm nay bạn đã xem:"}</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {story.seen.map((i) => <li key={i}>{sim.segments[i].title}</li>)}
            </ol>
            <a href={`/nghe/${professionId}/`} className={`${primary} inline-block`}>Về hồ sơ nghề</a>
            {!wide && <p className="text-xs hud-muted">Hình ảnh: Kenney.nl (CC0)</p>}
            {renderer === "three" && credits3d.length > 0 && <p className="text-xs hud-muted">Mô hình 3D: {credits3d.join(", ")}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
