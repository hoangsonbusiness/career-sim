// SPEC-031 — cảnh Three.js cài đặt đúng GameHandle của src/game/scene.ts. Chỉ được tải bằng import() động (R-17).
// Luật đi lại/tương tác lấy từ grid.ts/quest.ts; toạ độ, camera, chất lượng lấy từ layout.ts. File này chỉ vẽ và nhận thao tác.
import * as THREE from "three/webgpu";
import { pass } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { findPath, routeToTarget, step, type Dir, type Pos } from "../game/grid";
import { canInteract } from "../game/quest";
import { MoveInput } from "../game/input";
import type { GameCallbacks, GameHandle } from "../game/scene";
import type { WorldData, WorldMap } from "../game/types";
import {
  chooseQuality, createKeyTracker, isTap, keyAction, pickTile, rotateDir, snapQuarter,
  stepPose, tileToWorld, dialogueOffset, followAlpha, turnAngle, stridePhase, modelKeys, lightingFor, obstructs,
  type KeyEffect, type Quarter, type Vec3,
} from "./layout";
import { collectPlacements, groupByModel, placementMatrix, shouldInstance } from "./instancing";
import { architecture, contactMaterial, contactPlane } from "./architecture";
import type { Lighting, Map3D, World3D } from "./types";

const STEP_MS = 150; // R-5 (= SPEC-006 R-8)
const FADE_MS = 300; // R-11
const CAM = { fov: 45, dist: 9, focusDist: 5, pitchDeg: 35, degPerPx: 0.4, snapMs: 250, focusMs: 400 }; // R-7, R-10
const ANIM_FADE_S = 0.15; // R-5

// R-12: preset ánh sáng
const LIGHTING: Record<Lighting, {
  sun: [string, number, [number, number, number]];
  hemi: [string, string, number];
  fog: [string, number, number] | null;
  bg: [string, string] | string;
}> = {
  day: { sun: ["#fff1d6", 2.25, [-0.5, 1, 0.6]], hemi: ["#cfe6ff", "#9e846b", 1.35], fog: ["#dfe9f0", 18, 45], bg: ["#9ec9ef", "#e8f1f7"] },
  evening: { sun: ["#ffb27a", 1.8, [-0.9, 0.4, 0.3]], hemi: ["#f4c7a1", "#4a3b52", 0.6], fog: ["#e9b99a", 15, 40], bg: ["#f0a27a", "#fbe3c8"] },
  indoor: { sun: ["#fff4e2", 2.1, [-0.8, 1, -0.55]], hemi: ["#fff8ee", "#8a7560", 1.45], fog: null, bg: "#2a1f18" },
};
const MARKER_COLOR = "#f2c14e";
const YAW: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 }; // R-5
/** Nhân vật GLB mặc định nhìn về +z (hướng "down" của lưới); đổi yaw của R-5 sang góc quay quanh trục y. */
const faceRot = (yawDeg: number) => Math.PI - THREE.MathUtils.degToRad(yawDeg);

type Quality = "high" | "low";

function err(message: string, cause?: unknown): Error {
  return Object.assign(new Error(message, { cause }), { code: "RENDER_3D_FAILED" });
}

