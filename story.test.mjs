import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { check, rehearse } from "./skills/story-architecture/scripts/check.mjs";
const read = (path) => fs.readFileSync(path, "utf8");
const sample = () => JSON.parse(read("launch/calls/story.json"));
test("Three calls is a valid rehearsal draft", () => {
  const s = sample();
  assert(check(s) <= s.targetSeconds);
  assert(!s.approved);
  assert(rehearse(s).includes("Nora"));
});
test("reject broken references and invalid timing", () => {
  for (const mutate of [
    (s) => s.beats.reverse(),
    (s) => (s.beats[0].sources = ["unknown"]),
    (s) => (s.choice = "missing"),
    (s) => (s.beats[1].id = s.beats[0].id),
    (s) => (s.beats[0].pause = -1),
  ]) {
    const s = sample();
    mutate(s);
    assert.throws(() => check(s));
  }
});
test("independent evidence may move, shared directions appear once", () => {
  const s = sample();
  s.beats[1].dependsOn = [];
  s.beats[1].visual = s.beats[0].visual;
  s.beats[1].chapter = s.beats[0].chapter;
  [s.beats[0], s.beats[1]] = [s.beats[1], s.beats[0]];
  const md = rehearse(s);
  assert.equal(md.split(s.beats[0].visual).length, 2);
  assert.equal(md.split("### " + s.beats[0].chapter).length, 2);
});

import { coach } from "./skills/story-architecture/scripts/coach.mjs";
test("coach ties the challenge to actual words and preserves the chosen route", () => {
  const s = sample(),
    b = s.beats[1];
  const r = {
    pivot: b.id,
    quote: b.spoken,
    objection: "Who pays?",
    response: "Name the cost.",
    craft: "Wait.",
    switch: "Use a demo if available.",
    question: "Who decides?",
  };
  const md = coach(s, r);
  assert(md.includes("Recommended · " + s.choice));
  for (const x of s.routes) assert(md.includes(x.tradeoff));
  assert(md.includes(r.objection));
  assert.throws(
    () => coach(s, { ...r, quote: "invented passage" }),
    /changed or moved/,
  );
  assert.throws(() => coach(s, { ...r, objection: "  " }), /objection/);
  b.spoken = "Rewritten.";
  assert.throws(() => coach(s, r), /changed or moved/);
});

import { recall } from "./skills/storysmith/memory/recall.mjs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("recall isolates corrections, supports retirement and forgets deleted records", (t) => {
  const root = fs.mkdtempSync(join(tmpdir(), "storysmith-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = join(root, "projects", "one");
  fs.mkdirSync(dir, { recursive: true });
  const item = {
    id: "local",
    kind: "decision",
    origin: "Speaker correction",
    use: "Private example",
    principle: "Keep local",
    avoid: "Sharing",
  };
  const file = join(dir, "memory.json");
  const save = (rows) => fs.writeFileSync(file, JSON.stringify(rows));
  save([item]);
  const personal = join(root, "projects", "speaker.json");
  fs.writeFileSync(
    personal,
    JSON.stringify([{ ...item, kind: "preference", id: "style" }]),
  );
  assert(recall(root, "one").some((x) => x.scope === "project"));
  for (const id of [undefined, "two"]) {
    const rows = recall(root, id);
    assert(rows.some((x) => x.id === "style"));
    assert(!rows.some((x) => x.scope === "project"));
  }
  assert.throws(() => recall(root, "../one"));
  save([{ ...item, status: "retired" }]);
  assert(!recall(root, "one").some((x) => x.id === "local"));
  assert(recall(root, "one", true).some((x) => x.id === "local"));
  save([]);
  assert(!recall(root, "one", true).some((x) => x.id === "local"));
  save([item, item]);
  assert.throws(() => recall(root, "one"), /duplicate/);
  save([{ ...item, avoid: "" }]);
  assert.throws(() => recall(root, "one"), /Invalid/);
});

