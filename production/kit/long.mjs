// Writes the long picture a storyboard rolls through: every layer on its own, one screen at a time.
// When a cut returns to a place and something there has changed, the picture is written once more as it is from that cut on.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { still } from "./tile.mjs";

export const W = 1920;
const hash = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");

export async function drawLong(
  target,
  cuts,
  long,
  { draw, photograph, shrink },
) {
  const folder = path.join(target, "long");
  fs.rmSync(folder, { recursive: true, force: true });
  if (!long) return;
  fs.mkdirSync(folder);
  const { width, layers = [1] } = long;
  const look = (i) => hash(path.join(target, still(i)));
  const changed = cuts.flatMap(({ x }, i) => {
    const before = cuts.slice(0, i).findLastIndex((c) => c.x === x);
    return before >= 0 && look(before) !== look(i) ? [i + 1] : [];
  });
  const states = [];
  const known = {};
  for (const cut of [1, ...changed]) {
    const tiles = [];
    for (const [layer, pace] of layers.entries()) {
      // A layer that rolls slower than the picture is shorter, a faster one longer.
      const count = Math.ceil(((width - W) * pace + W) / W);
      const row = [];
      for (let i = 0; i < count; i++) {
        const name = [cut, layer + 1, i + 1].join("-");
        const png = path.join(folder, name + ".png");
        let webp;
        await draw(
          cut,
          async (p) => {
            if (layer)
              await p.addStyleTag({
                content: "html, body { background: none !important }",
              });
            await photograph(p, layer > 0);
            shrink(png);
            webp = await p.evaluate(toWebp, fs.readFileSync(png, "base64"));
          },
          { layer, at: i * W, name },
        );
        fs.rmSync(png);
        // Only what changed is kept twice.
        known[webp] ??= name + ".webp";
        row.push(known[webp]);
        fs.writeFileSync(path.join(folder, known[webp]), webp, "base64");
      }
      tiles.push(row);
    }
    states.push({ cut, tiles });
    console.log(`${folder}, as it is from picture ${cut}`);
  }
  const plan = JSON.stringify({ width, layers, states }, null, 1) + "\n";
  fs.writeFileSync(path.join(folder, "long.json"), plan);

  const read = (file) => fs.readFileSync(path.join(target, file), "base64");
  await draw(1, async (p) => {
    for (const [i, { x }] of cuts.entries()) {
      const { tiles } = states.findLast(({ cut }) => cut <= i + 1);
      const parts = tiles.flatMap((row, layer) =>
        row.flatMap((name, n) => {
          const left = n * W - x * layers[layer];
          const seen = left > -W && left < W;
          return seen ? [[read(path.join("long", name)), left]] : [];
        }),
      );
      if ((await p.evaluate(difference, [read(still(i)), parts])) > 40)
        console.warn(
          `Picture ${i + 1} looks different in the long picture. Something in it changes at a place that hasn't been shown before, or belongs to the window. See long-picture.md.`,
        );
    }
  });
}

// How far the long picture is from a cut drawn on its own, in the small square where it differs most (0-255).
async function difference([alone, parts]) {
  const load = async (data) => {
    const img = new Image();
    img.src = "data:;base64," + data;
    await img.decode();
    return img;
  };
  const small = async (pieces) => {
    const c = new OffscreenCanvas(1920, 1080);
    const g = c.getContext("2d");
    for (const [data, left] of pieces) g.drawImage(await load(data), left, 0);
    const s = new OffscreenCanvas(64, 36).getContext("2d");
    s.imageSmoothingQuality = "high";
    s.drawImage(c, 0, 0, 64, 36);
    return s.getImageData(0, 0, 64, 36).data;
  };
  const [a, b] = [await small([[alone, 0]]), await small(parts)];
  return a.reduce((most, v, i) => Math.max(most, Math.abs(v - b[i])), 0);
}

async function toWebp(png) {
  const img = new Image();
  img.src = "data:image/png;base64," + png;
  await img.decode();
  const c = document.createElement("canvas");
  [c.width, c.height] = [img.width, img.height];
  c.getContext("2d").drawImage(img, 0, 0);
  return c.toDataURL("image/webp", 0.92).split(",")[1];
}
