import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const lines = JSON.parse(read("launch/script.json")).beats.map((b) =>
  b.spoken.replaceAll("Story Smith", "StorySmith"),
);
const start = read("launch/start.html")
  .replace("SCRIPT_TEXT", () =>
    JSON.stringify(lines.join("\n\n")).replaceAll("<", "\\u003c"),
  )
  .replace("INTRO_DATA", () =>
    fs.readFileSync("demo/Three-calls.mp4").toString("base64"),
  );
const studio = read("build/calls/StorySmith.html").replace(
  "</html>",
  () => start + "</html>",
);
fs.writeFileSync("demo/Three-calls.html", studio);
fs.writeFileSync(
  "launch/transcript.md",
  "# Three calls\n\n" + lines.join("\n\n") + "\n",
);
