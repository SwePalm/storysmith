import fs from "node:fs";
import { check } from "../skills/story-architecture/scripts/check.mjs";
import { createHash } from "node:crypto";
import { dirname, basename } from "node:path";
const read = (f) => fs.readFileSync(f, "utf8");
export function loadFilm(path) {
  const s = JSON.parse(read(path)),
    dir = "build/" + basename(dirname(path));
  check(s);
  const timing = JSON.parse(read(dir + "/timing.json"));
  if (
    timing.length !== s.beats.length ||
    s.beats.some(
      (b, i) =>
        timing[i].lines.map((l) => l.text).join(" ") !==
        b.spoken.trim().replace(/\s+/g, " "),
    )
  )
    throw Error("Render revised narration for " + s.title);
  const film = fs.readFileSync(dir + "/preview.mp4");
  const key = createHash("sha256").update(film).update(s.success).digest("hex");
  const last = timing.at(-1);
  return {
    title: s.title,
    key,
    goal: s.success,
    seconds: Math.round(last.start + last.seconds),
    film: film.toString("base64"),
  };
}
