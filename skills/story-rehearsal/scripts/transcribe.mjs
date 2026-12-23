import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const [file, output] = process.argv.slice(2);
if (!file || !output)
  throw Error("Provide a take and a new transcript.json path");
if (fs.existsSync(output)) throw Error("Choose a new transcript path");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "storysmith-"));
try {
  const wav = path.join(tmp, "take.wav");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-i",
    path.resolve(file),
    "-vn",
    "-ar",
    "16000",
    "-ac",
    "1",
    wav,
  ]);
  const model =
    process.env.WHISPER_MODEL ||
    path.join(
      os.homedir(),
      ".cache/hyperframes/whisper/models/ggml-small.en.bin",
    );
  execFileSync(
    "whisper-cli",
    [
      "-m",
      model,
      "-l",
      process.env.STORY_LANGUAGE || "en",
      "-f",
      wav,
      "-oj",
      "-of",
      wav,
      "-np",
      "-ng",
    ],
    { stdio: "ignore" },
  );
  const duration = Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      wav,
    ]),
  );
  const segments = JSON.parse(fs.readFileSync(wav + ".json"))
    .transcription.map(({ offsets, text }) => ({
      start: offsets.from / 1000,
      end: Math.min(duration, offsets.to / 1000),
      text: text.trim(),
    }))
    .filter((x) => x.end > x.start);
  fs.writeFileSync(
    output,
    JSON.stringify({ file: path.basename(file), segments }, null, 2),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Saved", segments.length, "segments in", output);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
