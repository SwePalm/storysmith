// Turns a storyboard into PowerPoint: one click for every picture, with the words in the notes.
// Pictures that are places in one long picture roll from place to place (PowerPoint's Morph).
const HELP = `node delivery/slides.mjs <story.json> [board.json] --file <talk.pptx>`;
import fs from "node:fs";
import os from "node:os";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";
import { find, longPicture } from "../preview/art.mjs";
import { check } from "../skills/story-architecture/scripts/check.mjs";

const args = process.argv.slice(2);
const at = args.indexOf("--file");
const [, out] = at < 0 ? [] : args.splice(at, 2);
if (!args[0] || !out) {
  console.log(HELP);
  process.exit(1);
}
const source = resolve(args[0]);
const story = JSON.parse(fs.readFileSync(source, "utf8"));
check(story);
const file = find(source, args[1]);
const cuts = JSON.parse(fs.readFileSync(file, "utf8"));
const folder = dirname(file);
const long = longPicture(file, cuts);
const temp = fs.mkdtempSync(join(os.tmpdir(), "slides-"));
const INCH = 40 / 3 / 1920;
const SPARE = 4;

// The sentences said while each picture is up, then how the scene ends.
function notes(i) {
  const { beat: id, line = 1 } = cuts[i];
  const beat = story.beats.find((b) => b.id === id);
  const said = beat.spoken.trim().split(/(?<=[.!?])\s+/);
  const first = cuts[i - 1]?.beat !== id;
  const last = cuts[i + 1]?.beat !== id;
  const until = last ? said.length : (cuts[i + 1].line ?? 1) - 1;
  const words = said.slice(first ? 0 : line - 1, until).join(" ");
  const end = [beat.delivery, beat.pause && `Pause for ${beat.pause} seconds.`];
  return [words, ...(last ? end : [])].filter(Boolean).join("\n\n");
}

const seen = (i) => story.beats.find((b) => b.id === cuts[i].beat).visual;

const state = (i) => long.states.findLastIndex((s) => s.cut <= i + 1);
// A screen of one layer, a little wider than it is, so no seam shows between two.
const made = {};
function screen(tiles, i, opaque) {
  const key = tiles[i] + (tiles[i + 1] || "");
  if (made[key]) return made[key];
  const both = tiles
    .slice(i, i + 2)
    .flatMap((n) => ["-i", join(folder, "long", n)]);
  const side = tiles[i + 1] ? "[0][1]hstack," : "[0]";
  const width = 1920 + (tiles[i + 1] ? SPARE : 0);
  made[key] = join(temp, Object.keys(made).length + (opaque ? ".jpg" : ".png"));
  execFileSync("ffmpeg", [
    ...["-v", "error", ...both, "-filter_complex"],
    `${side}format=rgba,crop=${width}:1080:0:0`.replace(
      "rgba",
      opaque ? "rgb24" : "rgba",
    ),
    ...["-q:v", "2", made[key]],
  ]);
  return made[key];
}

const deck = new PptxGenJS();
deck.layout = "LAYOUT_WIDE";
deck.author = "StorySmith";
deck.title = story.title;
const moves = [];
function add(said, move) {
  const slide = deck.addSlide();
  slide.background = { color: "000000" };
  slide.addNotes(said);
  moves.push(move);
  return slide;
}
// Every screen seen on the way here or on the way to the next place.
function lay(slide, i, look) {
  const near = [cuts[i - 1]?.x, cuts[i].x, cuts[i + 1]?.x].filter(
    (x) => x >= 0,
  );
  const [from, to] = [Math.min(...near), Math.max(...near)];
  long.layers.forEach((pace, n) => {
    const tiles = long.states[look].tiles[n];
    tiles.forEach((_, k) => {
      if ((k + 1) * 1920 < from * pace || k * 1920 > to * pace + 1920) return;
      slide.addImage({
        path: screen(tiles, k, n === 0),
        x: (k * 1920 - cuts[i].x * pace) * INCH,
        y: 0,
        w: (1920 + (tiles[k + 1] ? SPARE : 0)) * INCH,
        h: 7.5,
        objectName: `!!${n + 1}-${k + 1}`,
        altText: n ? "" : seen(i),
      });
    });
  });
}

for (let i = 0; i < cuts.length; i++) {
  if (!long) {
    const slide = add(notes(i));
    const path = join(folder, cuts[i].image);
    slide.addImage({ path, x: 0, y: 0, w: 40 / 3, h: 7.5, altText: seen(i) });
    continue;
  }
  // The same place, unchanged, needs no click.
  let said = notes(i);
  const start = i;
  const same = (k) => cuts[k]?.x === cuts[start].x && state(k) === state(start);
  while (same(i + 1)) said += "\n\n" + notes(++i);
  const last = cuts[start - 1];
  const far = last ? Math.abs(cuts[start].x - last.x) : 0;
  const roll = far && Math.min(8, 2.2 + far / 1900);
  const was = start ? state(start - 1) : 0;
  const fresh = state(start) !== was;
  if (roll || !fresh) lay(add(said, { roll, on: fresh }), i, was);
  // What has changed here since last time appears by itself on arrival.
  if (fresh) lay(add(said, { fade: 2 }), i, state(start));
}

const raw = await deck.write({ outputType: "nodebuffer" });
const zip = await JSZip.loadAsync(raw);
for (const [i, move] of moves.entries()) {
  if (!move || !(move.roll || move.fade)) continue;
  const name = `ppt/slides/slide${i + 1}.xml`;
  const xml = await zip.file(name).async("string");
  zip.file(
    name,
    xml.replace("</p:clrMapOvr>", (end) => end + transition(move)),
  );
}
// The same picture is on many slides. Keep it in the file once.
const once = {};
const twin = {};
for (const { name } of zip.file(/^ppt\/media\//)) {
  const data = await zip.file(name).async("nodebuffer");
  const key = createHash("sha256").update(data).digest("hex");
  twin[name.split("/").at(-1)] = once[key] ??= name.split("/").at(-1);
}
for (const { name } of zip.file(/^ppt\/slides\/_rels\//)) {
  const xml = await zip.file(name).async("string");
  const media = /(?<=\.\.\/media\/)[^"]+/g;
  zip.file(
    name,
    xml.replace(media, (image) => twin[image]),
  );
}
for (const [name, kept] of Object.entries(twin))
  if (name !== kept) zip.remove("ppt/media/" + name);
// Morph needs PowerPoint 2019 or later. Older ones fade.
function transition({ roll, fade, on }) {
  const next = on ? ' advTm="0"' : "";
  const open = (seconds) =>
    `<p:transition spd="slow" p14:dur="${Math.round(seconds * 1000)}"${next}>`;
  const choice = roll
    ? `<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">${open(roll)}<p159:morph option="byObject"/></p:transition></mc:Choice>`
    : `<mc:Choice Requires="p14">${open(fade)}<p:fade/></p:transition></mc:Choice>`;
  return (
    `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main">` +
    `${choice}<mc:Fallback><p:transition spd="slow"${next}><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`
  );
}
fs.writeFileSync(
  out,
  await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
);
fs.rmSync(temp, { recursive: true });
console.log("Saved", resolve(out));
