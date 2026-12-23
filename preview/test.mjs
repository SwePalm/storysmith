import { chromium } from "playwright";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { check } from "../skills/story-architecture/scripts/check.mjs";
const times = JSON.parse(
  await fs.readFile(new URL("../build/calls/timing.json", import.meta.url)),
);
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.context().setOffline(true);
  await p.goto(
    new URL("../build/calls/StorySmith.html", import.meta.url).href,
  );
  await p.evaluate(() => document.querySelector("video").play());
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.15,
  );
  await p.evaluate(
    (t) => (document.querySelector("video").currentTime = t),
    times[3].start + 1,
  );
  await p.click("#here");
  assert.equal(await p.textContent("#chapter"), "The question");
  await p.click("#hold");
  await p.click("#short");
  assert(await p.isVisible("#cue"));
  await p.click("#none");
  assert(!(await p.isVisible("#words")));
  await p.click("#full");
  await p.fill("#words", "What do you ask the people on the line?");
  await p.reload();
  await p.click("#try");
  assert.equal(await p.locator("#strip button").count(), times.length);
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll("#strip img")).every(
      (img) => img.naturalWidth > 0,
    ),
  );
  await p.locator("#strip button").nth(3).click();
  assert.match(await p.innerText("#strip [aria-current=true]"), /question/);
  assert.equal(
    await p
      .locator("#strip i")
      .first()
      .evaluate((e) => e.style.getPropertyValue("--filled")),
    "100%",
  );
  assert.equal(
    await p.inputValue("#words"),
    "What do you ask the people on the line?",
  );
  await p.evaluate(
    (t) => (document.querySelector("video").currentTime = t),
    times[3].start + times[3].seconds - 0.25,
  );
  await p.waitForFunction(() => document.querySelector("video").paused);
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#export"),
  ]);
  const s = JSON.parse(await fs.readFile(await file.path()));
  check(s);
  assert.equal(s.approved, false);
  assert.equal(s.beats[3].spoken, "What do you ask the people on the line?");
  assert(s.open.at(-1).includes("call3"));
  await p.click("#watch");
  assert(!(await p.evaluate(() => document.querySelector("video").muted)));
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline playback, moment selection, cues, hold, persistence and revision export",
  );
} finally {
  await b.close();
}