test("explanation is optional and requires a complete, grounded comparison", () => {
  const older = sample();
  delete older.why;
  check(older);
  for (const mutate of [
    (s) => (s.why = null),
    (s) => (s.why.original.beat = "missing"),
    (s) => (s.why.alternative.beat = "missing"),
    (s) => (s.why.alternative.line = " "),
    (s) => delete s.why.limit,
  ]) {
    const s = sample();
    mutate(s);
    assert.throws(() => check(s), /why/);
  }
});

test("offered lines need a label and must differ from the original and each other", () => {
  const plain = sample();
  for (const b of plain.beats) delete b.options;
  check(plain);
  for (const mutate of [
    (b) => (b.options = []),
    (b) => delete b.options[0].label,
    (b) => (b.options[0].spoken = " "),
    (b) => (b.options[0].spoken = b.spoken + " "),
    (b) => (b.options[1].spoken = b.options[0].spoken),
    (b) =>
      (b.options = [1, 2, 3, 4].map((n) => ({
        label: "Way " + n,
        spoken: "Line " + n,
      }))),
  ]) {
    const s = sample();
    mutate(s.beats[0]);
    assert.throws(() => check(s), /option/i);
  }
});

import { find, put, silences } from "./skills/story-rehearsal/scripts/take.mjs";
const parts = [
  { id: "ask", spoken: "They look down the aisle. Who is it?", pause: 4 },
  { id: "pick", spoken: "If you’ve got 2, pick one.", pause: 0 },
  { id: "end", spoken: "Then give them the hour back.", pause: 3 },
];
// One word every half second, with extra quiet after the given words.
const speech = (text, after = {}) => {
  let at = 0;
  const said = [],
    quiet = [];
  text.split(" ").forEach((word, i) => {
    said.push([word, at]);
    at += 0.5;
    if (after[i]) {
      quiet.push([at - 0.1, at - 0.1 + after[i]]);
      at += after[i];
    }
  });
  return [said, quiet];
};
test("a planned silence is found between its own words", () => {
  const line =
    "they look down the aisle who is it if you've got two pick one then give them the hour back";
  const held = (text, after) =>
    find(parts, ...speech(text, after)).parts[0].held;
  assert(Math.abs(held(line, { 7: 3 }) - 3) < 0.01);
  // a long silence somewhere else isn't this one
  assert.equal(held(line, { 4: 3 }), 0);
  assert.equal(held(line), 0);
  // a few words of their own are fine
  const own = line.replace("who is it", "so who is it then");
  assert(Math.abs(held(own, { 9: 2 }) - 2) < 0.01);
  // a new passage isn't, so nothing is claimed
  const passage = " and here is something that nobody had written down before";
  assert.equal(held(line.replace("it if", "it" + passage + " if")), undefined);
  assert.equal(held("a completely different talk about boats"), undefined);
});

test("putting a silence back adds exactly what was missing", () => {
  const rate = 16000;
  const voice = (seconds) =>
    Float32Array.from(
      { length: seconds * rate },
      (_, i) => Math.sin(i * 0.09) * 0.3,
    );
  const calm = Float32Array.from(
    { length: rate },
    (_, i) => Math.sin(i * 1.7) * 0.001,
  );
  const a = new Float32Array(2.4 * rate);
  a.set(voice(1));
  a.set(calm.subarray(0, 0.4 * rate), rate);
  a.set(voice(1), 1.4 * rate);
  const [[from, to]] = silences(a);
  assert(Math.abs(to - from - 0.4) < 0.05);
  const longer = put(a, from, to, 3, calm, rate);
  assert(
    Math.abs(longer.length / a.length - (2.4 + 3 - to + from) / 2.4) < 0.001,
  );
  const [[start, stop]] = silences(longer);
  assert(Math.abs(stop - start - 3) < 0.05);
  assert.equal(put(a, from, to, 0.2, calm, rate), a);
});
