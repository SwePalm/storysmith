import { studio, revise } from "./studio.mjs";
import { readFileSync as read, mkdtempSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import JSZip from "jszip";
mkdirSync("build", { recursive: true });
const downloads = mkdtempSync(resolve("build/test-downloads-"));
const { browser, page, first } = await studio({
  headless: true,
  downloads,
  source: process.argv[2],
});
try {
  const original = JSON.parse(read(first + "/story.json"));
  assert.throws(() => revise(original, []));
  const custom = !!process.argv[2];
  const words =
    "Nora lost an entire afternoon trying to get her problem solved in what our report called less than three minutes.";
  const ctx = page.context();
  const portable = await ctx.newPage();
  await portable.goto(pathToFileURL(first + "/StorySmith.html").href);
  await portable.click("#try");
  await portable.locator("#strip button").nth(2).click();
  await portable.fill("#words", words);
  assert.equal(
    await portable.textContent("#updateVoice"),
    "Save draft for narration",
  );
  const exported = portable.waitForEvent("download");
  await portable.click("#updateVoice");
  const draft = read(await (await exported).path());
  await portable.close();
  await page.click("#try");
  await page.setInputFiles("#importWords", {
    name: "draft.json",
    mimeType: "application/json",
    buffer: draft,
  });
  await page.waitForSelector("#updateVoice");
  assert.equal(await page.textContent("#updateVoice"), "Update narration");
  const next = ctx.waitForEvent("page", { timeout: 120000 });
  await page.click("#updateVoice");
  const revised = await next;
  await revised.waitForFunction(
    () => document.querySelector("#film")?.currentTime > 1,
  );
  const dir = dirname(fileURLToPath(revised.url()));
  assert.notEqual(dir, first);
  const output = JSON.parse(read(dir + "/story.json"));
  assert.equal(output.approved, false);
  assert.equal(output.beats[2].spoken, words);
  assert.deepEqual(JSON.parse(read(first + "/story.json")), original);
  const clock = JSON.parse(read(dir + "/timing.json"));
  assert.equal(clock[2].lines[0].text, words);
  assert.ok(
    Math.abs(
      (await revised.evaluate(
        () => document.querySelector("#film").currentTime,
      )) - clock[2].start,
    ) < 2,
  );
  const film = revised.waitForEvent("download");
  await revised.click("#download");
  assert.ok(read(await (await film).path()).equals(read(dir + "/preview.mp4")));
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    dir + "/preview.mp4",
    "-f",
    "null",
    "-",
  ]);
  if (!custom) {
    await revised.click("#share");
    const deck = revised.waitForEvent("download");
    await revised.click("#ppt");
    const zip = await JSZip.loadAsync(read(await (await deck).path()));
    assert.ok(
      (
        await zip.file("ppt/notesSlides/notesSlide4.xml").async("string")
      ).includes(words),
    );
  }
  console.log(
    "Passed draft handoff, retimed narration, original preservation and export",
  );
} finally {
  await browser.close();
}
