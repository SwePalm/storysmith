import { chromium } from "playwright";
import { resolve, dirname, join, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { homedir } from "node:os";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { check } from "../skills/story-architecture/scripts/check.mjs";
import { packageCalls } from "../launch/package-calls.mjs";

const calls = resolve("launch/calls/story.json");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export function revise(project, words) {
  if (
    !Array.isArray(words) ||
    words.length !== project.beats.length ||
    words.some((s) => typeof s !== "string" || !s.trim() || s.length > 10000)
  )
    throw Error("Check the words in each scene.");
  const draft = structuredClone(project);
  draft.approved = false;
  draft.beats.forEach((b, j) => {
    if (b.spoken === words[j]) return;
    b.spoken = words[j];
    const flag =
      "Review sources, cue and visual timing for revised beat " + b.id;
    if (!draft.open.includes(flag)) draft.open.push(flag);
  });
  check(draft);
  return draft;
}
export async function studio({
  source = calls,
  art = join(dirname(source), "visuals.js"),
  headless = false,
  downloads = join(homedir(), "Downloads"),
} = {}) {
  const original = read(source);
  check(original);
  const artwork = fs.readFileSync(art, "utf8");
  fs.mkdirSync("build", { recursive: true });
  async function render(project) {
    const dir = fs.mkdtempSync(resolve("build/studio-"));
    const json = join(dir, "story.json"),
      js = join(dir, "visuals.js");
    fs.writeFileSync(json, JSON.stringify(project, null, 2));
    fs.writeFileSync(js, artwork);
    const child = spawn(process.execPath, ["preview/build.mjs", json, js], {
      stdio: "inherit",
    });
    if ((await once(child, "exit"))[0] !== 0)
      throw Error(
        "Could not render the story. Check the local voice setup and visual cues in the terminal.",
      );
    if (resolve(source) === calls) packageCalls(json, dir);
    console.log("Saved", dir);
    return dir;
  }
  const first = await render(original);
  const browser = await chromium.launch({ channel: "chrome", headless });
  const ctx = await browser.newContext({ offline: true, viewport: null });
  let busy = false;
  async function open(dir, project, index) {
    const url = pathToFileURL(join(dir, "StorySmith.html")).href;
    const p = await ctx.newPage();
    p.on("close", () => {
      if (!ctx.pages().length) void browser.close();
    });
    p.on("download", async (file) => {
      try {
        fs.mkdirSync(downloads, { recursive: true });
        const target = join(
          fs.mkdtempSync(join(downloads, "StorySmith-")),
          basename(file.suggestedFilename()),
        );
        await file.saveAs(target);
        console.log("Downloaded", target);
      } catch {
        await p
          .evaluate(() =>
            alert("Could not save your file. Check Downloads permissions."),
          )
          .catch(() => {});
      }
    });
    await p.exposeBinding("renderNarration", async ({ frame }, words) => {
      if (frame !== p.mainFrame() || frame.url() !== url || busy)
        throw Error("Use one studio recording at a time.");
      const draft = revise(project, words);
      const changed = words.findIndex((w, j) => w !== project.beats[j].spoken);
      if (changed < 0) throw Error("The recording already matches.");
      busy = true;
      try {
        await open(await render(draft), draft, changed);
      } finally {
        busy = false;
      }
    });
    await p.goto(url);
    if (index !== undefined) {
      const start = read(join(dir, "timing.json"))[index].start;
      await p.bringToFront();
      await p.evaluate((at) => {
        const film = document.getElementById("film");
        film.currentTime = at;
        document.getElementById("meta").textContent =
          "Revised draft · Check the timing from your first edit";
        film.play().catch(() => {});
      }, start);
    }
    return p;
  }
  try {
    return { browser, page: await open(first, original), first };
  } catch (e) {
    await browser.close();
    throw e;
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await studio({ source: process.argv[2], art: process.argv[3] });
