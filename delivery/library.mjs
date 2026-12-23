import { readFile } from "node:fs/promises";
const read = (path) => readFile(path, "utf8");
const library = (await read("node_modules/pptxgenjs/dist/pptxgen.bundle.js"))
  .split("//# sourceMappingURL=")[0]
  .replace(/<\/script/gi, "<\\/script");
const notices = [
  await read("node_modules/pptxgenjs/LICENSE"),
  (await read("node_modules/jszip/LICENSE.markdown")).split("GPL version 3")[0],
];
// Hide host module loaders so JSZip always uses its browser entry point.
export const embedded = `<script>
/* ${notices.map((s) => s.trim()).join("\n\n")} */
const PptxGenJS = (function(module, exports, define){
${library}
return PptxGenJS;
})();
</script>`;
