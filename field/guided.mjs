import fs from "node:fs";
import { dirname, join } from "node:path";
import { loadFilm } from "./film.mjs";
const [path, out = "build/Guided.html"] = process.argv.slice(2);
const { intent, reading, question, options } = JSON.parse(
  fs.readFileSync(join(dirname(path), "guide.json"), "utf8"),
);
if (
  !Array.isArray(options) ||
  options.length < 2 ||
  new Set(options).size !== options.length ||
  ![intent, reading, question, ...options].every(
    (v) => typeof v === "string" && v.trim(),
  )
)
  throw Error("Provide an intention, reading, question and distinct reactions");
const { title, key, seconds, film } = loadFilm(path);
const data = JSON.stringify({
  title,
  key,
  seconds,
  film,
  intent,
  reading,
  question,
  options,
}).replaceAll("<", "\\u003c");
fs.writeFileSync(
  out,
  fs.readFileSync("field/guided.html", "utf8").replace("/*DATA*/", () => data),
);
