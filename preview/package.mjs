import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
const [source, dir, manifest] = process.argv.slice(2);
const read = (f) => fs.readFileSync(f, "utf8");
const delivery = manifest ? JSON.parse(read(manifest)) : null;
const movie = dir + "/" + (delivery?.film || "preview.mp4");
const project = JSON.parse(read(source)),
  timing = JSON.parse(
    read(dir + (delivery ? "/chapters.json" : "/timing.json")),
  );
if (
  !delivery &&
  !project.beats.every(
    (b, i) =>
      timing[i].lines.map((l) => l.text).join(" ") ===
      b.spoken.trim().replace(/\s+/g, " "),
  )
)
  throw Error("Stale narration");
const key = createHash("sha256").update(JSON.stringify(project)).digest("hex");
// Choose a frame early enough to avoid revealing the punchline.
const thumbs = timing.map(({ start, seconds }) =>
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-ss",
    String(start + seconds * 0.39),
    "-i",
    movie,
    "-frames:v",
    "1",
    "-vf",
    "scale=272:-2",
    "-f",
    "image2pipe",
    "-c:v",
    "mjpeg",
    "pipe:1",
  ]).toString("base64"),
);
if (thumbs.some((x) => !x)) throw Error("Missing scene thumbnail");
let template = read("preview/player.html");
if (delivery) {
  const { embedded } = await import("../delivery/library.mjs");
  const { check } =
    await import("../skills/story-architecture/scripts/check.mjs");
  check(project);
  if (
    timing.length !== project.beats.length ||
    timing.some((t, j) => t.id !== project.beats[j].id)
  )
    throw Error("Chapter mismatch");
  delivery.images = {};
  const names = new Set([delivery.cover]);
  for (const b of project.beats) {
    for (const [name] of delivery.slides[b.id])
      if (name !== delivery.stat?.image) names.add(name);
  }
  for (const name of names) {
    const img = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-i",
        dir + "/frames/" + name + ".png",
        "-frames:v",
        "1",
        "-q:v",
        "2",
        "-f",
        "image2pipe",
        "-c:v",
        "mjpeg",
        "pipe:1",
      ],
      { maxBuffer: 8000000 },
    );
    delivery.images[name] = "data:image/jpeg;base64," + img.toString("base64");
  }
  template = template
    .replace("<!--DELIVER-->", '<button class="go" id="share">Deliver</button>')
    .replace("</style>", () => read("delivery/panel.css") + "</style>")
    .replace(
      "<script>",
      () => read("delivery/panel.html") + embedded + "<script>",
    )
    .replace(
      "/*DELIVERY*/",
      () =>
        "const delivery=" +
        JSON.stringify(delivery).replaceAll("<", "\\u003c") +
        ";\n" +
        read("delivery/deck.js") +
        "\n" +
        read("delivery/panel.js"),
    )
    .replace("Story preview", "Production")
    .replace("Story preview", "Watch film")
    .replace("Story-preview.mp4", delivery.film)
    .replace("Save preview", "Save film")
    .replace("Draft · Local synthetic voice", delivery.label ?? "Film · Gemini narration")
    .replace("The preview is muted", "The film is muted")
    .replace(
      "<!--IMPORT-->",
      '<label>Import speaking notes <input id="importWords" type="file" accept=".json"></label>',
    );
}
const html = template
  .replace(
    "/*REHEARSAL*/",
    () => read("rehearsal/coach.js") + "\n" + read("rehearsal/session.js"),
  )
  .replace("/*DATA*/", () =>
    JSON.stringify({
      project,
      timing,
      key,
      thumbs,
      deliveryInfo: delivery?.name,
    }).replaceAll("<", "\\u003c"),
  )
  .replace("FILM_DATA", () => fs.readFileSync(movie).toString("base64"));
fs.writeFileSync(dir + "/StorySmith.html", html);
