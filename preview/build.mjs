import fs from "node:fs";
import { resolve, dirname, basename } from "node:path";
import { spawnSync, spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";
import { check } from "../skills/story-architecture/scripts/check.mjs";
const read = (f) => fs.readFileSync(f, "utf8");
const source = resolve(process.argv[2] || "launch/calls/story.json");
const story = JSON.parse(read(source));
check(story);
const project = dirname(source),
  name = basename(project);
const dir = resolve("build", name);
fs.mkdirSync(dir, { recursive: true });
const run = (cmd, args) => {
  let r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.status !== 0) throw Error(cmd + " failed");
};
run("uv", [
  "run",
  "--python",
  "3.12",
  "--with",
  "soundfile",
  "--with",
  "kokoro-onnx",
  "preview/voice.py",
  source,
  dir,
]);
const clock = JSON.parse(read(dir + "/timing.json"));
const art = read(process.argv[3] || project + "/visuals.js");
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.context().setOffline(true);
  await p.setContent('<canvas width="1280" height="720"></canvas>');
  await p.addScriptTag({ content: art });
  await p.evaluate(
    ([s, t]) => {
      window.draw = (i, k) => {
        const a = document.querySelector("canvas");
        illustrate(a.getContext("2d"), s.beats[i], t[i], k / 12);
        return a.toDataURL("image/jpeg", 0.91).split(",")[1];
      };
    },
    [story, clock],
  );
  const ff = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "12",
      "-i",
      "-",
      "-i",
      dir + "/track.wav",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      dir + "/preview.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const exit = once(ff, "exit");
  try {
    for (const [i, t] of clock.entries()) {
      for (let k = 0; k < Math.round(t.seconds * 12); k++) {
        const data = await p.evaluate(([i, k]) => draw(i, k), [i, k]);
        const buf = Buffer.from(data, "base64");
        if (k === 12) fs.writeFileSync(dir + "/frame" + i + ".jpg", buf);
        if (!ff.stdin.write(buf)) await once(ff.stdin, "drain");
      }
      console.log("Rendered", story.beats[i].id);
    }
  } finally {
    ff.stdin.end();
  }
  if ((await exit)[0]) throw Error("ffmpeg failed");
} finally {
  await b.close();
}
run("node", ["preview/package.mjs", source, dir]);
