// SPEC-006 — cảnh Phaser: vẽ bản đồ, nhân vật, NPC; di chuyển theo ô; tương tác. Chỉ được tải bằng import() động (R-16).
// Mọi luật di chuyển/tương tác lấy từ grid.ts/quest.ts; file này chỉ vẽ và nhận thao tác.
import type { Beat } from "../types/profession";
import { gradeState } from "./practice/performance";
import * as Phaser from "phaser";
import { findPath, routeToTarget, step, type Dir, type Pos } from "./grid";
import { canInteract } from "./quest";
import { MoveInput } from "./input";
import { createKeyTracker, keyAction, type KeyEffect } from "../game3d/layout"; // SPEC-031 R-6b, R-6c (BUG-005)
import type { WorldData, WorldMap } from "./types";

export interface GameCallbacks {
  /** Người chơi đứng đúng chỗ, quay mặt vào target và bấm tương tác (R-9). */
  onInteract: () => void;
}

export interface GameHandle {
  setBeat?: (beat: Beat | null, elapsed: number, writing: string) => void;
  setWork?: (prop: import("./practice/work").Prop | null, question?: string, word?: string) => void;
  /** Chuyển bản đồ (mờ dần 300 ms, R-10) và đặt người chơi ở spawn. */
  showMap: (mapId: string, segmentId?: string, time?: string) => Promise<void>;
  /** Đặt điểm việc hiện tại (mũi tên nhấp nháy); null = ẩn. */
  setTarget: (target: Pos | null) => void;
  /** Bật/tắt nhận lệnh di chuyển (R-8: chỉ khi mode = walk). */
  setWalkEnabled: (on: boolean) => void;
  /** Hiện biểu cảm trên NPC (id) hoặc trên người chơi (null), 1200 ms (R-13). */
  emote: (npcId: string | null, emoji: string) => void;
  /** SPEC-007 R-1: camera tiến lại gần target khi mở việc; null = trở lại bám người chơi. */
  focusOn: (target: Pos | null) => void;
  /** SPEC-037: đi tới chỗ đứng cạnh `target` rồi tự mở việc; null / không có đường thì không đổi gì. */
  walkTo: (target: Pos | null) => void;
  /** SPEC-007 R-2: điểm neo trên màn hình của NPC (id) hoặc người chơi (null). */
  anchorOf: (npcId: string | null) => { x: number; y: number } | null;
  destroy: () => void;
}

const T = 16;
const STEP_MS = 150; // R-8

const center = (p: Pos) => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });

class WorldScene extends Phaser.Scene {
  world!: WorldData;
  cb!: GameCallbacks;
  reduced = false;

  map!: WorldMap;
  layerObjs: Phaser.GameObjects.GameObject[] = [];
  npcObjs = new Map<string, Phaser.GameObjects.Container>();
  player!: Phaser.GameObjects.Container;
  pos: Pos = { x: 0, y: 0 };
  face: Dir = "down";
  moving = false;
  walkEnabled = false;
  target: Pos | null = null;
  arrow!: Phaser.GameObjects.Text;
  edgeArrow!: Phaser.GameObjects.Text;
  route: Pos[] = [];
  autoInteract: { face: Dir } | null = null;
  keys = new MoveInput();
  keyTracker = createKeyTracker(); // SPEC-031 R-6c
  baseZoom = 2;
  focused = false;

  constructor() { super("world"); }

  onReady!: (s: WorldScene) => void;

  init(data: { world: WorldData; cb: GameCallbacks; reduced: boolean; onReady: (s: WorldScene) => void }) {
    this.world = data.world;
    this.cb = data.cb;
    this.reduced = data.reduced;
    this.onReady = data.onReady;
  }

  preload() {
    for (const t of this.world.tilesets) {
      this.load.spritesheet(t.key, `/${t.image}`, { frameWidth: T, frameHeight: T, spacing: t.spacing });
    }
  }

