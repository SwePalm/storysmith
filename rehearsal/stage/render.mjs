// Somebody else gives the talk: the story's own pictures on a big screen, and a presenter who says the chosen words.
const HELP = `npm run stage -- <story.json> [board.json]          the film -> build/NAME/stage/film.mp4
  --presenter suit | overshirt    who gives it
  --room theatre | meeting        a full house, or twelve colleagues round a table
  --sheet [3,12.5,40]             moments in one picture, to look at first -> sheet.jpg
  --still 12.5 [--angle close]    one full frame. Angles: wide both close behind faces
  --from turn --to turn           a part, by beat or by seconds into the film -> part.mp4
  --check                         does a frame look the same when it is reached another way?`;
import fs from "node:fs";
import http from "node:http";
import { basename, dirname, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright";
import { artwork } from "../../preview/art.mjs";
import { check } from "../../skills/story-architecture/scripts/check.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const text = { type: "string" };
const args = process.argv.slice(2);
// --sheet may stand alone
const sheetAt = args.indexOf("--sheet");
if (sheetAt >= 0 && !/^[\d.,]+$/.test(args[sheetAt + 1] || ""))
  args.splice(sheetAt + 1, 0, "");
const { values: opt, positionals } = parseArgs({
  args,
  allowPositionals: true,
  options: {
    presenter: { ...text, default: "suit" },
    room: { ...text, default: "theatre" },
    sheet: text,
    still: text,
    angle: text,
    from: text,
    to: text,
    check: { type: "boolean" },
  },
});
// Each presenter has a voice that suits them. STORY_VOICE takes another.
const VOICES = { suit: "af_bella", overshirt: "bm_george" };
const ROOMS = ["theatre", "meeting"];
if (!positionals[0] || !VOICES[opt.presenter] || !ROOMS.includes(opt.room)) {
  console.log(HELP);
  process.exit(1);
}
const FPS = 24;
const [W, H] = [1920, 1080];
const BEFORE = 2.2;
const AFTER = 3;
const quick = opt.sheet !== undefined;
const spp = quick ? 12 : opt.still ? 48 : opt.check ? 8 : 16;

const run = (command, args, env = {}) =>
  new Promise((ok, no) =>
    spawn(command, args, {
      stdio: ["ignore", "ignore", "inherit"],
      env: { ...process.env, ...env },
    }).on("close", (code) => (code ? no(Error(command + " failed")) : ok())),
  );
const python = (packages, ...args) =>
  run("uv", [
    ...["run", "--quiet", "--python", "3.12"],
    ...packages.flatMap((p) => ["--with", p]),
    ...args,
  ]);

// ---------- the story, its voice and its pictures ----------
const source = resolve(positionals[0]);
const story = JSON.parse(fs.readFileSync(source, "utf8"));
check(story);
const out = join(ROOT, "build", basename(dirname(source)), "stage");
fs.mkdirSync(out, { recursive: true });
process.env.STORY_VOICE ||= VOICES[opt.presenter];
process.env.VOICE_CACHE ||= join(ROOT, "build/voice-cache");
await python(
  ["soundfile", "kokoro-onnx"],
  join(ROOT, "preview/voice.py"),
  source,
  out,
);
await python(
  ["soundfile", "scipy"],
  join(HERE, "voice.py"),
  out,
  `${BEFORE}`,
  `${AFTER}`,
);
const read = (file) => fs.readFileSync(file, "utf8");
const talk = {
  beats: story.beats,
  clock: JSON.parse(read(join(out, "timing.json"))),
  timing: JSON.parse(read(join(out, "mouth.json"))),
  lead: BEFORE,
  presenter: opt.presenter,
};
const { outputFiles } = await build({
  entryPoints: [join(HERE, "src/main.js")],
  bundle: true,
  write: false,
  logLevel: "error",
  format: "iife",
  alias: { room: join(HERE, "src/rooms", opt.room) },
});
const scripts = {
  "/talk.js": `window.SIZE = [${W}, ${H}];\nwindow.TALK = ${JSON.stringify(talk)};`,
  "/art.js": artwork(source, positionals[1]),
  "/draw.js": read(join(ROOT, "preview/draw.js")),
  "/room.js": outputFiles[0].text,
};
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#000">${Object.keys(
  scripts,
)
  .map((src) => `<script src="${src}"></script>`)
  .join("")}`;

// ---------- the room, in a browser ----------
let sink;
const server = http.createServer((request, response) => {
  if (request.method === "POST") {
    const parts = [];
    request.on("data", (part) => parts.push(part));
    request.on("end", async () => {
      await sink(Buffer.concat(parts));
      response.end();
    });
    return;
  }
  const script = scripts[request.url];
  const type = script ? "text/javascript" : "text/html";
  response.setHeader("content-type", type + ";charset=utf-8");
  response.end(script || html);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const gpu = ["--enable-gpu", "--ignore-gpu-blocklist"];
if (process.platform === "darwin") gpu.push("--use-angle=metal");
const browser = await chromium.launch({ channel: "chrome", args: gpu });
const quit = async (code) => {
  await browser.close();
  server.close();
  process.exit(code);
};
process.on("SIGINT", () => quit(130));
const fail = (problem) => {
  console.error(String(problem.stack || problem).slice(0, 1500));
  return quit(1);
};
process.on("uncaughtException", fail);
process.on("unhandledRejection", fail);
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on("pageerror", fail);
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction("window.ready || window.failed", null, {
  timeout: 600000,
});
const failed = await page.evaluate("window.failed");
if (failed) await fail(failed);
const facts = await page.evaluate("window.facts()");
const grab = (t) =>
  page.evaluate(([t, o]) => window.grab(t, o), [t, { spp, angle: opt.angle }]);

// Frames go straight to ffmpeg. The graphics card hands them over upside down.
function encode(...args) {
  const size = ["-s", `${W}x${H}`, "-r", `${FPS}`];
  const input = ["-f", "rawvideo", "-pix_fmt", "rgba", ...size, "-i", "-"];
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", ...input, ...args], {
    stdio: ["pipe", "inherit", "inherit"],
  });
  const closed = new Promise((ok) => ff.on("close", ok));
  sink = (frame) => new Promise((ok) => ff.stdin.write(frame, ok));
  return async () => {
    ff.stdin.end();
    if (await closed) throw Error("ffmpeg failed");
  };
}
// Where a part starts or ends: seconds into the film, or a beat of the story.
function edge(value, ends, otherwise) {
  if (value === undefined) return otherwise;
  const i = talk.beats.findIndex((beat) => beat.id === value) + ends;
  if (i < ends) {
    const at = value.trim() ? Number(value) : NaN;
    if (at >= 0) return Math.min(at, facts.duration);
    const ids = talk.beats.map((beat) => beat.id).join(", ");
    throw Error(`There is no beat called "${value}". There are: ${ids}`);
  }
  // The first beat has the quiet before it, and the last one the quiet after it.
  if (i === ends * talk.beats.length) return ends * facts.duration;
  return BEFORE + talk.clock[i].start;
}
const began = Date.now();
const minutes = () => ((Date.now() - began) / 60000).toFixed(1);

if (quick) {
  const even = (_, i) => ((i + 0.5) / 20) * facts.duration;
  const list = opt.sheet
    ? opt.sheet.split(",").map(Number)
    : Array.from({ length: 20 }, even);
  const file = join(out, "sheet.jpg");
  sink = (jpg) => fs.writeFileSync(file, jpg);
  const look = { spp, angle: opt.angle, cols: 4, width: 640 };
  await page.evaluate(([l, o]) => window.sheet(l, o), [list, look]);
  console.log(file);
} else if (opt.still) {
  const file = join(
    out,
    `still-${opt.still}${opt.angle ? "-" + opt.angle : ""}.png`,
  );
  const done = encode("-vf", "vflip", "-frames:v", "1", file);
  await grab(+opt.still);
  await done();
  console.log(file);
} else if (opt.check) {
  let last;
  let bad = 0;
  sink = (frame) => (last = frame);
  for (const part of [0.1, 0.37, 0.72, 0.93]) {
    const at = Math.round(part * facts.duration);
    for (let i = -3; i <= 0; i++) await grab(at + i / FPS);
    const before = last;
    for (const t of [facts.duration - 1, 2, at]) await grab(t);
    // A few lonely pixels on an edge may flip in the graphics card.
    let changed = 0;
    for (let i = 0; i < last.length; i += 4)
      if ([0, 1, 2].some((c) => Math.abs(last[i + c] - before[i + c]) > 3))
        changed++;
    if (changed <= 40) continue;
    bad++;
    console.log(`At ${at} s ${changed} pixels depend on how we got there.`);
  }
  if (bad) await quit(1);
  console.log("Every frame looks the same in any order.");
} else {
  const part = opt.from || opt.to;
  const from = Math.round(edge(opt.from, 0, 0) * FPS);
  const to = Math.floor(edge(opt.to, 1, facts.duration) * FPS);
  if (to <= from) throw Error("--to comes before --from.");
  const silent = join(out, "silent.mp4");
  const color = "colorspace color_primaries color_trc".split(" ");
  const done = encode(
    ...[
      "-vf",
      "vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
    ],
    ...["-c:v", "libx264", "-preset", "medium", "-crf", "17"],
    ...color.flatMap((c) => ["-" + c, "bt709"]),
    ...["-movflags", "+faststart", silent],
  );
  for (let n = from; n < to; n++) {
    await grab(n / FPS);
    if ((n - from) % 240 === 239)
      console.log(
        `${Math.round(n / FPS)} of ${Math.round(to / FPS)} seconds, after ${minutes()} minutes`,
      );
  }
  await done();
  const plan = join(out, "sound.json");
  const wav = join(out, "sound.wav");
  const film = join(out, part ? "part.mp4" : "film.mp4");
  const voice = join(out, "voice.wav");
  fs.writeFileSync(plan, JSON.stringify({ ...facts, voice, room: opt.room }));
  await python(["numpy", "scipy"], join(HERE, "sound.py"), plan, wav);
  const seconds = (to - from) / FPS;
  await run("ffmpeg", [
    ...["-y", "-loglevel", "error", "-i", silent],
    ...["-ss", `${from / FPS}`, "-t", `${seconds}`, "-i", wav],
    ...["-af", `afade=d=0.1,afade=t=out:d=0.3:st=${seconds - 0.3}`],
    ...["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest"],
    ...["-movflags", "+faststart", film],
  ]);
  fs.rmSync(silent);
  console.log(film);
}
await quit(0);
