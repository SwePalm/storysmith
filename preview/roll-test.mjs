// One long picture, from the page that draws it to the playback and the slides.
import { chromium } from "playwright";
import JSZip from "jszip";
import fs from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { artwork } from "./art.mjs";

const folder = resolve("build/roll-test");
fs.rmSync(folder, { recursive: true, force: true });
fs.mkdirSync(folder, { recursive: true });
const story = JSON.parse(fs.readFileSync("launch/calls/story.json", "utf8"));
story.beats = story.beats.slice(0, 2);
const [one, two] = story.beats.map((b) => b.id);
fs.writeFileSync(join(folder, "story.json"), JSON.stringify(story));

// The ground goes from black to red. The box stands at the first place and turns green when we are back.
fs.writeFileSync(
  join(folder, "page.html"),
  `<body style="margin: 0; overflow: hidden; background: #000">
  <div style="position: absolute; height: 1080px; width: 5760px; background: linear-gradient(90deg, #000, #f00)"></div>
  <div style="position: absolute; height: 200px; width: 200px; top: 800px; margin-left: 800px"></div>
  <script>
    window.long = { width: 5760, layers: [1, 1.5] };
    window.board = [
      { beat: "${one}", line: 1, x: 0 },
      { beat: "${one}", line: 2, x: 3840 },
      { beat: "${two}", line: 1, x: 0 },
    ];
    document.querySelectorAll("div").forEach((layer, n) => {
      const x = window.board[window.cut - 1].x * window.long.layers[n];
      layer.style.left = -(window.at ?? x) + "px";
      layer.hidden = window.layer !== undefined && window.layer !== n;
      if (n) layer.style.background = window.cut === 3 ? "#0f0" : "#00f";
    });
  </script>`,
);
const board = join(folder, "board");
const draw = (page, to) => {
  const run = ["production/kit/draw.mjs", page, "--board", to, "--scale", "1"];
  const { status, stderr } = spawnSync("node", run, { encoding: "utf8" });
  assert.equal(status, 0, stderr);
  return stderr;
};
const page = join(folder, "page.html");
assert.equal(draw(page, board), "");
// A change where the picture hasn't been before can't roll, and has to be said.
const lost = join(folder, "lost.html");
const change = `if (window.cut === 2) document.querySelector("div").style.background = "#fff";`;
const html = fs.readFileSync(page, "utf8");
fs.writeFileSync(lost, html.replace("</script>", change + "</script>"));
const warning = draw(lost, join(folder, "lost"));
assert(warning.includes("Picture 2 looks") && !warning.includes("Picture 1"));
const { states } = JSON.parse(fs.readFileSync(join(board, "long/long.json")));
assert.deepEqual(
  states.map((s) => s.cut),
  [1, 3],
);
assert.deepEqual(states[0].tiles[0], states[1].tiles[0]);
assert.notEqual(states[0].tiles[1][0], states[1].tiles[1][0]);

const clock = [
  {
    start: 0,
    seconds: 20,
    lines: [
      { text: "", at: 0.35, duration: 5 },
      { text: "", at: 8, duration: 5 },
    ],
  },
  { start: 20, seconds: 10, lines: [{ text: "", at: 0.35, duration: 3 }] },
];
const art = artwork(join(folder, "story.json"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const p = await browser.newPage({ reducedMotion });
    await p.setContent('<canvas width="1920" height="1080"></canvas>');
    await p.addScriptTag({ content: art });
    await p.evaluate(() => {
      const all = [...Object.values(long.files)].filter((f) => f.decode);
      return Promise.all(
        [...all, ...board.map((c) => c.img)].map((i) => i.decode()),
      );
    });
    const look = (beat, t, x, y) =>
      p.evaluate(
        ([beat, clock, t, x, y]) => {
          const c = document.querySelector("canvas").getContext("2d");
          c.setTransform(1.5, 0, 0, 1.5, 0, 0);
          illustrate(c, beat, clock, t);
          return [...c.getImageData(x, y, 1, 1).data.slice(0, 3)];
        },
        [story.beats[beat], clock[beat], t, x, y],
      );
    const red = async (beat, t) => (await look(beat, t, 960, 300))[0];
    const box = (beat, t) => look(beat, t, 900, 900);
    const [start, far] = [255 / 6, (255 * 5) / 6];
    const near = (a, b) => assert(Math.abs(a - b) < 14, `${a} is not ${b}`);
    near(await red(0, 4), start);
    near(await red(0, 14), far);
    assert((await box(0, 4))[2] > 200);
    if (reducedMotion === "reduce") near(await red(0, 8.1), far);
    else {
      // On its way with the sentence, and off again in the silence before the next scene.
      const middle = await red(0, 9.8);
      assert(middle > start + 20 && middle < far - 20);
      assert((await red(0, 19.9)) < far - 5);
      assert(Math.abs((await red(0, 19.99)) - (await red(1, 0))) < 6);
      // Back at the first place: as it was, then as it is now.
      assert((await box(1, 2.6))[2] > (await box(1, 2.6))[1]);
    }
    near(await red(1, 6), start);
    assert((await box(1, 6))[1] > 200);
    await p.close();
  }
} finally {
  await browser.close();
}

const file = join(folder, "talk.pptx");
const make = [
  "delivery/slides.mjs",
  join(folder, "story.json"),
  "--file",
  file,
];
execFileSync("node", make);
const zip = await JSZip.loadAsync(fs.readFileSync(file));
const slides = await Promise.all(
  [1, 2, 3, 4].map((n) => zip.file(`ppt/slides/slide${n}.xml`).async("string")),
);
assert.equal(zip.file(/^ppt\/slides\/slide\d/).length, 4);
assert(!slides[0].includes("<p:transition"));
assert(slides[1].includes("morph") && !slides[1].includes("advTm"));
assert(slides[2].includes("morph") && slides[2].includes('advTm="0"'));
assert(slides[3].includes("<p:fade/>") && !slides[3].includes("morph"));
const used = new Set();
for (const { name } of zip.file(/^ppt\/slides\/_rels/)) {
  const rels = await zip.file(name).async("string");
  for (const [, image] of rels.matchAll(/media\/([^"]+)/g)) used.add(image);
}
assert.equal(zip.file(/^ppt\/media\//).length, used.size);
const said = await zip.file("ppt/notesSlides/notesSlide2.xml").async("string");
assert(said.includes("less than a minute") && !said.includes("On Tuesday"));
console.log(
  "PASS one long picture in the drawing, the playback and the slides",
);