  create() {
    this.cameras.main.setRoundPixels(true);
    this.arrow = this.add.text(0, 0, "▼", { fontSize: "10px", color: "#ffd23f", stroke: "#3a2a00", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(1000).setVisible(false);
    if (!this.reduced) this.tweens.add({ targets: this.arrow, y: "-=3", duration: 400, yoyo: true, repeat: -1 });
    // Mũi tên ở mép khung nhìn, chỉ về điểm việc khi điểm việc nằm ngoài màn hình.
    this.edgeArrow = this.add.text(0, 0, "➤", { fontSize: "12px", color: "#ffd23f", stroke: "#3a2a00", strokeThickness: 3 }).setOrigin(0.5).setDepth(1000).setVisible(false);

    // R-14 + SPEC-031 R-6b, R-6c: phím theo vị trí vật lý; lần bấm bị bộ gõ nuốt keydown được bắt ở keyup.
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      if (e.repeat) { if (this.walkEnabled && this.keyTracker.down(e.code, e.keyCode)) e.preventDefault(); return; } // BUG-004
      const fx = this.keyTracker.down(e.code, e.keyCode);
      // Ngoài mode walk để nguyên phím cho bảng task (radio, nút) dùng.
      if (!this.walkEnabled || !fx) return;
      e.preventDefault();
      this.applyKey(fx);
    });
    this.input.keyboard?.on("keyup", (e: KeyboardEvent) => {
      if (keyAction(e.code) === null) return; // R-6b: chỉ phím game, tra theo vị trí phím
      const fx = this.keyTracker.up(e.code);
      if (!fx) return;
      if (fx.kind === "release") { this.keys.release(fx.dir); return; }
      if (this.walkEnabled) this.applyKey(fx);
    });
    // Mất focus thì coi như nhả mọi phím, tránh nhân vật tự đi mãi.
    this.game.events.on(Phaser.Core.Events.BLUR, () => this.keys.clear());
    const onVisibility = () => { if (document.hidden) this.keys.clear(); }; // SPEC-031 R-6b
    document.addEventListener("visibilitychange", onVisibility);
    this.events.once(Phaser.Scenes.Events.DESTROY, () => document.removeEventListener("visibilitychange", onVisibility));
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.onTap(p));
    this.scale.on("resize", () => this.fitCamera());
    // Chỉ bản dev: cho phép đọc trạng thái cảnh khi chơi thử bằng công cụ trình duyệt.
    if (process.env.NODE_ENV !== "production") (window as unknown as { __worldScene?: WorldScene }).__worldScene = this;
    this.onReady(this);
  }

  update() {
    if (!this.edgeArrow) return;
    const view = this.cameras.main.worldView;
    if (!this.target || !this.walkEnabled || view.width === 0) { this.edgeArrow.setVisible(false); return; }
    const t = center(this.target);
    const m = 10;
    if (view.contains(t.x, t.y)) { this.edgeArrow.setVisible(false); return; }
    const x = Phaser.Math.Clamp(t.x, view.x + m, view.right - m);
    const y = Phaser.Math.Clamp(t.y, view.y + m, view.bottom - m);
    this.edgeArrow.setPosition(x, y).setRotation(Math.atan2(t.y - this.player.y, t.x - this.player.x)).setVisible(true);
  }

  /** SPEC-031 R-6c */
  applyKey(fx: NonNullable<KeyEffect>) {
    if (fx.kind === "interact") { this.tryInteract(); return; }
    if (fx.kind === "release") { this.keys.release(fx.dir); return; }
    this.route = [];
    this.autoInteract = null;
    this.keys.press(fx.dir);
    if (fx.kind === "tap") this.keys.release(fx.dir);
    if (!this.moving) this.continueWalking();
  }

  /** Ghép nhiều lớp ô thành một nhân vật. */
  sprite(layers: string[], at: Pos, depth: number) {
    const c = this.add.container(center(at).x, center(at).y);
    for (const ref of layers) {
      const [key, idx] = ref.split(":");
      c.add(this.add.image(0, 0, key, Number(idx)));
    }
    return c.setDepth(depth);
  }

  build(mapId: string) {
    this.layerObjs.forEach((o) => o.destroy());
    this.layerObjs = [];
    this.npcObjs.forEach((o) => o.destroy());
    this.npcObjs.clear();
    this.player?.destroy();

    const m = this.world.maps.find((x) => x.id === mapId)!;
    this.map = m;
    m.layers.forEach((layer, li) => {
      layer.data.forEach((ref, i) => {
        if (!ref) return;
        const [key, idx] = ref.split(":");
        const x = (i % m.width) * T + T / 2, y = Math.floor(i / m.width) * T + T / 2;
        this.layerObjs.push(this.add.image(x, y, key, Number(idx)).setDepth(li));
      });
    });
    for (const n of this.world.npcs.filter((n) => n.map === mapId)) {
      this.npcObjs.set(n.id, this.sprite(n.sprite, n, 10 + n.y));
    }
    this.pos = { ...m.spawn };
    this.face = "up";
    this.player = this.sprite(this.world.player_sprite, this.pos, 10 + this.pos.y);
    this.cameras.main.startFollow(this.player, true, 1, 1); // bám sát, không trễ (BUG-004)
    this.fitCamera();
  }

  fitCamera() {
    if (!this.map) return;
    const { width, height } = this.scale.gameSize;
    // Phóng to theo số nguyên để pixel art sắc nét; bản đồ nhỏ thì vừa khung, lớn thì cuộn theo người chơi.
    const mw = this.map.width * T, mh = this.map.height * T;
    const fit = Math.min(width / mw, height / mh);
    const zoom = Math.max(2, Math.min(4, Math.floor(fit * 2) / 2 || 2));
    this.baseZoom = zoom;
    const cam = this.cameras.main.setZoom(this.focused ? Math.min(5, zoom + 1) : zoom);
    // Bản đồ nhỏ hơn khung nhìn thì nới biên camera đều hai phía để bản đồ nằm giữa.
    const vw = width / zoom, vh = height / zoom;
    cam.setBounds(Math.min(0, (mw - vw) / 2), Math.min(0, (mh - vh) / 2), Math.max(mw, vw), Math.max(mh, vh));
  }

  /** SPEC-007 R-1: camera dịch tới giữa người chơi và target, phóng to thêm 1 mức; null = trở lại bám người chơi. */
  focusOn(target: Pos | null) {
    const cam = this.cameras.main;
    const ms = this.reduced ? 0 : 300;
    this.focused = target !== null;
    if (target) {
      const t = center(target);
      cam.stopFollow();
      cam.pan((t.x + this.player.x) / 2, (t.y + this.player.y) / 2, ms, "Sine.easeInOut", true);
      cam.zoomTo(Math.min(5, this.baseZoom + 1), ms, "Sine.easeInOut", true);
    } else {
      cam.zoomTo(this.baseZoom, ms, "Sine.easeInOut", true);
      cam.startFollow(this.player, true, ms ? 0.15 : 1, ms ? 0.15 : 1);
      if (ms) this.time.delayedCall(ms + 200, () => cam.setLerp(1, 1)); // trở lại bám sát (BUG-004)
    }
  }

  /** SPEC-007 R-2: điểm neo (đỉnh đầu) của NPC hoặc người chơi, toạ độ màn hình của khung game. */
  anchorOf(npcId: string | null): { x: number; y: number } | null {
    const host = npcId ? this.npcObjs.get(npcId) : this.player;
    if (!host) return null;
    const cam = this.cameras.main;
    return { x: (host.x - cam.worldView.x) * cam.zoom, y: (host.y - T / 2 - cam.worldView.y) * cam.zoom };
  }

  private active: Phaser.GameObjects.Container | undefined;
  private pen?: Phaser.GameObjects.Graphics;

  setBeat(beat: Beat | null, elapsed: number) {
    if (this.active) {
      this.tweens.killTweensOf(this.active);
      this.active.setScale(1);
    }
    this.pen?.clear();
    this.active = undefined;
    if (!beat) return;
    const actor = beat.npc ? this.npcObjs.get(beat.npc) : this.player;
    if (!actor) return;
    this.active = actor;
    const grade = beat.kind === "grade";
    const scaleY = grade || beat.kind === "desk" ? .78 : beat.kind === "answer" ? 1.35 : 1;
    if (grade || this.reduced) actor.setScale(1,scaleY);
    else this.tweens.add({targets:actor, scaleY, duration:350, ease:"Sine.easeInOut"});
    if (grade) {
      const pen = this.pen ??= this.add.graphics().setDepth(101);
      const t = gradeState(elapsed).fraction;
      const x = actor.x+4, y = actor.y+1;
      pen.fillStyle(0xfff7e5).fillRect(x,y,12,9);
      pen.fillStyle(0xb12330).fillRect(x+1,y+4,10*t,1);
      const tip = this.reduced ? x+5 : x+1+10*t;
      pen.lineStyle(1.6,0xbd242e).lineBetween(tip,y+4,tip+4,y-3);
    }
  }

  blocked(): Pos[] {
    return this.world.npcs.filter((n) => n.map === this.map.id).map((n) => ({ x: n.x, y: n.y }));
  }

  /** Một bước theo ô (R-8). Bị chặn thì chỉ quay mặt, không đi. */
  walk(dir: Dir) {
    if (!this.walkEnabled || this.moving) return;
    this.face = dir;
    const next = step(this.map, this.pos, dir, this.blocked());
    if (next.x === this.pos.x && next.y === this.pos.y) return;
    this.pos = next;
    this.moving = true;
    this.player.setDepth(10 + next.y);
    const to = center(next);
    // Tween tuyến tính: các ô nối nhau đều tốc độ, không có nhún (BUG-004).
    this.tweens.add({ targets: this.player, x: to.x, y: to.y, duration: STEP_MS, ease: "Linear", onComplete: () => { this.moving = false; this.afterStep(); } });
  }

  /** Cuối mỗi bước: đi tiếp theo route (chạm/nhấp chuột), hoặc theo phím đang giữ (BUG-004). */
  afterStep() {
    const next = this.route.shift();
    if (next) {
      const dir: Dir = next.x > this.pos.x ? "right" : next.x < this.pos.x ? "left" : next.y > this.pos.y ? "down" : "up";
      this.walk(dir);
      return;
    }
    if (this.autoInteract) {
      this.face = this.autoInteract.face;
      this.autoInteract = null;
      this.tryInteract();
      return;
    }
    this.continueWalking();
  }

  continueWalking() {
    const d = this.keys.next();
    if (d) this.walk(d);
  }

  tryInteract() {
    if (!this.walkEnabled || this.moving || !this.target) return;
    if (canInteract(this.pos, this.face, this.target)) this.cb.onInteract();
  }

  onTap(p: Phaser.Input.Pointer) {
    if (!this.walkEnabled || !this.map) return;
    const tile = { x: Math.floor(p.worldX / T), y: Math.floor(p.worldY / T) };
    if (this.target && tile.x === this.target.x && tile.y === this.target.y) {
      this.walkTo(this.target); // R-14 + SPEC-037 R-5
      return;
    }
    const path = findPath(this.map, this.pos, tile, this.blocked());
    if (path) { this.route = path; this.autoInteract = null; if (!this.moving) this.afterStep(); }
  }

  /** SPEC-037 R-3/R-4: đi tới chỗ đứng cạnh target rồi tự mở việc. */
  walkTo(target: Pos | null) {
    if (!this.walkEnabled || !this.map || !target) return;
    const hit = routeToTarget(this.map, this.pos, target, this.blocked());
    if (!hit) return;
    this.route = hit.route;
    this.autoInteract = { face: hit.face };
    if (!this.moving) this.afterStep();
  }

  setTarget(t: Pos | null) {
    this.target = t;
    if (!t) { this.arrow.setVisible(false); return; }
    const c = center(t);
    this.arrow.setPosition(c.x, c.y - T / 2).setVisible(true);
  }

  emote(npcId: string | null, emoji: string) {
    const host = npcId ? this.npcObjs.get(npcId) : this.player;
    if (!host) return;
    const e = this.add.text(host.x, host.y - T, emoji, { fontSize: "12px" }).setOrigin(0.5, 1).setDepth(1001);
    if (!this.reduced) this.tweens.add({ targets: e, y: e.y - 6, duration: 300, ease: "Back.Out" });
    this.time.delayedCall(1200, () => e.destroy());
  }
}

