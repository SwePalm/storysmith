import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7500);
  await p.context().setOffline(true);
  await p.goto(
    pathToFileURL(process.env.LISTEN_OUT || "build/Listening-room.html").href,
  );
  const films = p.locator("nav button");
  const size = await films.count();
  assert(size >= 2);
  for (let i = 0; i < size; i++) {
    await films.nth(i).click();
    assert(await p.isHidden("#goal"));
    assert.equal(await p.inputValue("#notes"), "");
    await p.evaluate(() => document.querySelector("video").play());
    await p.waitForFunction(
      () => document.querySelector("video").currentTime > 0.1,
    );
    await p.click("#mark");
    assert.match(await p.inputValue("#notes"), /^\[0:/);
    await p.keyboard.type("Test " + i);
    await p.click("#show");
    assert(await p.isVisible("#goal"));
  }
  await p.reload();
  assert.match(await p.inputValue("#notes"), /Test 0/);
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#save")]);
  const md = await fs.readFile(await d.path(), "utf8");
  for (let i = 0; i < size; i++) assert(md.includes("Test " + i));
  await p.setViewportSize({ width: 375, height: 720 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline playback, reveal, timestamp, persistence, export and mobile width for",
    size,
    "stories",
  );
} finally {
  await b.close();
}
