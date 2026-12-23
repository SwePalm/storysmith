import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const dir = resolve("build/calls");
const url = pathToFileURL(dir + "/StorySmith.html").href;
const wav = dir + "/test-mic.wav";
execFileSync("ffmpeg", [
  "-v",
  "error",
  "-y",
  "-i",
  dir + "/preview.mp4",
  "-t",
  "5",
  "-af",
  "volume=0:enable=between(t\\,1.0\\,2.4)",
  "-ar",
  "48000",
  "-ac",
  "1",
  wav,
]);
const b = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--use-file-for-fake-audio-capture=" + wav,
  ],
});
try {
  const p = await b.newPage({ permissions: ["microphone"] });
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(7500);
  await p.context().setOffline(true);
  await p.goto(url);
  await p.click("#try");
  await p.click("#record");
  await p.waitForSelector("#record.hot");
  assert(await p.isDisabled("#watch"));
  await p.waitForTimeout(3800);
  await p.click("#next");
  await p.waitForTimeout(1400);
  await p.click("#record");
  await p.waitForSelector("#review");
  assert.equal(await p.locator("#parts button").count(), 2);
  console.log(await p.innerText("#feedback"));
  await p.screenshot({ path: dir + "/review.png" });
  await p.click("#listen");
  await p.waitForFunction(() => !document.querySelector("#playback").paused);
  await p.click("#parts button:last-child");
  await p.waitForFunction(
    () => document.querySelector("#playback").currentTime > 3,
  );
  await p.click("#retry");
  assert.equal(await p.innerText("#chapter"), "One customer");
  await p.click("#record");
  await p.waitForSelector("#record.hot");
  await p.waitForTimeout(1200);
  await p.click("#record");
  await p.waitForSelector("#review");
  assert.equal(await p.locator("#choices button").count(), 2);
  assert.match(await p.innerText("#comparison"), /Previous/);
  await p.click("#choices button:first-child");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#saveTake"),
  ]);
  await file.saveAs(dir + "/test-take.mp4");
  const data = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "stream=codec_type",
      "-of",
      "json",
      dir + "/test-take.mp4",
    ]),
  );
  assert.deepEqual(data.streams.map((s) => s.codec_type).sort(), [
    "audio",
    "video",
  ]);
  await p.click("#discard");
  await p.click("#discard");
  assert(await p.isHidden("#reviews"));
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new Error("Denied");
    };
  });
  await p.click("#record");
  await p.waitForFunction(() =>
    document.querySelector("#privacy").textContent.includes("permission. Try"),
  );
  assert(await p.isEnabled("#watch"));
  assert.deepEqual(errors, []);
  console.log(
    "PASS recording, scene playback, retry, compare, save, delete and denied microphone",
  );
} finally {
  await b.close();
}
