import fs from "node:fs";
import { execFileSync as run } from "node:child_process";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import JSZip from "jszip";
import assert from "node:assert/strict";
const dir = "build/calls";
const read = (p) => JSON.parse(fs.readFileSync(p));
const s = read("launch/calls/story.json"),
  clock = read(dir + "/timing.json");
fs.mkdirSync(dir + "/frames", { recursive: true });
fs.mkdirSync("build/launch", { recursive: true });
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
    String(clock[i].start + clock[i].seconds - 0.6),
    "-i",
    dir + "/preview.mp4",
    "-frames:v",
    "1",
    dir + "/frames/" + name + ".png",
  ]);
run("node", [
  "preview/package.mjs",
  "launch/calls/story.json",
  dir,
  "launch/calls/slides.json",
]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 940 } });
  await p.context().setOffline(true);
  await p.goto(pathToFileURL(dir + "/StorySmith.html").href);
  p.setDefaultTimeout(7000);
  const snap = async (id) =>
    p.screenshot({ path: "build/launch/" + id + ".png" });
  await p.click("#try");
  await p.locator("#strip button").nth(2).click();
  await p.waitForFunction(
    () => document.querySelector("#film").currentTime > 12.75,
  );
  await p.click("#hold");
  await snap("practice");
  await p.click("#share");
  await snap("deliver");
  async function exportFile(file) {
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#ppt"),
    ]);
    await d.saveAs(file);
    return JSZip.loadAsync(fs.readFileSync(file));
  }
  const deck = await exportFile("build/Three-calls.pptx");
  for (const [i, b] of s.beats.entries())
    assert(
      (
        await deck
          .file("ppt/notesSlides/notesSlide" + (i + 2) + ".xml")
          .async("string")
      ).includes(b.spoken),
    );
  await p.click("#close");
  await p.fill("#words", "I rewrote this line.");
  await p.click("#share");
  const revised = await exportFile(dir + "/revision.pptx");
  assert(
    (
      await revised.file("ppt/notesSlides/notesSlide4.xml").async("string")
    ).includes("I rewrote this line."),
  );
  console.log(
    "Verified offline PowerPoint, four pictures and edited speaker notes.",
  );
} finally {
  await browser.close();
}
