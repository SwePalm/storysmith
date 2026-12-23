import fs from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const library = fileURLToPath(new URL("./patterns.json", import.meta.url));
const kinds = {
  craft: ["pattern", "experiment"],
  speaker: ["preference", "observation", "experiment"],
  project: ["decision", "observation", "experiment"],
};
export function readLayer(path, scope) {
  if (scope !== "craft" && !fs.existsSync(path)) return [];
  const rows = JSON.parse(fs.readFileSync(path, "utf8"));
  if (!Array.isArray(rows)) throw Error("Expected memory list in " + path);
  const ids = new Set();
  return rows.map((row) => {
    if (
      !kinds[scope].includes(row?.kind) ||
      !["id", "origin", "use", "principle", "avoid"].every(
        (k) => typeof row[k] === "string" && row[k].trim(),
      ) ||
      !/^[-a-z0-9]+$/.test(row.id) ||
      ids.has(row.id) ||
      !["active", "retired", undefined].includes(row.status)
    )
      throw Error("Invalid or duplicate memory in " + path);
    ids.add(row.id);
    const { id, kind, origin, use, principle, avoid, status = "active" } = row;
    return { scope, id, kind, origin, use, principle, avoid, status };
  });
}
export function recall(root, project, all = false) {
  const base = resolve(root, "projects");
  const rows = readLayer(library, "craft");
  if (project) {
    if (!/^[a-zA-Z0-9_-]+$/.test(project))
      throw Error("Use a project folder name");
    rows.push(...readLayer(join(base, project, "memory.json"), "project"));
  }
  rows.push(...readLayer(join(base, "speaker.json"), "speaker"));
  return rows.filter((x) => all || x.status === "active");
}
if (
  process.argv[1] &&
  pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url
) {
  const args = process.argv.slice(2);
  console.log(
    JSON.stringify(
      recall(
        ".",
        args.find((a) => a !== "--all"),
        args.includes("--all"),
      ),
      null,
      2,
    ),
  );
}
