// The pictures of a story, as one script that provides illustrate().
// A storyboard (board/board.json with its stills) comes first. visuals.js is the drawn fallback.
import fs from "node:fs";
import { dirname, join, resolve } from "node:path";

export function find(source, art) {
  if (art) return resolve(art);
  const board = join(dirname(resolve(source)), "board/board.json");
  return fs.existsSync(board) ? board : join(dirname(board), "../visuals.js");
}

export function artwork(source, art) {
  const file = find(source, art);
  if (!file.endsWith(".json")) return fs.readFileSync(file, "utf8");
  const cuts = JSON.parse(fs.readFileSync(file, "utf8"));
  const { beats, previewGap = 0.4 } = JSON.parse(
    fs.readFileSync(source, "utf8"),
  );
  for (const { id } of beats)
    if (!cuts.some((c) => c.beat === id))
      throw Error("The storyboard has no picture for " + id + ".");
  const order = cuts.map((c) => beats.findIndex((b) => b.id === c.beat));
  if (order.some((n, i) => n < 0 || n < order[i - 1]))
    throw Error("Put the storyboard in the order the story is told.");
  const embed = (image, type) => {
    const data = fs.readFileSync(join(dirname(file), image), "base64");
    return `data:image/${type};base64,${data}`;
  };
  const long = longPicture(file, cuts);
  const board = cuts.map(({ image, beat, line = 1, x }, i) => {
    const src = embed(image, image.endsWith(".png") ? "png" : "jpeg");
    if (!long) return { beat, line, src };
    // The silence before this picture's sentence, which is when it may roll.
    const before = beats[order[i] - 1];
    const opens = i && order[i] !== order[i - 1];
    const quiet = opens ? previewGap + before.pause + START : previewGap;
    return { beat, line, src, x, quiet };
  });
  if (long)
    for (const name of Object.keys(long.files))
      long.files[name] = embed("long/" + name, "webp");
  const script = (name, value) =>
    `const ${name} = ${JSON.stringify(value).replaceAll("<", "\\u003c")};\n`;
  const code = (name) =>
    fs.readFileSync(new URL(name, import.meta.url), "utf8");
  return (
    script("board", board) +
    (long ? script("long", long) + code("roll.js") : "") +
    code("board.js")
  );
}

// The voice leaves this much silence before the first sentence of a scene.
const START = 0.35;

// The long picture these pictures are places in, if there is one.
export function longPicture(file, cuts) {
  const plan = join(dirname(file), "long/long.json");
  if (!cuts.every((c) => c.x >= 0) || !fs.existsSync(plan)) return null;
  const { layers, states } = JSON.parse(fs.readFileSync(plan, "utf8"));
  const names = states.flatMap((s) => s.tiles.flat());
  const files = Object.fromEntries(names.map((name) => [name, null]));
  return { layers, states, files };
}
