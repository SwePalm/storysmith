import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import JSZip from "jszip";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7500);
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("demo/Three-calls.html").href);
  assert(await p.isVisible("#introMovie"));
  await p.evaluate(() => document.querySelector("#introMovie").play());
  await p.waitForFunction(() => introMovie.currentTime > 0.2);
  await p.evaluate(() => {
    introMovie.currentTime = introMovie.duration - 0.45;
  });
  await p.waitForFunction(() =>
    document.querySelector("#line").textContent.includes("your turn"),
  );
  await p.click("#takeOver");
  assert.equal(await p.textContent("#chapter"), "The afternoon");
  await p.fill("#words", "I only saw a stopwatch.");
  await p.click("#share");
  await p.fill("#deckTitle", "One afternoon");
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#ppt")]);
  const deck = await JSZip.loadAsync(await fs.readFile(await d.path()));
  assert(
    (
      await deck.file("ppt/notesSlides/notesSlide4.xml").async("string")
    ).includes("I only saw a stopwatch."),
  );
  assert(
    (await deck.file("ppt/slides/slide1.xml").async("string")).includes(
      "One afternoon",
    ),
  );
  await p.click("#close");
  await p.getByText("Introduction", { exact: true }).click();
  await p.setViewportSize({ width: 375, height: 720 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline intro, rehearsal handoff, revised deck, return and mobile width",
  );
} finally {
  await b.close();
}
