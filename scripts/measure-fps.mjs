#!/usr/bin/env node
// SPEC-035 — harness đo FPS cảnh 3D (bước B0 của ADR-009).
//   npm run fps -- [--tier high|low] [--seconds N] [--no-build] [--path /nghe/<id>/mot-ngay/] [--chrome <file>]
// Dựng bản build tĩnh, phục vụ out/ bằng node:http, lái Chrome headless qua DevTools Protocol
// (WebSocket có sẵn của Node — KHÔNG thêm dependency, R-1/R-3), bấm "Bắt đầu ngày làm việc",
// rồi lấy mẫu requestAnimationFrame. Kết quả ghi specs/research/b0-fps/<ngày>-<tier>.json.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { summarize } from "./lib/fps-stats.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(root, "out");
const RESULT_DIR = join(root, "specs/research/b0-fps");
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".wasm": "application/wasm",
  ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json",
};

const HELP = `Đo FPS cảnh 3D trên máy local (SPEC-035, bước B0 của ADR-009).

  npm run fps -- [cờ]

  --tier high|low   high = GPU thật (mặc định); low = SwiftShader + CPU throttle 6×
  --seconds N       thời gian lấy mẫu, N >= 3 (mặc định 6)
  --no-build        dùng out/ sẵn có, không chạy npm run build
  --path <url>      đường dẫn trang màn chơi (mặc định /nghe/giao-vien-thpt/mot-ngay/)
  --chrome <file>   đường dẫn Chrome/Chromium (mặc định dò trong PATH)
  --angle <tên>     tier high: ép backend ANGLE (mặc định vulkan; thử gl nếu GPU không nhận)
  --help            in trợ giúp này

Kết quả: specs/research/b0-fps/<YYYY-MM-DD>-<tier>.json
Lưu ý: đây là công cụ đo tay, KHÔNG nằm trong npm run check (R-9).`;

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) { console.log(HELP); process.exit(0); }
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const tier = opt("--tier", "high");
const seconds = Number(opt("--seconds", "6"));
const pagePath = opt("--path", "/nghe/giao-vien-thpt/mot-ngay/");
const noBuild = args.includes("--no-build");
// Tier high: cố dùng GPU thật (máy có /dev/dri); nếu Chrome vẫn rơi về SwiftShader thì
// trường gl_renderer trong kết quả sẽ nói thật điều đó, không đoán.
const angle = opt("--angle", tier === "low" ? "swiftshader" : "vulkan");
const chromeArg = opt("--chrome", null);

function die(code, msg) {
  console.error(`✗ ${code}: ${msg}`);
  process.exit(1);
}
if (!["high", "low"].includes(tier)) die("E_ARGS", `--tier phải là high hoặc low (nhận ${tier})`);
if (!Number.isFinite(seconds) || seconds < 3) die("E_ARGS", "--seconds phải >= 3");

const CHROME_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"];
function findChrome() {
  const cands = [chromeArg, process.env.CHROME_PATH, process.env.CHROME_BIN].filter(Boolean);
  for (const c of cands) if (c && existsSync(c)) return c;
  for (const n of CHROME_NAMES) {
    const r = spawnSync("command", ["-v", n], { shell: true, encoding: "utf8" });
    const p = (r.stdout || "").trim();
    if (p) return p;
  }
  return null;
}

