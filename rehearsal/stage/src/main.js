// Puts the room, the people and the story together. window.grab(t) draws one moment.
import { renderer, W, H, V, clamp, lerp } from "../../../production/kit/kit.js";
import { ctx, readScreen, average, render, pixels } from "./light.js";
import { cue } from "./cue.js";
import { ANGLES, light } from "room/view.js";
import * as speaker from "./speaker.js";
import * as audience from "./audience.js";
import * as story from "./stage.js";

const FPS = 24;
// ---------- the angles ----------
const near = (t) => {
  // the closer camera follows their mark, slowly, like an operator would
  let x = 0,
    z = 0,
    n = 0;
  for (let i = -6; i <= 6; i++) {
    const p = speaker.where(clamp(t + i * 0.22, 0, cue.duration)),
      w = 7 - Math.abs(i);
    x += p.x * w;
    z += p.z * w;
    n += w;
  }
  return V(x / n, 0, z / n);
};
const CUTS = story.cuts(cue);
const angleAt = (t) => CUTS.findLast((c) => c[0] <= t + 1e-6)[1];

// ---------- before the first frame ----------
const drawScreen = (t) => {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1920, 1080);
  story.screen(ctx, t, cue.duration);
  ctx.restore();
};
const interest = [];
const PIECES = 3;
async function start() {
  await document.fonts.ready;
  await story.load();
  audience.fill();
  // still in the long silences
  const quiet = cue.sentences.flatMap((s, i) => {
    const next = cue.sentences[i + 1]?.start ?? cue.duration;
    return next - s.end > 1.1 ? [[s.end + 0.25, next - 0.55]] : [];
  });
  speaker.rehearse(quiet, story.glances);
  // how much there is to see on the screen, for the eyes in the seats
  for (let t = 0; t < cue.duration + 1; t += 1) {
    drawScreen(Math.min(t, cue.duration));
    readScreen(false);
    interest.push(clamp((average.r + average.g + average.b) * 4));
  }
}
const seeing = (t) => {
  let a = 0,
    n = 0;
  for (let i = -3; i <= 3; i++) {
    const q = clamp(t - 0.8 + i * 0.5, 0, interest.length - 1.001),
      j = Math.floor(q);
    a += lerp(interest[j], interest[j + 1], q - j);
    n++;
  }
  return a / n;
};
function draw(t, spp, angle) {
  const last = 0.5 / FPS; // half a frame of open shutter
  const n = spp < 8 ? 1 : PIECES,
    // the middle one first: that's where they stand already
    moments = [0, -1, 1]
      .slice(0, n)
      .map((k) => clamp(t + (k / n) * last, 0, cue.duration));
  drawScreen(t);
  readScreen();
  const which = angle || angleAt(t),
    p = near(t),
    r = light(p, which),
    shot = ANGLES[which](p);
  render({
    shot,
    room: r,
    t,
    spp,
    pieces: moments.length,
    frame: Math.round(t * FPS),
    move: (k) => {
      if (k) speaker.pose(moments[k]);
      audience.watch(moments[k], speaker.where, seeing(t));
    },
  });
}
window.grab = async (t, o) => {
  speaker.pose(t);
  draw(t, o.spp, o.angle);
  const b = pixels();
  await fetch("/frame", { method: "POST", body: new Blob([b]) });
};
// several moments in one picture, each with its time and the words being said
window.sheet = async (list, { spp, angle, cols, width }) => {
  const h = Math.round((width * H) / W),
    bar = Math.round(width * 0.052),
    gap = Math.round(width * 0.014),
    c = Object.assign(document.createElement("canvas"), {
      width: cols * (width + gap) + gap,
      height: Math.ceil(list.length / cols) * (h + bar + gap) + gap,
    }),
    g = c.getContext("2d");
  g.fillStyle = "#1b1b1c";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.textBaseline = "middle";
  for (const [i, t] of list.entries()) {
    const x = gap + (i % cols) * (width + gap),
      y = gap + Math.floor(i / cols) * (h + bar + gap),
      s = cue.sentences.find((s) => t >= s.start - 0.05 && t <= s.end + 0.25),
      size = Math.round(bar * 0.5);
    speaker.pose(t);
    draw(t, spp, angle);
    g.drawImage(renderer.domElement, x, y, width, h);
    g.fillStyle = "#f2efe8";
    g.font = `600 ${size}px Helvetica, Arial, sans-serif`;
    const clock = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
    g.fillText(clock, x + 2, y + h + bar / 2);
    g.fillStyle = "#a9a59c";
    g.font = `${size}px Helvetica, Arial, sans-serif`;
    g.fillText(
      s ? s.text : "(silence)",
      x + size * 3.1,
      y + h + bar / 2,
      width - size * 3.2,
    );
  }
  await fetch("/frame", {
    method: "POST",
    body: await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92)),
  });
};
window.facts = () => ({ duration: cue.duration, steps: speaker.steps() });
start().then(
  () => (window.ready = true),
  (e) => (window.failed = String(e.stack || e)),
);
