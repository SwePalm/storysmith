// Split at spoken cue phrases. Never silently omit edited copy.
function segments(text, plan) {
  const starts = plan.map(([, cue], j) =>
    j ? text.toLowerCase().indexOf(cue.toLowerCase()) : 0,
  );
  if (starts.some((n, j) => j && n <= starts[j - 1])) return null;
  return starts.map((a, j) => text.slice(a, starts[j + 1]).trim());
}
async function exportDeck() {
  const { images, cover, slides, stat, name } = delivery;
  const title = $("deckTitle").value.trim(),
    event = $("occasion").value.trim();
  if (!title || edits.some((x) => !x.trim()))
    throw Error("Fill in the title and all speaking notes first.");
  const deck = new PptxGenJS();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "StorySmith";
  deck.title = title;
  function page(image) {
    const slide = deck.addSlide();
    slide.background = { color: "0C2132" };
    if (images[image])
      slide.addImage({
        data: images[image],
        x: 0,
        y: 0,
        w: 40 / 3,
        h: 7.5,
        altText: image,
      });
    else if (image !== stat?.image) throw Error("Missing artwork " + image);
    return slide;
  }
  function text(slide, str, y, h, size, style = {}) {
    slide.addText(str, {
      x: 0.6,
      w: 12.13,
      y,
      h,
      fontFace: "Georgia",
      fontSize: size,
      color: "FFF5DE",
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
      ...style,
    });
  }
  const start = page(cover);
  start.addShape(deck.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 40 / 3,
    h: 7.5,
    line: { transparency: 100 },
    fill: { color: "051729", transparency: 38 },
  });
  text(start, title, 2.1, 2.6, 58);
  if (event) text(start, event, 4.85, 0.65, 21, { fontFace: "Arial" });
  start.addNotes("Advance to the first image when you are ready to begin.");
  let warnings = [];
  for (const [j, b] of beats.entries()) {
    const plan = slides[b.id],
      chunks = segments(edits[j], plan);
    if (!chunks) warnings.push(b.chapter);
    for (const [k, [art]] of plan.entries()) {
      const slide = page(art);
      if (art === stat?.image) {
        text(slide, stat.value, 1.15, 2.2, 133, { color: "FFD397" });
        text(slide, stat.label, 3.55, 0.9, 38);
        text(slide, stat.context, 4.78, 0.6, 21, {
          fontFace: "Arial",
          color: "C6D9E2",
        });
        text(slide, stat.source, 6.45, 0.62, 15, {
          fontFace: "Arial",
          color: "C6D9E2",
          hyperlink: { url: stat.url, color: "C6D9E2", underline: false },
        });
      }
      const spoken = chunks
        ? chunks[k]
        : k
          ? "Continue the revised script from the first slide of this scene."
          : edits[j];
      const notes = [spoken];
      if (k === plan.length - 1)
        notes.push(
          "",
          b.delivery,
          b.pause ? "Pause for " + b.pause + " seconds." : "",
        );
      if (chunks && k + 1 < plan.length)
        notes.push("", "Next image on “" + plan[k + 1][1] + "…”");
      if (art === stat?.image) notes.push("", stat.url);
      slide.addNotes(notes.join("\n"));
    }
  }
  await deck.writeFile({ fileName: name + ".pptx", compression: true });
  $("deliverStatus").textContent = warnings.length
    ? "Check slide breaks for " +
      warnings.join(", ") +
      ". All revised words are on the first slide of each affected scene."
    : "PowerPoint prepared with your current notes.";
}
