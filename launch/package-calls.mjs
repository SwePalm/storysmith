import fs from "node:fs";
import { execFileSync as run } from "node:child_process";
export function packageCalls(source, dir) {
  const read = (p) => JSON.parse(fs.readFileSync(p));
  const s = read(source),
    clock = read(dir + "/timing.json");
  fs.mkdirSync(dir + "/frames", { recursive: true });

  fs.writeFileSync(
    dir + "/chapters.json",
    JSON.stringify(clock.map((b, i) => ({ ...b, id: s.beats[i].id }))),
  );
  for (const [i, name] of ["checks", "phone", "sun", "still"].entries())
    run("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-ss",
      String(clock[i].start + Math.max(0, clock[i].seconds - 0.6)),
      "-i",
      dir + "/preview.mp4",
      "-frames:v",
      "1",
      dir + "/frames/" + name + ".png",
    ]);
  run("node", ["preview/package.mjs", source, dir, "launch/calls/slides.json"]);
}