/** Nền gradient dọc (trên → dưới). */
function gradientTexture(top: string, bottom: string): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 2; c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top); grd.addColorStop(1, bottom);
  g.fillStyle = grd; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function emojiSprite(emoji: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.font = "96px serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(emoji, 64, 72);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(0.6, 0.6, 0.6);
  s.renderOrder = 10;
  return s;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

interface Actor {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  clips: THREE.AnimationClip[];
  actions: Map<string, THREE.AnimationAction>;
  current: string | null;
  height: number;
}

interface Backdrop {
  group: THREE.Group;
  walls: ReturnType<typeof architecture>;
  obstacles: Obstacle[];
  npcs: Map<string, Actor>;
  player: Actor;
}

interface Obstacle {
  mesh: THREE.InstancedMesh;
  index: number;
  x: number;
  z: number;
  height: number;
  radius: number;
  original: THREE.Matrix4;
  scale: number;
}

class World3DScene {
  renderer: THREE.WebGPURenderer;
  scene = new THREE.Scene();
  fog = new THREE.Fog(0xffffff);
  backgrounds = new Map<Lighting, THREE.Color | THREE.Texture>();
  camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 200);
  pipeline: THREE.RenderPipeline;
  colorTarget: THREE.RenderTarget;
  sun = new THREE.DirectionalLight();
  hemi = new THREE.HemisphereLight();
  clock = new THREE.Clock();
  mapGroup = new THREE.Group();
  walls!: Backdrop["walls"];
  obstacles: Obstacle[] = [];
  backdrops = new Map<string, Backdrop>();
  visited = new Set<string>();
  lamp = new THREE.PointLight("#ffb451", 0, 4);
  turn = { from: 0, start: 0 };
  meters = 0;
  marker: THREE.Mesh;
  fade: HTMLDivElement;

  gltfs = new Map<string, GLTF>();
  /** SPEC-034 R-4: offset hộp bao theo cặp (model, rot), cache để không clone model mỗi lượt vẽ. */
  boxOffsets = new Map<string, Vec3>();
  map!: WorldMap;
  map3d!: Map3D;
  player!: Actor;
  npcs = new Map<string, Actor>();

  pos: Pos = { x: 0, y: 0 };
  face: Dir = "up";
  moveFrom: Pos | null = null;
  moveStart = 0;
  walkEnabled = false;
  target: Pos | null = null;
  route: Pos[] = [];
  autoInteract: { face: Dir } | null = null;
  keys = new MoveInput();
  keyTracker = createKeyTracker(); // R-6c (BUG-005)

  // Camera: góc ngang hiện tại (độ), góc dừng q, khoảng cách và điểm nhìn có tween.
  yaw = 0;
  q: Quarter = 0;
  yawTween: { from: number; to: number; start: number } | null = null;
  dist = CAM.dist;
  focusTile: Pos | null = null;
  focusYaw = 0;
  npcTurn: { actor: Actor; from: number; to: number; start: number } | null = null;
  focusTween: { fromDist: number; fromYaw: number; toYaw: number; fromLook: THREE.Vector3; start: number } | null = null;
  look = new THREE.Vector3();

  quality: Quality = "high";
  fps: number[] = [];
  lastQualityCheck = 0;
  emotes: { sprite: THREE.Sprite; host: Actor; until: number; born: number }[] = [];
  disposers: (() => void)[] = [];

  constructor(
    public host: HTMLElement,
    public world: WorldData,
    public world3d: World3D,
    public cb: GameCallbacks,
    public reduced: boolean,
  ) {
    this.renderer = new THREE.WebGPURenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // Three r187 dùng PCF với bán kính lọc mềm.
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene.fog = this.fog;
    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp);

    // R-11: khối thoi vàng đánh dấu điểm việc.
    this.marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshToonMaterial({ color: MARKER_COLOR, emissive: MARKER_COLOR, emissiveIntensity: 0.35 }));
    this.marker.visible = false;
    this.scene.add(this.marker);

    const scenePass = pass(this.scene, this.camera);
    this.colorTarget = scenePass.renderTarget;
    const color = scenePass.getTextureNode("output");
    this.pipeline = new THREE.RenderPipeline(this.renderer, color.add(bloom(color, 0.25, 0.4, 0.85))); // R-13

    this.fade = document.createElement("div");
    Object.assign(this.fade.style, { position: "absolute", inset: "0", background: "#1d140e", opacity: "0", pointerEvents: "none", transition: `opacity ${FADE_MS}ms` });
  }

  async init() {
    try {
      await this.renderer.init();
    } catch (e) {
      throw err("Không khởi tạo được WebGPURenderer", e);
    }
    const canvas = this.renderer.domElement;
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", touchAction: "none" });
    if (getComputedStyle(this.host).position === "static") this.host.style.position = "relative";
    this.host.append(canvas, this.fade);
    this.applyQuality("high");
    this.resize();
    // Chuẩn bị cả GPU trước khi nhận thao tác. Canvas ẩn trong lúc vẽ thử.
    canvas.style.visibility = "hidden";
    await this.loadModels();
    canvas.style.visibility = "visible";
    this.bindInput();
    this.renderer.setAnimationLoop(() => this.tick());
    if (process.env.NODE_ENV !== "production") (window as unknown as { __world3d?: World3DScene }).__world3d = this;
  }

  async loadModels() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    try {
      const ids = new Set(Object.values(this.world.segments).map(s => s.map));
      for (const m of this.world.maps) ids.add(m.id);
      for (const id of ids) {
        const keys = modelKeys(this.world, this.world3d, id);
        await Promise.all(keys.filter(k => !this.gltfs.has(k)).map(async key => {
          const gltf = await loader.loadAsync(this.world3d.models[key].file);
          gltf.scene.traverse(node => {
            if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshBasicMaterial) {
              const { color, map, side, vertexColors, alphaTest } = node.material;
              node.material = new THREE.MeshStandardMaterial({ color, map, side, vertexColors, alphaTest, roughness: .87 });
            }
          });
          this.gltfs.set(key, gltf);
        }));
        this.prepare(id);
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        this.build(id, false);
        this.marker.position.copy(this.look);
        this.marker.visible = true;
        // Phân bổ việc biên dịch shader trong khi chờ, dùng đúng đích của pass màu.
        this.renderer.setRenderTarget(this.colorTarget);
        try {
          await this.renderer.compileAsync(this.scene, this.camera);
        } finally {
          this.renderer.setRenderTarget(null);
        }
        this.pipeline.render();
        this.marker.visible = false;
      }
      this.mapGroup.removeFromParent();
    } catch (e) {
      throw err("Không tải được model GLB", e);
    }
  }

  /** Bản sao của model, đã scale, xoay, và đặt đáy hộp bao chạm đất, tâm hộp bao trùng tâm ô. */
  instance(key: string, at: Pos, rotDeg: number): Actor {
    const g = this.gltfs.get(key)!;
    const obj = g.animations.length ? cloneSkinned(g.scene) : g.scene.clone(true);
    obj.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const s = this.world3d.models[key].scale;
    obj.scale.setScalar(s);
    obj.rotation.y = -THREE.MathUtils.degToRad(rotDeg);
    const inner = new THREE.Group();
    inner.add(obj);
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const c = box.getCenter(new THREE.Vector3());
    obj.position.set(-c.x, -box.min.y, -c.z);
    const root = new THREE.Group();
    root.add(inner);
    const w = tileToWorld(at);
    root.position.set(w.x, 0, w.z);
    const mixer = g.animations.length ? new THREE.AnimationMixer(obj) : null;
    const actions = new Map<string, THREE.AnimationAction>();
    const shadow = new THREE.Mesh(contactPlane(), contactMaterial());
    shadow.scale.set(1.13, 1.04, 1);
    shadow.position.y = .054;
    root.add(shadow);
    return { root, mixer, clips: g.animations, actions, current: null, height: box.max.y - box.min.y };
  }

  play(a: Actor, name: string) {
    if (a.current === name) return;
    let next = a.actions.get(name);
    if (!next && a.mixer) {
      const clip = a.clips.find(c => c.name === name);
      if (clip) {
        next = a.mixer.clipAction(clip);
        a.actions.set(name, next);
      }
    }
    if (!next) return;
    const prev = a.current ? a.actions.get(a.current) : null;
    next.reset().play();
    next.paused = name === "Walk";
    if (prev) prev.crossFadeTo(next, ANIM_FADE_S, false);
    a.current = name;
  }

  /** SPEC-034 R-4..R-7: prop và cảnh trí vẽ bằng InstancedMesh — mỗi (model, primitive) một lượt vẽ. */
  paintInstanced(m3: Map3D) {
    const mat4 = new THREE.Matrix4();
    const local = new THREE.Matrix4();
    const placements = collectPlacements(m3);
    const seating = m3.seating;
    if (seating) for (const n of this.world.npcs) {
      if (seating.npcs.includes(n.id)) placements.push({ model: seating.model, x: n.x, y: n.y, rot: 0 });
    }
    const shade = new THREE.InstancedMesh(contactPlane(), contactMaterial(), placements.length);
    let count = 0;
    for (const g of groupByModel(placements)) {
      const gltf = this.gltfs.get(g.model);
      if (!gltf) throw err(`Thiếu model ${g.model} trong bộ GLB`);
      if (!shouldInstance(gltf.animations.length > 0)) continue; // R-6: nhân vật đi đường clone
      const scale = this.world3d.models[g.model].scale;
      gltf.scene.updateMatrixWorld(true);
      const size = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).multiplyScalar(scale);
      if (size.y > .22) for (const p of g.placements) {
        const [w, d] = p.rot % 180 ? [size.z, size.x] : [size.x, size.z];
        shade.setMatrixAt(count++, mat4.makeScale(w + .62, d + .59, 1).setPosition(p.x + .5, .008, p.y + .5));
      }
      const toRoot = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const im = new THREE.InstancedMesh(mesh.geometry, mesh.material as THREE.Material, g.placements.length);
        local.multiplyMatrices(toRoot, mesh.matrixWorld);
        g.placements.forEach((p, i) => {
          mat4.fromArray(placementMatrix(p, scale, this.boxOffset(g.model, p.rot))).multiply(local);
          im.setMatrixAt(i, mat4);
          if (size.y > 1) this.obstacles.push({
            mesh: im, index: i, original: mat4.clone(), scale: 1,
            x: p.x+.5, z: p.y+.5, height: size.y, radius: Math.max(size.x, size.z)*.5+.22,
          });
        });
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = true;
        im.receiveShadow = true;
        im.userData.sharedGeometry = true; // R-5: geometry/material của GLTF gốc, không được dispose
        im.computeBoundingSphere(); // R-7: ba tính cầu bao từ geometry, không từ instance
        this.mapGroup.add(im);
      });
    }
    shade.count = count;
    shade.computeBoundingSphere();
    this.mapGroup.add(shade);
  }

  /** R-3: đáy hộp bao chạm đất, tâm hộp bao trùng tâm ô; hộp bao đổi theo góc quay nên cache theo (model, rot). */
  boxOffset(key: string, rotDeg: number): Vec3 {
    const ck = `${key}|${rotDeg}`;
    const cached = this.boxOffsets.get(ck);
    if (cached) return cached;
    const gltf = this.gltfs.get(key);
    if (!gltf) throw err(`Thiếu model ${key} trong bộ GLB`);
    const probe = gltf.scene.clone(true);
    probe.scale.setScalar(this.world3d.models[key].scale);
    probe.rotation.y = -THREE.MathUtils.degToRad(rotDeg);
    const holder = new THREE.Group();
    holder.add(probe);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    const c = box.getCenter(new THREE.Vector3());
    const off = { x: -c.x, y: -box.min.y, z: -c.z };
    this.boxOffsets.set(ck, off);
    return off;
  }

  prepare(mapId: string) {
    const m = this.world.maps.find(x => x.id === mapId)!;
    const m3 = this.world3d.maps[mapId];
    this.mapGroup.removeFromParent();
    this.mapGroup = new THREE.Group();
    this.obstacles = [];
    this.npcs = new Map();
    this.walls = architecture(this.mapGroup, m, m3);
    this.paintInstanced(m3);

    for (const n of this.world.npcs.filter((n) => n.map === mapId)) {
      const a = this.instance(this.world3d.npc_models[n.id], n, 0); // NPC nhìn về "down"
      const seated = m3.seating?.npcs.includes(n.id);
      this.play(a, seated ? "sit" : "Idle");
      if (seated) {
        a.root.rotation.y = Math.PI;
        a.root.children[0].position.y = .52;
        a.height += .27;
      }
      a.mixer?.update(0);
      this.npcs.set(n.id, a);
      this.mapGroup.add(a.root);
    }
    this.pos = { ...m.spawn };
    this.face = "up";
    this.moveFrom = null;
    this.player = this.instance(this.world3d.player_model, this.pos, 0);
    this.player.root.rotation.y = faceRot(YAW[this.face]);
    this.play(this.player, "Idle");
    this.mapGroup.add(this.player.root);

    this.player.mixer?.update(0);
    this.backdrops.set(mapId, {
      group: this.mapGroup, player: this.player, npcs: this.npcs,
      walls: this.walls, obstacles: this.obstacles,
    });
  }

  build(mapId: string, live = true) {
    const b = this.backdrops.get(mapId)!;
    this.mapGroup.removeFromParent();
    this.mapGroup = b.group;
    this.scene.add(b.group);
    this.player = b.player;
    this.npcs = b.npcs;
    this.walls = b.walls;
    this.obstacles = b.obstacles;
    this.map = this.world.maps.find(x => x.id === mapId)!;
    this.map3d = this.world3d.maps[mapId];
    this.pos = { ...this.map.spawn };
    this.moveFrom = null;
    this.face = "up";
    this.meters = 0;
    this.player.root.rotation.y = faceRot(YAW.up);
    this.play(this.player, "Idle");
    this.applyLighting(lightingFor(this.map3d, this.visited.has(mapId)));
    if (live) this.visited.add(mapId);
    this.fps = [];
    this.focusTile = null;
    this.focusYaw = 0;
    this.npcTurn = null;
    for (const [id, npc] of this.npcs) {
      npc.root.rotation.y = this.map3d.seating?.npcs.includes(id) ? Math.PI : 0;
    }
    this.focusTween = null;
    this.dist = CAM.dist;
    const w = tileToWorld(this.pos);
    this.look.set(w.x, 0.8, w.z);
    this.player.root.position.set(w.x, 0, w.z);
    this.turn = { from: faceRot(YAW.up), start: 0 };
    this.updateCamera(performance.now(), 0, true);
  }

  applyLighting(l: Lighting) {
    const p = LIGHTING[l];
    const desk = this.map3d.props.find(p => p.model === "desk");
    this.lamp.intensity = desk && l === "evening" ? .76 : 0;
    if (desk) this.lamp.position.set(desk.x + .83, 1.13, desk.y + .6);
    const [sc, si, sd] = p.sun;
    this.sun.color.set(sc);
    this.sun.intensity = si;
    const cx = this.map.width / 2, cz = this.map.height / 2;
    const d = new THREE.Vector3(...sd).normalize();
    const R = Math.max(this.map.width, this.map.height);
    this.sun.position.set(cx + d.x * R, d.y * R, cz + d.z * R);
    this.sun.target.position.set(cx, 0, cz);
    const sh = this.sun.shadow.camera;
    sh.left = -R * 0.75; sh.right = R * 0.75; sh.top = R * 0.75; sh.bottom = -R * 0.75; sh.near = 0.5; sh.far = R * 3;
    sh.updateProjectionMatrix();
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = .025;
    this.sun.shadow.radius = 2;
    this.hemi.color.set(p.hemi[0]);
    this.hemi.groundColor.set(p.hemi[1]);
    this.hemi.intensity = p.hemi[2];
    // Giữ cùng shader cả khi ở trong nhà. Lúc đó sương bắt đầu ngoài tầm nhìn.
    const [color, near, far] = p.fog ?? ["#ffffff", this.camera.far + 1, this.camera.far + 2] as const;
    this.fog.color.set(color);
    this.fog.near = near;
    this.fog.far = far;
    let background = this.backgrounds.get(l);
    if (!background) {
      background = typeof p.bg === "string" ? new THREE.Color(p.bg) : gradientTexture(...p.bg);
      this.backgrounds.set(l, background);
    }
    this.scene.background = background;
  }

  /** R-13 */
  applyQuality(q: Quality) {
    this.quality = q;
    const size = q === "high" ? 2048 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.renderer.setPixelRatio(q === "high" ? Math.min(window.devicePixelRatio, 2) : 1);
    this.resize();
  }

  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ---------- Điều khiển ----------

  bindInput() {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) { if (this.walkEnabled && this.keyTracker.down(e.code, e.keyCode)) e.preventDefault(); return; } // BUG-004
      const fx = this.keyTracker.down(e.code, e.keyCode); // R-6c: luôn cập nhật tracker
      if (!this.walkEnabled || !fx) return; // ngoài mode walk để nguyên phím cho bảng task
      e.preventDefault();
      this.applyKey(fx);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (keyAction(e.code) === null) return; // R-6b: chỉ phím game, tra theo vị trí phím
      const fx = this.keyTracker.up(e.code);
      if (!fx) return;
      if (fx.kind === "release") { this.keys.release(fx.dir); return; }
      if (this.walkEnabled) this.applyKey(fx);
    };
    const onBlur = () => this.keys.clear();
    const onVisibility = () => { if (document.hidden) this.keys.clear(); }; // R-6b

    // R-9: một lần nhấn là chạm hoặc kéo, không cả hai.
    const canvas = this.renderer.domElement;
    let down: { x: number; y: number; t: number; yaw: number; dragging: boolean } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: this.yaw, dragging: false };
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.dragging && Math.hypot(dx, dy) >= 8) down.dragging = true;
      if (down.dragging) { this.yawTween = null; this.yaw = down.yaw + dx * CAM.degPerPx; }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!down) return;
      const d = down;
      down = null;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.dragging && isTap(dx, dy, performance.now() - d.t)) { this.onTap(e); return; }
      this.snapCamera();
    };
    const onPointerCancel = () => { if (down?.dragging) this.snapCamera(); down = null; };
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.host);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    this.disposers.push(() => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
    });
  }

  /** R-6c: press = giữ phím; tap = một bước (phím bị bộ gõ nuốt keydown); interact = thử tương tác. */
  applyKey(fx: NonNullable<KeyEffect>) {
    if (fx.kind === "interact") { this.tryInteract(); return; }
    if (fx.kind === "release") { this.keys.release(fx.dir); return; }
    this.route = [];
    this.autoInteract = null;
    this.keys.press(fx.dir);
    if (fx.kind === "tap") this.keys.release(fx.dir); // hướng đệm của MoveInput → đúng một bước
    if (!this.moveFrom) this.continueWalking();
  }

  /** R-7: thả chuột → về góc q gần nhất trong 250 ms. */
  snapCamera() {
    this.q = snapQuarter(this.yaw);
    const to = this.yaw + ((((this.q * 90 - this.yaw) % 360) + 540) % 360) - 180;
    if (this.reduced) { this.yaw = to; this.yawTween = null; return; }
    this.yawTween = { from: this.yaw, to, start: performance.now() };
  }

  blocked(): Pos[] {
    return this.world.npcs.filter((n) => n.map === this.map.id).map((n) => ({ x: n.x, y: n.y }));
  }

  /** Một bước theo ô (R-5). Bị chặn thì chỉ quay mặt. */
  walk(dir: Dir) {
    if (!this.walkEnabled || this.moveFrom) return;
    this.turn = { from: this.player.root.rotation.y, start: performance.now() };
    this.face = dir;
    const next = step(this.map, this.pos, dir, this.blocked());
    if (next.x === this.pos.x && next.y === this.pos.y) {
      return;
    }
    this.moveFrom = this.pos;
    this.pos = next;
    this.moveStart = performance.now();
    this.play(this.player, "Walk");
  }

  afterStep() {
    const next = this.route.shift();
    if (next) {
      const dir: Dir = next.x > this.pos.x ? "right" : next.x < this.pos.x ? "left" : next.y > this.pos.y ? "down" : "up";
      this.walk(dir);
      return;
    }
    if (this.autoInteract) {
      this.face = this.autoInteract.face;
      this.turn = { from: this.player.root.rotation.y, start: performance.now() };
      this.play(this.player, "Idle");
      this.autoInteract = null;
      this.tryInteract();
      return;
    }
    this.continueWalking();
  }

  /** R-6: phím luôn đổi theo góc camera trước khi gọi step. */
  continueWalking() {
    const d = this.keys.next();
    if (d) this.walk(rotateDir(d, this.q));
    if (!this.moveFrom) this.play(this.player, "Idle");
  }

  tryInteract() {
    if (!this.walkEnabled || this.moveFrom || !this.target) return;
    if (canInteract(this.pos, this.face, this.target)) this.cb.onInteract();
  }

  /** R-8 + SPEC-006 R-14 */
  onTap(e: PointerEvent) {
    if (!this.walkEnabled || !this.map) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const tile = pickTile(ray.ray.origin, ray.ray.direction, this.map.width, this.map.height);
    if (!tile) return;
    if (this.target && tile.x === this.target.x && tile.y === this.target.y) {
      this.walkTo(this.target); // SPEC-037 R-5
      return;
    }
    const path = findPath(this.map, this.pos, tile, this.blocked());
    if (path) { this.route = path; this.autoInteract = null; if (!this.moveFrom) this.afterStep(); }
  }

  /** SPEC-037 R-3/R-4: đi tới chỗ đứng cạnh target rồi tự mở việc. */
  walkTo(target: Pos | null) {
    if (!this.walkEnabled || !this.map || !target) return;
    const hit = routeToTarget(this.map, this.pos, target, this.blocked());
    if (!hit) return;
    this.route = hit.route;
    this.autoInteract = { face: hit.face };
    if (!this.moveFrom) this.afterStep();
  }

  // ---------- Vòng vẽ ----------

  tick() {
    const now = performance.now();
    const dt = this.clock.getDelta();
    if (dt > 0) this.fps.push(1 / dt);
    if (this.fps.length > 240) this.fps.splice(0, this.fps.length - 240);
    // R-14: mỗi giây xét hạ chất lượng; đã low thì giữ low.
    if (now - this.lastQualityCheck >= 1000) {
      this.lastQualityCheck = now;
      const q = chooseQuality(this.fps, this.quality);
      if (q !== this.quality) this.applyQuality(q);
    }
    if (!this.map) { this.renderer.render(this.scene, this.camera); return; }

    // Nhân vật: nội suy giữa hai ô (R-5).
    // Dùng phần thời gian dư ngay trong khung hiện tại, tối đa hai bước sau khi đổi tab.
    for (let i = 0; i < 2 && this.moveFrom; i++) {
      const t = Math.max(0, (now - this.moveStart) / STEP_MS);
      const p = stepPose(this.moveFrom, this.pos, t);
      this.player.root.position.set(p.x, 0, p.z);
      const action = this.player.actions.get("Walk");
      if (action) action.time = stridePhase(this.meters + Math.min(1, t)) * action.getClip().duration;
      if (t < 1) break;
      const carry = Math.min(STEP_MS, (t - 1) * STEP_MS);
      this.meters++;
      this.moveFrom = null;
      this.afterStep();
      if (this.moveFrom) this.moveStart = now - carry;
    }
    this.player.root.rotation.y = turnAngle(this.turn.from, faceRot(YAW[this.face]), now - this.turn.start, this.reduced);
    this.player.mixer?.update(dt);
    if (this.npcTurn) {
      const { actor, from, to, start } = this.npcTurn;
      actor.root.rotation.y = turnAngle(from, to, now - start, this.reduced);
      if (!to && (this.reduced || now - start >= 100)) this.npcTurn = null;
    }
    for (const a of this.npcs.values()) a.mixer?.update(dt);

    // Khối thoi (R-11).
    if (this.target && this.marker.visible) {
      const w = tileToWorld(this.target);
      const bob = this.reduced ? 0 : Math.sin((now / 1200) * Math.PI * 2) * 0.1;
      this.marker.position.set(w.x, 2.2 + bob, w.z);
      if (!this.reduced) this.marker.rotation.y += THREE.MathUtils.degToRad(90) * dt;
    }

    // Biểu cảm (R-11).
    this.emotes = this.emotes.filter((e) => {
      if (now >= e.until) { e.sprite.removeFromParent(); e.sprite.material.map?.dispose(); e.sprite.material.dispose(); return false; }
      const rise = this.reduced ? 0 : Math.min(1, (now - e.born) / 300) * 0.15;
      e.sprite.position.set(e.host.root.position.x, e.host.height + 0.4 + rise, e.host.root.position.z);
      return true;
    });

    this.updateCamera(now, dt);
    if (this.quality === "high") this.pipeline.render();
    else this.renderer.render(this.scene, this.camera);
  }

  updateCamera(now: number, dt: number, instant = false) {
    const alpha = followAlpha(dt, this.reduced || instant);
    if (this.yawTween) {
      const k = Math.min(1, (now - this.yawTween.start) / CAM.snapMs);
      this.yaw = this.yawTween.from + (this.yawTween.to - this.yawTween.from) * easeInOut(k);
      if (k >= 1) { this.yaw = this.yawTween.to; this.yawTween = null; }
    }
    const pp = this.player.root.position;
    const wantLook = this.focusTile
      ? (() => { const w = tileToWorld(this.focusTile!); return new THREE.Vector3(w.x, 0.8, w.z); })()
      : new THREE.Vector3(pp.x, 0.8, pp.z);
    const wantDist = this.focusTile ? CAM.focusDist : CAM.dist;
    if (this.focusTween) {
      const k = Math.min(1, (now - this.focusTween.start) / CAM.focusMs);
      const e = easeInOut(k);
      this.dist = this.focusTween.fromDist + (wantDist - this.focusTween.fromDist) * e;
      this.focusYaw = THREE.MathUtils.lerp(this.focusTween.fromYaw, this.focusTween.toYaw, e);
      this.look.lerpVectors(this.focusTween.fromLook, wantLook, e);
      if (k >= 1) this.focusTween = null;
    } else {
      this.dist = wantDist;
      this.look.lerp(wantLook, alpha);
    }
    const yawR = THREE.MathUtils.degToRad(this.yaw + this.focusYaw);
    const pitchR = THREE.MathUtils.degToRad(CAM.pitchDeg);
    const horiz = Math.cos(pitchR) * this.dist;
    this.camera.position.set(this.look.x - Math.sin(yawR) * horiz, this.look.y + Math.sin(pitchR) * this.dist, this.look.z + Math.cos(yawR) * horiz);
    this.camera.lookAt(this.look);
    this.walls(this.look.x, this.look.z, yawR, alpha);
    const cam = this.camera.position;
    for (const o of this.obstacles) {
      const goal = obstructs(pp.x, pp.z, cam.x, cam.z, cam.y, o.x, o.z, o.height, o.radius) ? .09 : 1;
      if (goal === o.scale) continue;
      o.scale = Math.abs(goal - o.scale) < .005 ? goal : o.scale + alpha * (goal - o.scale);
      const matrix = o.original.clone();
      // Hạ chiều cao theo trục Y thế giới, kể cả offset của từng primitive.
      for (const i of [1, 5, 9, 13]) matrix.elements[i] *= o.scale;
      o.mesh.setMatrixAt(o.index, matrix);
      o.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- API cho GameHandle ----------

  setTarget(t: Pos | null) {
    this.target = t;
    this.marker.visible = t !== null;
  }

  setWalkEnabled(on: boolean) {
    this.walkEnabled = on;
    if (!on) { this.route = []; this.autoInteract = null; this.keys.clear(); this.play(this.player, "Idle"); }
  }

  /** R-10 */
  focusOn(t: Pos | null) {
    this.focusTile = t;
    const start = performance.now();
    const npc = t && this.world.npcs.find(n => n.map === this.map.id && n.x === t.x && n.y === t.y);
    const dx = t ? t.x - this.pos.x : 0, dz = t ? t.y - this.pos.y : 0;
    const toYaw = dialogueOffset(dx, dz, THREE.MathUtils.degToRad(this.yaw), !!npc);
    // Thay đổi hướng nhìn tạm thời, giữ nguyên góc điều khiển và hướng của học sinh ngồi.
    const speaker = npc && !this.map3d.seating?.npcs.includes(npc.id) ? this.npcs.get(npc.id) : null;
    const actor = speaker ?? this.npcTurn?.actor;
    if (actor) {
      this.npcTurn = { actor, start, from: actor.root.rotation.y, to: speaker ? Math.atan2(-dx, -dz) : 0 };
    }
    this.focusTween = this.reduced ? null : {
      fromDist: this.dist, fromLook: this.look.clone(), fromYaw: this.focusYaw, toYaw, start,
    };
    if (this.reduced) this.focusYaw = toYaw;
  }

  /** R-10: điểm cao hơn đỉnh hộp bao 0,2 m, theo px của host; sau camera hoặc ngoài khung → null. */
  anchorOf(npcId: string | null): { x: number; y: number } | null {
    const a = npcId ? this.npcs.get(npcId) : this.player;
    if (!a) return null;
    const p = new THREE.Vector3(a.root.position.x, a.height + 0.2, a.root.position.z).project(this.camera);
    if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return null;
    return { x: ((p.x + 1) / 2) * this.host.clientWidth, y: ((1 - p.y) / 2) * this.host.clientHeight };
  }

  emote(npcId: string | null, emoji: string) {
    const a = npcId ? this.npcs.get(npcId) : this.player;
    if (!a) return;
    const s = emojiSprite(emoji);
    this.scene.add(s);
    const now = performance.now();
    this.emotes.push({ sprite: s, host: a, born: now, until: now + 1200 });
  }

  async showMap(mapId: string) {
    if (this.visited.size && this.map?.id === mapId) return;
    if (!this.visited.size || this.reduced) { this.build(mapId); return; }
    this.fade.style.opacity = "1";
    await new Promise((r) => setTimeout(r, FADE_MS));
    this.build(mapId);
    this.fade.style.opacity = "0";
  }

  destroy() {
    this.renderer.setAnimationLoop(null);
    this.disposers.forEach((d) => d());
    const resources = new Set<{ dispose(): void }>();
    for (const { group } of this.backdrops.values()) group.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      if (node instanceof THREE.InstancedMesh) resources.add(node);
      if (node instanceof THREE.SkinnedMesh) resources.add(node.skeleton);
      resources.add(node.geometry);
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        resources.add(mat);
        if (mat.map) resources.add(mat.map);
      }
    });
    for (const r of resources) r.dispose();
    for (const bg of this.backgrounds.values()) if (bg instanceof THREE.Texture) bg.dispose();
    for (const { sprite } of this.emotes) { sprite.material.map?.dispose(); sprite.material.dispose(); }
    this.marker.geometry.dispose();
    (this.marker.material as THREE.Material).dispose();
    this.sun.shadow.dispose();
    this.pipeline.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.fade.remove();
  }
}

export async function mountGame3D(host: HTMLElement, world: WorldData, world3d: World3D, cb: GameCallbacks): Promise<GameHandle> {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; // R-15
  const s = new World3DScene(host, world, world3d, cb, reduced);
  try {
    await s.init();
  } catch (e) {
    s.destroy();
    throw (e as { code?: string }).code === "RENDER_3D_FAILED" ? e : err("Lỗi khởi tạo cảnh 3D", e);
  }
  return {
    showMap: (id) => s.showMap(id),
    setTarget: (t) => s.setTarget(t),
    setWalkEnabled: (on) => s.setWalkEnabled(on),
    emote: (id, e) => s.emote(id, e),
    focusOn: (t) => s.focusOn(t),
    walkTo: (t) => s.walkTo(t),
    anchorOf: (id) => s.anchorOf(id),
    destroy: () => s.destroy(),
  };
}