export function mountGame(parent: HTMLElement, world: WorldData, cb: GameCallbacks): GameHandle {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; // R-15
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    pixelArt: true,
    backgroundColor: "#2b2b35",
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    scene: [],
  });
  // Scene chưa có `events` cho tới khi game khởi động xong, nên scene tự báo sẵn sàng ở cuối create().
  let scene: WorldScene | null = null;
  const ready = new Promise<WorldScene>((resolve) => {
    game.scene.add("world", new WorldScene(), true, { world, cb, reduced, onReady: (s: WorldScene) => { scene = s; resolve(s); } });
  });

  return {
    async showMap(mapId) {
      const s = await ready;
      if (s.map?.id === mapId) return;
      if (!s.map || reduced) { s.build(mapId); return; }
      await new Promise<void>((r) => { s.cameras.main.fadeOut(300); s.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => r()); });
      s.build(mapId);
      s.cameras.main.fadeIn(300);
    },
    setBeat: (beat, elapsed) => scene?.setBeat(beat, elapsed),
    setTarget: (t) => { void ready.then((s) => s.setTarget(t)); },
    setWalkEnabled: (on) => { void ready.then((s) => { s.walkEnabled = on; if (!on) { s.route = []; s.autoInteract = null; s.keys.clear(); } }); },
    emote: (id, e) => { void ready.then((s) => s.emote(id, e)); },
    focusOn: (t) => { void ready.then((s) => s.focusOn(t)); },
    walkTo: (t) => { void ready.then((s) => s.walkTo(t)); },
    anchorOf: (id) => scene?.anchorOf(id) ?? null,
    destroy: () => game.destroy(true),
  };
}
