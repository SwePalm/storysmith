// Shows which planned silences a speaker held, and lets them hear a hurried one
// again in their own voice with the silence put back.
//   node take.mjs story.json take.(m4a|mp3|wav|webm|mp4) page.html [board.json]
// Words are recognised on this computer. Nothing is sent anywhere.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// People leave about a second between two passages anyway, so less isn't a plan.
const PLANNED = 1.5;
const HEAR = 16000;
const PLAY = 48000;
const NUMBERS =
  "0 zero 1 one 2 two 3 three 4 four 5 five 6 six 7 seven 8 eight 9 nine 10 ten 11 eleven 12 twelve 15 fifteen 20 twenty 30 thirty 90 ninety".split(
    " ",
  );
const digits = new Map();
for (let i = 0; i < NUMBERS.length; i += 2)
  digits.set(NUMBERS[i], NUMBERS[i + 1]);

export const words = (text) =>
  (
    text
      .toLowerCase()
      .replaceAll("’", "'")
      .match(/[\p{L}\p{M}\p{N}']+/gu) || []
  )
    .filter((w) => w.replaceAll("'", ""))
    .map((w) => digits.get(w) || w);
const sentences = (text) =>
  text
    .trim()
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?”])\s+/)
    .filter((s) => words(s).length);

function load(file, rate) {
  const args = `-vn -ar ${rate} -ac 1 -f f32le -`.split(" ");
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, ...args], {
    maxBuffer: 2 ** 31 - 1,
  });
  return new Float32Array(new Uint8Array(raw).buffer);
}

// Quiet stretches, judged against this recording's own room and own voice.
export function silences(a) {
  const hop = 160;
  const e = [];
  for (let i = 0; i + hop <= a.length; i += hop) {
    let sum = 0;
    for (let j = i; j < i + hop; j++) sum += a[j] * a[j];
    e.push(10 * Math.log10(sum / hop + 1e-9));
  }
  const level = e.map((x, i) => ((e[i - 1] ?? 0) + x + (e[i + 1] ?? 0)) / 3);
  const sorted = [...level].sort((x, y) => x - y);
  const at = (p) => sorted[Math.round(p * (sorted.length - 1))];
  const limit = at(0.03) + Math.max(6, 0.33 * (at(0.9) - at(0.03)));
  const found = [];
  for (let i = 0; i < level.length; i++) {
    if (level[i] >= limit) continue;
    const from = i;
    while (i < level.length && level[i] < limit) i++;
    const start = (from * hop) / HEAR,
      end = (i * hop) / HEAR,
      last = found.at(-1);
    // a click or a chair doesn't end a silence
    if (last && start - last[1] < 0.06) last[1] = end;
    else found.push([start, end]);
  }
  return found.filter(([start, end]) => end - start >= 0.12);
}

