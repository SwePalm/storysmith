import fs from "node:fs";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
const read = (f) => fs.readFileSync(f, "utf8");
const clock = JSON.parse(read("build/launch/clock.json"));
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.setContent('<canvas width="1280" height="720"></canvas>');
  await p.addScriptTag({
    content:
      "const clocks=" +
      read("build/calls/timing.json") +
      ";\n" +
      read("launch/calls/visuals.js") +
      "\n" +
      read("launch/film.js"),
  });
  const names = ["practice", "deliver", "checks", "phone", "sun", "still"];
  await p.evaluate(
    async ([clock, data]) => {
      const canvas = document.querySelector("canvas"),
        ctx = canvas.getContext("2d");
      const imgs = {};
      for (const [id, url] of Object.entries(data)) {
        const i = new Image();
        i.src = url;
        await i.decode();
        imgs[id] = i;
      }
      window.draw = (j, f) => {
        frame(ctx, j, f / 24, clock[j], imgs);
        return canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
      };
    },
    [
      clock,
      Object.fromEntries(
        names.map((n, i) => [
          n,
          "data:image/png;base64," +
            fs
              .readFileSync(
                (i < 2 ? "build/launch/" : "build/calls/frames/") + n + ".png",
              )
              .toString("base64"),
        ]),
      ),
    ],
  );
  const ff = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "24",
      "-i",
      "-",
      "-i",
      "build/launch/mix.wav",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-movflags",
      "+faststart",
      "demo/Three-calls.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  try {
    for (const [j, k] of clock.entries()) {
      for (let f = 0; f < Math.round(k.seconds * 24); f++) {
        const buf = Buffer.from(
          await p.evaluate(([j, f]) => draw(j, f), [j, f]),
          "base64",
        );
        if (!ff.stdin.write(buf)) await once(ff.stdin, "drain");
      }
      console.log(k.id);
    }
  } finally {
    ff.stdin.end();
  }
  if ((await done)[0]) throw Error("Film encode failed");
} finally {
  await b.close();
}