/** Server tĩnh tối giản cho out/: thử file, rồi <path>/index.html, rồi <path>.html. */
function serveOut() {
  const server = createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    const rel = normalize(url).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
    const cands = rel === "" ? ["index.html"] : [rel, join(rel, "index.html"), `${rel}.html`];
    const hit = cands.map((c) => resolve(OUT_DIR, c)).find((p) => p.startsWith(OUT_DIR) && existsSync(p) && statSync(p).isFile());
    if (!hit) { res.writeHead(404, { "content-type": "text/plain" }); res.end("404"); return; }
    res.writeHead(200, { "content-type": MIME[extname(hit)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(readFileSync(hit));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

/** Client CDP tối giản trên WebSocket (R-3): gửi lệnh theo id, định tuyến phản hồi theo sessionId. */
function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  const events = [];
  let seq = 0;
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(`${msg.error.message} (${msg.error.code})`));
      else ok(msg.result);
      return;
    }
    events.push(msg);
  });
  const ready = new Promise((ok, fail) => {
    ws.addEventListener("open", ok, { once: true });
    ws.addEventListener("error", () => fail(new Error("không mở được WebSocket DevTools")), { once: true });
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      const id = ++seq;
      pending.set(id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  const waitEvent = (name, sessionId, timeoutMs = 20000) =>
    new Promise((ok, fail) => {
      const t0 = Date.now();
      const poll = () => {
        const i = events.findIndex((e) => e.method === name && (!sessionId || e.sessionId === sessionId));
        if (i >= 0) return ok(events.splice(i, 1)[0].params);
        if (Date.now() - t0 > timeoutMs) return fail(new Error(`hết thời gian chờ ${name}`));
        setTimeout(poll, 50);
      };
      poll();
    });
  return { ws, ready, send, waitEvent };
}

/** Script chạy trong trang (R-5): bấm nút bắt đầu, chờ canvas, lấy mẫu rAF, bỏ khung đầu. */
function pageScript(sec) {
  return `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const probe = document.createElement("canvas");
  const gl = probe.getContext("webgl2") || probe.getContext("webgl");
  let gl_renderer = "không có WebGL";
  if (gl) {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    gl_renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "không đọc được renderer";
  }
  const label = "Bắt đầu ngày làm việc";
  let btn = null;
  for (let i = 0; i < 200 && !btn; i++) {
    btn = [...document.querySelectorAll("button, a")].find((b) => (b.textContent || "").includes(label)) || null;
    if (!btn) await sleep(100);
  }
  if (!btn) return { error: "E_NO_START", gl_renderer, webgl2: !!probe.getContext("webgl2") };
  const t0 = performance.now();
  btn.click();
  let canvas = null;
  for (let i = 0; i < 200 && !canvas; i++) {
    canvas = document.querySelector("canvas");
    if (!canvas) await sleep(100);
  }
  if (!canvas) return { error: "E_NO_CANVAS", gl_renderer, webgl2: !!probe.getContext("webgl2") };
  const ms_click_to_canvas = performance.now() - t0;
  const deltas = [];
  let last = 0;
  const end = performance.now() + ${sec} * 1000;
  await new Promise((done) => {
    const tick = (t) => {
      if (last) deltas.push(t - last);
      last = t;
      if (t >= end) return done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return { deltas, ms_click_to_canvas, gl_renderer, webgl2: !!probe.getContext("webgl2"), canvas_px: [canvas.width, canvas.height] };
})()`;
}

const chromePath = findChrome();
if (!chromePath) die("E_NO_CHROME", "không tìm thấy Chrome/Chromium; cài Chrome hoặc truyền --chrome <file>");
if (!noBuild) {
  console.log("→ npm run build");
  const b = spawnSync("npm run build", { cwd: root, shell: true, stdio: "inherit" });
  if (b.status !== 0) die("E_BUILD", "npm run build thất bại");
}
if (!existsSync(join(OUT_DIR, "index.html"))) die("E_BUILD", "không thấy out/index.html — chạy npm run build trước");

const profile = mkdtempSync(join(tmpdir(), "fps-chrome-"));
const flags = [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "--window-size=900,600",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-dev-shm-usage",
  "--no-sandbox",
  "--hide-scrollbars",
  "--mute-audio",
  ...(tier === "low"
    ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : [`--use-angle=${angle}`, "--enable-gpu", "--ignore-gpu-blocklist", "--enable-features=Vulkan"]),
  "about:blank",
];

const server = await serveOut();
const port = server.address().port;
const url = `http://127.0.0.1:${port}${pagePath}`;
const chrome = spawn(chromePath, flags, { stdio: ["ignore", "pipe", "pipe"] });
let wsUrl = null;
const cleanup = () => {
  try { chrome.kill("SIGKILL"); } catch { /* đã chết */ }
  server.close();
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* bỏ qua */ }
};
process.on("SIGINT", () => { cleanup(); process.exit(130); });

const errChunks = [];
chrome.stderr.on("data", (d) => {
  const s = d.toString();
  errChunks.push(s);
  const m = s.match(/DevTools listening on (ws:\/\/\S+)/);
  if (m && !wsUrl) wsUrl = m[1];
});
const started = Date.now();
while (!wsUrl && Date.now() - started < 20000) await new Promise((r) => setTimeout(r, 100));
if (!wsUrl) { cleanup(); die("E_NO_CHROME", "Chrome không mở cổng DevTools:\n" + errChunks.join("").slice(-800)); }

const cdp = connectCdp(wsUrl);
try {
  await cdp.ready;
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  if (tier === "low") await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 }, sessionId);
  const loaded = cdp.waitEvent("Page.loadEventFired", sessionId);
  await cdp.send("Page.navigate", { url }, sessionId);
  await loaded;

  const res = await cdp.send("Runtime.evaluate", {
    expression: pageScript(seconds),
    awaitPromise: true,
    returnByValue: true,
  }, sessionId);
  const data = res.result?.value;
  if (!data || data.error) {
    cleanup();
    die(data?.error ?? "E_NO_START", `trang không chạy được phép đo (${url})`);
  }

  const stats = summarize(data.deltas || []);
  const commit = spawnSync("git rev-parse --short HEAD", { cwd: root, shell: true, encoding: "utf8" }).stdout.trim() || "unknown";
  const result = {
    tier,
    seconds,
    viewport: [900, 600],
    path: pagePath,
    commit,
    date: new Date().toISOString(),
    ms_click_to_canvas: Math.round(data.ms_click_to_canvas * 10) / 10,
    webgl2: !!data.webgl2,
    canvas_px: data.canvas_px ?? null,
    gl_renderer: data.gl_renderer ?? "unknown",
    angle: tier === "low" ? "swiftshader" : angle,
    chrome: chromePath,
    stats,
  };
  mkdirSync(RESULT_DIR, { recursive: true });
  const file = join(RESULT_DIR, `${result.date.slice(0, 10)}-${tier}-${angle}.json`);
  writeFileSync(file, JSON.stringify(result, null, 2) + "\n");

  const f = (x) => Math.round(x * 10) / 10;
  console.log(`\n── ${tier} · ${pagePath} · ${seconds}s · ${result.gl_renderer}`);
  console.log(`fps_avg=${f(stats.fps_avg)} fps_p5=${f(stats.fps_p5)} fps_min=${f(stats.fps_min)} long_frames=${stats.long_frames}`);
  console.log(`khung: ${stats.count} · phiên: ${f(stats.duration_s)}s · click→canvas: ${result.ms_click_to_canvas}ms · webgl2: ${result.webgl2}`);
  console.log(`→ ${file}`);
} finally {
  try { cdp.ws.close(); } catch { /* bỏ qua */ }
  cleanup();
}