// Every recognised word with the time it was said.
function hear(file, quiet, from = 0) {
  const model =
    process.env.WHISPER_MODEL ||
    path.join(
      os.homedir(),
      ".cache/hyperframes/whisper/models/ggml-small.en.bin",
    );
  const size = path
    .basename(model)
    .replace(/^ggml-|(-q\w+)?\.bin$/g, "")
    .replace("large-v", "large.v")
    .replace("-turbo", ".turbo");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "storysmith-"));
  try {
    const wav = path.join(tmp, "take.wav");
    const pcm = `-ss ${from} -vn -ar ${HEAR} -ac 1`.split(" ");
    execFileSync("ffmpeg", ["-v", "error", "-i", file, ...pcm, wav]);
    const language = process.env.STORY_LANGUAGE || "en";
    execFileSync(
      "whisper-cli",
      ["-m", model, "-l", language, "-f", wav, "-ojf", "-of", wav].concat([
        "-np",
        "-nfa",
        "-dtw",
        size,
      ]),
      { stdio: "ignore" },
    );
    const out = [];
    for (const { tokens } of JSON.parse(fs.readFileSync(wav + ".json", "utf8"))
      .transcription)
      for (const { text, t_dtw = -1, offsets } of tokens) {
        if (text.startsWith("[_")) continue;
        const at = from + (t_dtw >= 0 ? t_dtw / 100 : offsets.from / 1000);
        if (text.startsWith(" ") || !out.length) out.push([text.trim(), at]);
        else out.at(-1)[0] += text;
      }
    const said = out.flatMap(([text, at]) => words(text).map((w) => [w, at]));
    // The recogniser sometimes loses its place and gives a long row of words the
    // same time. Listen again from the quiet before it. If there's none, those
    // words count as not heard.
    const lost = said.findIndex(([, at], i) => said[i + 5]?.[1] === at);
    if (lost < 0) return said;
    const again = quiet.findLast(([, end]) => end < said[lost][1])?.[0];
    if (again > from + 1)
      return said
        .filter(([, at], i) => i < lost && at < again)
        .concat(hear(file, quiet, again));
    return said.filter(
      ([, at], i) => said[i - 1]?.[1] !== at && said[i + 1]?.[1] !== at,
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// Which word of the script is which word of the take. Longest shared runs first.
export function match(script, said) {
  const where = new Map();
  said.forEach((w, j) => where.set(w, [...(where.get(w) || []), j]));
  const same = new Map();
  const queue = [[0, script.length, 0, said.length]];
  while (queue.length) {
    const [a0, a1, b0, b1] = queue.pop();
    let a = a0,
      b = b0,
      size = 0,
      runs = new Map();
    for (let i = a0; i < a1; i++) {
      const next = new Map();
      for (const j of where.get(script[i]) || []) {
        if (j < b0 || j >= b1) continue;
        const n = (runs.get(j - 1) || 0) + 1;
        next.set(j, n);
        if (n > size) [a, b, size] = [i - n + 1, j - n + 1, n];
      }
      runs = next;
    }
    if (!size) continue;
    // one short word on its own could be any of them
    if (size > 1 || script[a].length > 4)
      for (let k = 0; k < size; k++) same.set(a + k, b + k);
    queue.push([a0, a, b0, b], [a + size, a1, b + size, b1]);
  }
  return same;
}

// The planned silences in a take. Without `held`, the words round it had changed
// too much to say which silence was meant. Then nothing is claimed.
export function find(beats, said, quiet) {
  const script = [];
  const ends = beats.map((b) => script.push(...words(b.spoken)) - 1);
  const same = match(
    script,
    said.map(([w]) => w),
  );
  const near = (from, step) => {
    for (let i = from, n = 0; n < 5 && script[i]; i += step, n++)
      if (same.has(i)) return i;
  };
  const parts = beats.slice(0, -1).map(({ id, pause }, i) => {
    const part = { id, pause };
    const before = near(ends[i], -1),
      after = near(ends[i] + 1, 1);
    if (before === undefined || after === undefined) return part;
    // a few words of their own are fine, a new passage isn't
    if (same.get(after) - same.get(before) - (after - before) > 8) return part;
    const t0 = said[same.get(before)][1],
      t1 = said[same.get(after)][1];
    const between = quiet.filter(([s, e]) => e > t0 - 0.05 && s < t1 + 0.15);
    const [at, to] = between.reduce(
      (x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x),
      [t1, t1],
    );
    return { ...part, at, to, held: to - at };
  });
  return { parts, matched: same.size / script.length };
}

const power = (a) => a.reduce((sum, x) => sum + x * x, 0) / a.length;

// The room with nobody speaking, from this very recording.
export function room(a, quiet, rate = PLAY) {
  for (const least of [0.55, 0.35]) {
    const calm = quiet
      .filter(([s, e]) => e - s > least)
      .map(([s, e]) =>
        a.subarray(
          Math.round((s + 0.12) * rate),
          Math.round((e - 0.12) * rate),
        ),
      )
      .sort((x, y) => y.length - x.length)
      .slice(0, 6);
    if (calm.length)
      return calm.reduce((x, y) => (power(y) < power(x) ? y : x));
  }
  return new Float32Array(rate);
}

function fill(calm, length) {
  const f = Math.min(Math.floor(calm.length / 3), Math.round(0.08 * PLAY));
  const out = new Float32Array(length + f);
  for (let p = 0, turn = 0; p < length + f; p += calm.length - f, turn++) {
    const n = Math.min(calm.length, length + f - p);
    for (let i = 0; i < n; i++) {
      const edge = Math.min(1, i / f, (calm.length - 1 - i) / f);
      out[p + i] +=
        calm[turn % 2 ? calm.length - 1 - i : i] * Math.sqrt(Math.max(0, edge));
    }
  }
  return out.subarray(f >> 1, (f >> 1) + length);
}

// The same recording with the silence as long as it was planned.
export function put(a, at, to, wanted, calm, rate = PLAY) {
  const more = Math.round((wanted - (to - at)) * rate);
  if (more <= 0) return a;
  let cut = Math.round((at + (to - at) * 0.6) * rate);
  let f = Math.min(
    Math.round(0.03 * rate),
    Math.floor(((to - at) * rate) / 4) + 1,
  );
  if (to - at < 0.12) {
    // they ran straight on, so cut where the voice is lowest between the words
    const g = Math.round(0.01 * rate);
    f = Math.round(0.012 * rate);
    let low = Infinity;
    const stop = Math.min(a.length - g, (at + 0.08) * rate);
    for (let i = Math.max(g, Math.round((at - 0.3) * rate)); i < stop;) {
      const p = power(a.subarray(i - g, i + g));
      if (p < low) [low, cut] = [p, i];
      i += g >> 1;
    }
  }
  const quiet = fill(calm, more + 2 * f);
  for (let i = 0; i < f; i++) {
    const up = i / (f - 1 || 1);
    quiet[i] = quiet[i] * up + a[cut - f + i] * (1 - up);
    const j = quiet.length - f + i;
    quiet[j] = quiet[j] * (1 - up) + a[cut + i] * up;
  }
  const out = new Float32Array(cut - f + quiet.length + a.length - cut - f);
  out.set(a.subarray(0, cut - f));
  out.set(quiet, cut - f);
  out.set(a.subarray(cut + f), cut - f + quiet.length);
  return out;
}

function sound(a) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "storysmith-"));
  try {
    const file = path.join(tmp, "clip.m4a");
    const raw = `-v error -f f32le -ar ${PLAY} -ac 1 -i - -c:a aac -b:a 112k`;
    execFileSync("ffmpeg", [...raw.split(" "), file], {
      input: Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    });
    return "data:audio/mp4;base64," + fs.readFileSync(file, "base64");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// From the sentence before the silence to the sentence after it.
// It starts and stops in the nearest quiet, so that no word is cut.
function moment(a, quiet, calm, beat, next, { pause, at, to, held }) {
  const said = sentences(beat.spoken);
  let before = said.at(-1);
  if (words(before).length < 4 && said.length > 1)
    before = said.at(-2) + " " + before;
  const [after] = sentences(next.spoken);
  const n = words(before).length,
    m = words(after).length;
  const starts = quiet
    .filter(([, e]) => e < at - n * 0.21)
    .map(([s, e]) => Math.max(s + 0.03, e - 0.12));
  const start = Math.max(0, at - n * 0.62 - 1.2, starts.at(-1) ?? 0);
  const stops = quiet
    .filter(([s]) => s > to + m * 0.21)
    .map(([s, e]) => Math.min(s + 0.35, e - 0.07));
  const stop = Math.min(
    a.length / PLAY,
    to + m * 0.62 + 1.5,
    stops[0] ?? Infinity,
  );
  const clip = a.slice(Math.round(start * PLAY), Math.round(stop * PLAY));
  const f = Math.round(0.03 * PLAY);
  for (let i = 0; i < f; i++) {
    clip[i] *= i / f;
    clip[clip.length - 1 - i] *= i / f;
  }
  const out = { before, after, pause, held, at: at - start, to: to - start };
  out.said = sound(clip);
  if (held < 0.6 * pause)
    out.with = sound(put(clip, out.at, out.to, pause, calm));
  out.hurried = held < Math.max(0.5, 0.3 * pause);
  return out;
}

export function take(source, recording, board) {
  const story = JSON.parse(fs.readFileSync(source, "utf8"));
  const planned = story.beats.slice(0, -1).filter((b) => b.pause >= PLANNED);
  if (!planned.length)
    throw Error(
      `This story has no planned silence of ${PLANNED} seconds or more`,
    );
  board ||= path.join(path.dirname(path.resolve(source)), "board/board.json");
  const cuts = fs.existsSync(board)
    ? JSON.parse(fs.readFileSync(board, "utf8"))
    : [];
  const quiet = silences(load(recording, HEAR));
  const { parts, matched } = find(story.beats, hear(recording, quiet), quiet);
  if (matched < 0.4)
    throw Error("This recording doesn't follow the words of the story");
  const a = load(recording, PLAY);
  const loud = a.reduce((x, y) => Math.max(x, Math.abs(y)), 0.05);
  for (let i = 0; i < a.length; i++) a[i] *= 0.85 / loud;
  const calm = room(a, quiet);
  const moments = [];
  const unsure = [];
  parts.forEach((part, i) => {
    if (part.pause < PLANNED) return;
    if (part.held === undefined) return unsure.push(part.id);
    const [beat, next] = story.beats.slice(i, i + 2);
    const m = { id: part.id, ...moment(a, quiet, calm, beat, next, part) };
    // the picture that is on the screen when the words stop
    const cut = cuts.findLast((c) => c.beat === part.id);
    if (cut) {
      const file = path.join(path.dirname(board), cut.image);
      const small = "-vf scale=1280:-2 -frames:v 1 -q:v 4 -f mjpeg -";
      const args = ["-v", "error", "-i", file, ...small.split(" ")];
      m.picture =
        "data:image/jpeg;base64," +
        execFileSync("ffmpeg", args, { maxBuffer: 2 ** 26 }).toString("base64");
    }
    moments.push(m);
  });
  return { title: story.title, moments, unsure };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href
) {
  const [source, recording, output, board] = process.argv.slice(2);
  if (!output) throw Error("Provide story.json, a take and a new page.html");
  if (fs.existsSync(output)) throw Error("Choose a new path for the page");
  const { title, moments, unsure } = take(source, recording, board);
  for (const { id, held, pause, hurried, with: longer } of moments)
    console.log(
      `${id}: ${held.toFixed(1)} of ${pause} seconds`,
      hurried ? "(hurried)" : longer ? "(could be longer)" : "",
    );
  if (unsure.length)
    console.log("The words had changed too much at", unsure.join(", "));
  if (!moments.length) throw Error("No planned silence could be found");
  const template = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "take.html",
  );
  const data = JSON.stringify({ title, moments }).replaceAll("<", "\\u003c");
  fs.writeFileSync(
    output,
    fs.readFileSync(template, "utf8").replace("/*DATA*/ null", () => data),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Saved", output);
}
