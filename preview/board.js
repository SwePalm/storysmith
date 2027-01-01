// Plays a storyboard: one finished picture per cut, shown from the sentence it belongs to.
for (const cut of board) {
  cut.img = new Image();
  cut.img.src = cut.src;
}
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// In one long picture (roll.js) a picture arrives when the roll towards it begins.
const rolls = typeof long !== "undefined" && !calm;
const leaves = (cut, said, from) =>
  from && Math.max(0, journey({ cut, said }).from);
// When each picture of a scene arrives. If the chosen line has fewer sentences,
// the pictures without one share the time that is left, so all of them are seen.
function cutsIn(beat, clock) {
  const cuts = board.filter((c) => c.beat === beat.id);
  const last = clock.lines.at(-1);
  const end = last.at + last.duration;
  let from = 0;
  return cuts.map((cut, k) => {
    if (k)
      from =
        clock.lines[cut.line - 1]?.at ??
        from + (end - from) / (cuts.length - k + 1);
    const said = from || clock.lines[0].at;
    return { cut, said, from: rolls ? leaves(cut, said, from) : from };
  });
}
function illustrate(c, beat, clock, t) {
  if (rolls) return rollTo(c, beat, clock, t);
  const cuts = cutsIn(beat, clock);
  const now = cuts.findLast((x, k) => !k || t >= x.from - 0.05);
  if (!now.cut.img.complete) return;
  // A very slow push in, so a held picture still breathes.
  const held = Math.min(12, Math.max(0, t - now.from));
  const k = calm ? 1 : 1.005 + 0.004 * held;
  c.imageSmoothingQuality = "high";
  c.drawImage(now.cut.img, 640 - 640 * k, 360 - 360 * k, 1280 * k, 720 * k);
}
