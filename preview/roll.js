// Rolls from place to place in one long picture, instead of cutting.
// It moves in the silence before a sentence and stands still while somebody talks.
for (const name in long.files)
  long.files[name] = Object.assign(new Image(), { src: long.files[name] });
const surface = (w) => new OffscreenCanvas(w, 1080).getContext("2d");
const [sheet, view] = [surface(1922), surface(1920)];
const ease = (v) => v * v * v * (v * (v * 6 - 15) + 10);
const part = (t, from, takes) => Math.min(1, Math.max(0, (t - from) / takes));

// When the picture leaves for a cut whose sentence is heard at `said`, and how long it rolls.
function journey({ cut, said }) {
  const n = board.indexOf(cut);
  if (!n) return { cut, last: cut, from: -9, takes: 1 };
  const last = board[n - 1];
  const far = Math.abs(cut.x - last.x);
  const takes = far && Math.min(8, 2.2 + far / 1900);
  const from = Math.max(said - cut.quiet, said + 1 - takes);
  return { cut, last, from, takes };
}

// The picture as it is from a cut on. Whole pixels go on the sheet and the rest
// when it is laid down, so a slow roll is smooth and shows no seams.
const state = (cut) =>
  long.states.findLast((s) => s.cut <= board.indexOf(cut) + 1);
function strip({ tiles }, x) {
  view.clearRect(0, 0, 1920, 1080);
  long.layers.forEach((pace, n) => {
    const whole = Math.floor(x * pace);
    sheet.clearRect(0, 0, 1922, 1080);
    tiles[n].forEach((name, i) => {
      const at = i * 1920 - whole;
      if (at > -1920 && at < 1922) sheet.drawImage(long.files[name], at, 0);
    });
    view.drawImage(sheet.canvas, whole - x * pace, 0);
  });
  return view.canvas;
}

function rollTo(c, beat, clock, t) {
  const stops = cutsIn(beat, clock).map(journey);
  // The next scene's first picture may be on its way before the scene begins.
  const next = board[board.indexOf(stops.at(-1).cut) + 1];
  if (next) stops.push(journey({ cut: next, said: clock.seconds + 0.35 }));
  const n = Math.max(
    0,
    stops.findLastIndex((stop) => t >= stop.from),
  );
  const { cut, last, from } = stops[n];
  const leaves = stops[n + 1]?.from ?? clock.seconds + 4;
  const takes = Math.min(stops[n].takes, Math.max(0, leaves - from));
  const there = from + takes;
  const x =
    last.x + (cut.x - last.x) * (takes ? ease(part(t, from, takes)) : 1);

  // A very slow push in while it stands still, and out again before it moves on.
  const stay = leaves - there;
  const push = stay > 0 ? Math.sin(Math.PI * part(t, there, stay)) ** 2 : 0;
  const zoom = 1 + 0.0025 * Math.min(12, stay) * push;

  c.save();
  c.scale(2 / 3, 2 / 3);
  c.translate(960 - 960 * zoom, 540 - 540 * zoom);
  c.scale(zoom, zoom);
  c.imageSmoothingQuality = "high";
  c.drawImage(strip(state(last), x), 0, 0);
  // What has changed here since last time appears as it arrives.
  const fresh = state(cut) === state(last) ? 0 : part(t, there - 0.5, 2.5);
  if (fresh) {
    c.globalAlpha = fresh;
    c.drawImage(strip(state(cut), x), 0, 0);
  }
  c.restore();
}
