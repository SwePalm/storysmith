import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { check } from "./check.mjs";

function audienceNotes(room, beat) {
  if (room === undefined) return [];
  const fields = [
    "knowledge",
    "belief",
    "experience",
    "stakes",
    "trust",
    "cue",
    "inference",
    "probe",
  ];
  function requireText(obj, keys) {
    for (const k of keys)
      if (typeof obj?.[k] !== "string" || !obj[k].trim())
        throw Error("Missing audience field " + k);
  }
  requireText(room, fields);
  if (!beat.spoken.includes(room.cue))
    throw Error("Revisit the audience cue in " + beat.id);
  if (!Array.isArray(room.readings) || room.readings.length < 2)
    throw Error("Compare two listener perspectives");
  const names = new Set();
  const readings = room.readings.map((x) => {
    requireText(x, ["listener", "reaction", "choice"]);
    names.add(x.listener.trim().toLowerCase());
    return "**" + x.listener + "** — " + x.reaction + " " + x.choice;
  });
  if (names.size < 2) throw Error("Compare distinct listener perspectives");
  return [
    "## Audience hypotheses",
    ...fields
      .slice(0, 5)
      .map((k) => "**" + k[0].toUpperCase() + k.slice(1) + "** — " + room[k]),
    "## Listen for the inference",
    "> " + room.cue,
    room.inference,
    "### Imagined reactions",
    ...readings,
    "### Ask after a first listen",
    room.probe,
  ];
}
export function coach(s, r) {
  check(s);
  for (const field of [
    "pivot",
    "quote",
    "objection",
    "response",
    "craft",
    "switch",
    "question",
  ]) {
    if (typeof r?.[field] !== "string" || !r[field].trim())
      throw Error("Missing review field " + field);
  }
  const beat = s.beats.find((b) => b.id === r.pivot);
  if (!beat?.spoken.includes(r.quote))
    throw Error(
      "Revisit the critique. The quoted passage has changed or moved.",
    );
  return (
    [
      "# " + s.title + " · Private coaching notes",
      "## My read of the room",
      s.audience,
      s.before + " → " + s.after,
      s.resistance,
      s.success,
      ...audienceNotes(r.room, beat),
      "## Recommended direction",
      s.reason,
      ...[...s.routes]
        .sort((a, b) => Number(b.id === s.choice) - Number(a.id === s.choice))
        .flatMap((x) => [
          "### " +
            (x.id === s.choice ? "Recommended" : "Alternative") +
            " · " +
            x.id,
          "> " + x.opening,
          x.turn,
          x.close,
          "*" + x.tradeoff + "*",
        ]),
      r.switch,
      "## Stress test · " + beat.chapter,
      "> " + r.quote,
      "**A skeptical listener** — " + r.objection,
      r.response,
      "## Try it aloud",
      r.craft,
      "## The question that matters most",
      r.question,
    ].join("\n\n") + "\n"
  );
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [story, review, out] = process.argv.slice(2);
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  fs.writeFileSync(out, coach(read(story), read(review)), { flag: "wx" });
}
