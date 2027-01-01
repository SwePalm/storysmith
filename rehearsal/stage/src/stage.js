// What happens in the room, worked out from the story alone: its pictures on the screen, the presenter's eyes, and where the cameras are.
// drawScene, and board and journey when there is a storyboard, come from the playback. So the pictures and their timing are the same there and here.
const { beats, clock, lead } = window.TALK;
const ease = (v) => ((v = Math.min(1, Math.max(0, v))), v * v * (3 - 2 * v));
const begins = (i) => lead + clock[i].start;

export const load = async () => {
  if (typeof board !== "undefined")
    await Promise.all(board.map((cut) => cut.img.decode()));
  if (typeof long !== "undefined")
    await Promise.all(Object.values(long.files).map((f) => f.decode()));
};

export function screen(ctx, t, duration) {
  const i = Math.max(
    0,
    clock.findLastIndex((_, k) => t >= begins(k)),
  );
  const here = Math.min(clock[i].seconds, Math.max(0, t - begins(i)));
  ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
  drawScene(ctx, beats[i], clock[i], here);
  // The screen is dark before the first picture and after the last.
  const lit = ease((t - 0.7) / 1.3) * (1 - ease((t - duration + 2.2) / 1.6));
  ctx.fillStyle = `rgba(0,0,0,${1 - lit})`;
  ctx.fillRect(0, 0, 1280, 720);
}

// When each new picture starts to arrive, and when it has settled.
const arrivals = beats.flatMap((beat, i) => {
  const at = begins(i);
  if (typeof board === "undefined") return [{ from: at, there: at }];
  return cutsIn(beat, clock[i]).map(({ cut, said, from }, k) => {
    if (typeof long === "undefined")
      return { from: at + from, there: at + from, opens: !k };
    const roll = journey({ cut, said });
    return {
      from: at + roll.from,
      there: at + roll.from + roll.takes,
      opens: !k,
    };
  });
});
arrivals[0] = { from: 0.7, there: 2, opens: true };

// A picture that opens a scene arrives in the silence. The presenter turns to it with the room,
// and is back with the people before the next sentence. The others get no more than a glance.
// The last sentence of the talk belongs to the people. The look at the picture waits until it is said.
const final = clock.at(-1).lines.at(-1);
const said = begins(clock.length - 1) + final.at;
export const glances = arrivals.slice(1).flatMap((a, i) => {
  if (a.from - arrivals[i].from < 5 && !a.opens) return [];
  return [
    [
      a.from > said - 1 ? said + final.duration + 0.3 : a.from + 0.25,
      a.opens ? Math.min(3.2, Math.max(1.3, a.there - a.from - 0.3)) : 0.8,
    ],
  ];
});

// The presenter and the picture together most of the time. Closer for the words once everybody has seen the picture,
// the whole room at the start, at the end and when something takes its time, and once what it looks like from up there.
export function cuts(cue) {
  const last = cue.sentences.at(-1);
  const end = last.end + 1;
  const turn = ["close", "behind", "close", "faces"];
  const out = [[0, "wide"]];
  let n = 0;
  arrivals.forEach((now, i) => {
    const next = arrivals[i + 1]?.from ?? end;
    if (i)
      out.push([now.from - 0.25, now.there - now.from > 6 ? "wide" : "both"]);
    const after = (t) =>
      cue.sentences.find((s) => s.start - 0.3 >= t && next - s.start > 2.4);
    if (!i) out.push([after(now.there + 1.5)?.start - 0.3 || 4, "both"]);
    const s = after(now.there + (i ? 2.2 : 5.5));
    if (s) out.push([s.start - 0.3, s === last ? "close" : turn[n++ % 4]]);
  });
  out.push([end, "wide"]);
  return out;
}
