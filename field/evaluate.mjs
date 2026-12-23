import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { loadFilm } from "./film.mjs";
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
function requireText(v) {
  if (typeof v !== "string" || !v.trim())
    throw Error("Missing evaluation text");
  return v;
}
export function checkPlan(plan, story) {
  for (const key of [
    "intent",
    "question",
    "observation",
    "hypothesis",
    "change",
    "risk",
    "decision",
  ])
    requireText(plan[key]);
  const [first, last] = [plan.setup, plan.payoff].map((ref) => {
    const i = story.beats.findIndex((b) => b.id === ref?.id);
    if (i < 0 || !story.beats[i].spoken.includes(requireText(ref.quote)))
      throw Error("Revisit setup or payoff after editing");
    return i;
  });
  if (first >= last) throw Error("Setup must precede payoff");
}
export function report(plan, films, sessions) {
  const groups = new Map(films.map((f) => [f.key, []]));
  if (groups.size !== 2) throw Error("Choose two different cuts");
  const seen = new Set();
  for (const s of sessions) {
    if (
      s.version !== 1 ||
      s.probe !== plan.question ||
      !Array.isArray(s.entries) ||
      !s.entries.length
    )
      throw Error("Wrong trial or empty feedback");
    if (seen.has(requireText(s.session)))
      throw Error("Repeated session. Supply only the latest export from each.");
    seen.add(s.session);
    const cuts = new Set();
    for (const e of s.entries) {
      if (!groups.has(e.cut) || cuts.has(e.cut))
        throw Error("Unknown or repeated cut");
      cuts.add(e.cut);
      if (
        !Array.isArray(e.answers) ||
        e.answers.length !== 3 ||
        !e.answers.every((x) => typeof x === "string") ||
        ![0, 1, 2].includes(e.step) ||
        e.answers.slice(e.step + 1).some(Boolean) ||
        !Number.isInteger(e.playOrder) ||
        e.playOrder < 0 ||
        e.playOrder > 2
      )
        throw Error("Invalid response");
      requireText(e.answers[0]);
      groups.get(e.cut).push({ ...e, index: seen.size });
    }
  }
  const lines = [
    "# What came back?",
    "## Intended effect",
    plan.intent,
    "## Prior observation",
    plan.observation,
    "## Proposed explanation",
    plan.hypothesis,
    plan.change,
    "> " + plan.setup.quote + " → " + plan.payoff.quote,
    plan.risk,
    "## Listening evidence",
    sessions.length +
      " exported sessions. Play order describes this session only. Prior familiarity is unknown.",
    plan.question,
  ];
  for (const f of films) {
    lines.push("### " + f.title + " · " + f.key.slice(0, 10));
    const rows = groups.get(f.key);
    if (!rows.length) lines.push("No responses collected for this cut.");
    for (const e of rows) {
      lines.push(
        "**Session " +
          e.index +
          " · " +
          (e.playOrder ? "played " + e.playOrder : "playback unconfirmed") +
          "**",
      );
      e.answers.forEach((v, i) => {
        if (v.trim())
          lines.push(
            ["First impression", "After the question", "After the intention"][
              i
            ] +
              "\n\n" +
              v
                .split(/\r?\n/)
                .map((x) => "    " + x)
                .join("\n"),
          );
      });
    }
  }
  lines.push(
    "## Decision to test",
    plan.decision,
    "No automatic verdict. Record counterexamples and the next human decision separately.",
  );
  return lines.join("\n\n") + "\n";
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [file, ...paths] = process.argv.slice(2);
  const plan = read(file);
  checkPlan(plan, read(plan.revision));
  console.log(
    report(plan, [plan.baseline, plan.revision].map(loadFilm), paths.map(read)),
  );
}
