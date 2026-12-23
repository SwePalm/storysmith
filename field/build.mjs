import fs from "node:fs";
import { resolve } from "node:path";
import { loadFilm } from "./film.mjs";
const paths = process.argv.slice(2);
if (!paths.length) throw Error("Pass one or more story.json paths");
const read = (f) => fs.readFileSync(f, "utf8");
const films = paths.map(loadFilm);
const probe = process.env.LISTEN_PROBE?.trim();
let template = read("field/room.html");
if (probe) {
  template =
    template
      .slice(0, template.indexOf("<script>"))
      .replace("<!--RESET-->", '<button id="reset">Start fresh</button>')
      .replace("Listening room</h1>", "First impressions</h1>") +
    "<script>const films=/*FILMS*/, probe=" +
    JSON.stringify(probe).replaceAll("<", "\\u003c") +
    ";\n" +
    read("field/trial.js") +
    "</script></html>";
}
const file = resolve(process.env.LISTEN_OUT || "build/Listening-room.html");
fs.writeFileSync(
  file,
  template.replace("/*FILMS*/", () =>
    JSON.stringify(films).replaceAll("<", "\\u003c"),
  ),
);
console.log(file);
