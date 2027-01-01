// Turns a web page into a storyboard, in any look a page can draw. Run it from the StorySmith checkout.
const HELP = `node production/kit/draw.mjs <page.html> --board <folder> [--only 2,5] [--scale 2]
  Writes one 1920x1080 still per cut, board.json for the playback and sheet.jpg.
  The page lists its cuts in window.board and draws number window.cut, where 1 is the first.
  It may set window.ready = false at the start and true when the picture is finished.
  With window.long it also writes the long picture that rolls between the cuts (long-picture.md).
  "three" can be imported by name, and the 3D kit as "/kit/people.js".
  Use --scale 1 for heavy shaders.`;
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { finishBoard, still } from "./tile.mjs";
import { drawLong, W } from "./long.mjs";

const arg = (k, d) =>
  process.argv.includes("--" + k)
    ? process.argv[process.argv.indexOf("--" + k) + 1]
    : d;
const page = process.argv[2];
const target = arg("board");
if (!page || page.startsWith("--") || !target || target.startsWith("--")) {
  console.log(HELP);
  process.exit(1);
}
const only = arg("only")?.split(",").map(Number);
const kit = path.dirname(fileURLToPath(import.meta.url));
const modules = path.resolve(kit, "../../node_modules");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};
const THREE = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/","three/examples/":"/node_modules/three/examples/"}}</script>`;

// Serves the page's own folder, the kit and the installed packages, nothing else.
const here = path.dirname(path.resolve(page));
const shared = { "/node_modules/": modules, "/kit/": kit };
const server = http.createServer((q, r) => {
  const asked = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const prefix = Object.keys(shared).find((k) => asked.startsWith(k));
  const base = prefix ? shared[prefix] : here;
  const file = path.join(base, prefix ? asked.slice(prefix.length) : asked);
  if (
    !file.startsWith(base + path.sep) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    r.statusCode = 404;
    return r.end();
  }
  const type = TYPES[path.extname(file).toLowerCase()];
  r.setHeader("content-type", type || "application/octet-stream");
  let body = fs.readFileSync(file);
  if (file === path.resolve(page)) {
    const html = body.toString().replace(/^\s*<!doctype[^>]*>/i, "");
    body = "<!doctype html>" + (/importmap/.test(html) ? "" : THREE) + html;
  }
  r.end(body);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

const args = ["--enable-gpu", "--ignore-gpu-blocklist"];
if (process.platform === "darwin") args.push("--use-angle=metal");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args,
});
const shot = path.join(os.tmpdir(), `draw-${process.pid}.png`);
try {
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: +arg("scale", 2),
  });
  // Pictures are made on this computer. Nothing is fetched from elsewhere.
  await context.route(
    (url) => /^https?:$/.test(url.protocol) && url.origin !== origin,
    (route) => {
      console.log("not on this computer:", route.request().url());
      return route.abort();
    },
  );
  // Every cut gets a fresh page, so nothing leaks from one picture to the next.
  async function draw(cut, use, part = {}) {
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.stack || e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && !r.url().endsWith("/favicon.ico"))
        errors.push("missing: " + r.url());
    });
    await p.addInitScript((set) => Object.assign(window, set), {
      cut,
      ...part,
    });
    await p.goto(`${origin}/${encodeURIComponent(path.basename(page))}`, {
      timeout: 180000,
    });
    await p
      .waitForFunction(() => window.ready !== false, null, { timeout: 180000 })
      .catch(() => errors.push("window.ready never became true"));
    await p.evaluate(() => document.fonts.ready);
    if (errors.length)
      throw Error(`Picture ${part.name || cut}: ${errors.join("\n")}`);
    const result = await use(p);
    await p.close();
    return result;
  }
  async function photograph(p, omitBackground = false) {
    await p.waitForTimeout(200);
    await p.screenshot({ path: shot, timeout: 180000, omitBackground });
  }
  function shrink(out) {
    const small = ["-vf", "scale=1920:1080:flags=lanczos", "-q:v", "2"];
    const input = ["-y", "-loglevel", "error", "-i", shot, ...small];
    execFileSync("ffmpeg", [...input, "-frames:v", "1", out]);
  }
  const [cuts, long] = await draw(1, (p) =>
    p.evaluate(() => [window.board, window.long]),
  );
  if (!Array.isArray(cuts) || !cuts.length)
    throw Error("The page has no window.board with its cuts.");
  if (long && !cuts.every(({ x }) => x >= 0 && x <= long.width - W))
    throw Error("Every cut needs its place x in the long picture.");
  fs.mkdirSync(target, { recursive: true });
  for (let i = 0; i < cuts.length; i++) {
    if (only && !only.includes(i + 1)) continue;
    await draw(i + 1, (p) => photograph(p));
    const out = path.join(target, still(i));
    shrink(out);
    console.log(out);
  }
  if (!only) await drawLong(target, cuts, long, { draw, photograph, shrink });
  finishBoard(target, cuts);
} finally {
  fs.rmSync(shot, { force: true });
  await browser.close();
  server.close();
  server.closeAllConnections();
}
