// The talk as sound, for a walk or the drive there.
//   npm run listen -- projects/my-talk/story.json
// listen.m4a      the whole talk, one chapter per beat
// take-turns.m4a  a second voice gives a cue, then every other beat is the
//                 speaker's to say. After that the same thing the other way round.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { check } from "../skills/story-architecture/scripts/check.mjs";

const RATE = 24000;
const source = resolve(process.argv[2] || "launch/calls/story.json");
const story = JSON.parse(fs.readFileSync(source, "utf8"));
check(story);
const dir = resolve("build", basename(dirname(source)), "listen");
fs.mkdirSync(dir, { recursive: true });

function run(command, args, env) {
  const { status } = spawnSync(command, args, {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, ...env },
  });
  if (status !== 0) throw Error(command + " failed");
}

// Everything one voice says, cut into one piece of sound for each beat.
function speak(name, voice, beats, more) {
  const to = join(dir, name);
  fs.mkdirSync(to, { recursive: true });
  const file = join(to, "lines.json");
  fs.writeFileSync(file, JSON.stringify({ ...more, beats }));
  const packages = "--python 3.12 --with soundfile --with kokoro-onnx";
  run(
    "uv",
    ["run", "-q", ...packages.split(" "), "preview/voice.py", file, to],
    { STORY_VOICE: voice, VOICE_CACHE: resolve("build/voice-cache") },
  );
  const sound = fs.readFileSync(join(to, "track.wav"));
  const pcm = sound.subarray(sound.indexOf("data") + 8);
  const at = (seconds) => Math.round(seconds * RATE) * 2;
  return JSON.parse(fs.readFileSync(join(to, "timing.json"), "utf8")).map(
    ({ start, seconds }) => pcm.subarray(at(start), at(start + seconds)),
  );
}
const silence = (seconds) => Buffer.alloc(Math.round(seconds * RATE) * 2);
const seconds = (sound) => sound.length / 2 / RATE;

// parts: [chapter, ...sound]
function save(name, title, parts) {
  const plain = (text) => text.replace(/[=;#\\\n]/g, "\\$&");
  let meta = `;FFMETADATA1\ntitle=${plain(title)}\nartist=StorySmith\n`;
  let at = 0;
  for (const [chapter, ...sound] of parts) {
    const end = at + Math.round(seconds(Buffer.concat(sound)) * 1000);
    meta += `[CHAPTER]\nTIMEBASE=1/1000\nSTART=${at}\nEND=${end}\ntitle=${plain(chapter)}\n`;
    at = end;
  }
  const raw = join(dir, "sound.pcm"),
    marks = join(dir, "chapters.txt"),
    output = join(dir, name);
  fs.writeFileSync(raw, Buffer.concat(parts.flatMap(([, ...s]) => s)));
  fs.writeFileSync(marks, meta);
  const input = `-y -v error -f s16le -ar ${RATE} -ac 1 -i`.split(" ");
  const settings =
    "-map 0:a -map_metadata 1 -map_chapters 1 -af loudnorm=I=-17:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 112k -movflags +faststart";
  run("ffmpeg", [...input, raw, "-i", marks, ...settings.split(" "), output]);
  fs.rmSync(raw);
  fs.rmSync(marks);
  const length = Math.round(at / 1000);
  console.log(
    output,
    `${Math.floor(length / 60)}:${String(length % 60).padStart(2, "0")}`,
  );
}

const main = process.env.STORY_VOICE || "af_heart";
const { beats, title, previewSpeed, previewGap } = story;
const talk = speak("talk", main, beats, { previewSpeed, previewGap });
save(
  "listen.m4a",
  title,
  beats.map((beat, i) => [beat.cue, talk[i]]),
);

const line = (spoken) => ({ id: "line", spoken, pause: 0.3 });
const other = main === "am_michael" ? "af_heart" : "am_michael";
const [hello, swap, ...cues] = speak(
  "cues",
  other,
  [
    "We take turns. When you hear a cue in this voice, the next part is yours.",
    "Now the other way round. You start.",
    ...beats.map((beat) => beat.cue),
  ].map(line),
  { previewSpeed: 0.95 },
);
// A little longer than the voice needs, since the speaker has to remember it.
const turns = (yours) =>
  beats.map((beat, i) =>
    i % 2 === yours
      ? ["You: " + beat.cue, cues[i], silence(seconds(talk[i]) * 1.12 + 1)]
      : [beat.cue, talk[i]],
  );
save("take-turns.m4a", title + " (take turns)", [
  ["How it works", hello],
  ...turns(1),
  ["The other way round", swap],
  ...turns(0),
]);
