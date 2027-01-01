// Puts the room, the people and the story together. window.grab(t) draws one moment.
import {
  renderer,
  W,
  H,
  V,
  C,
  clamp,
  lerp,
  rad,
} from "../../../production/kit/kit.js";
import {
  ctx,
  readScreen,
  average,
  lamps,
  sky,
  wash,
  render,
  pixels,
} from "./light.js";
import { cue } from "./cue.js";
import { room, sconces } from "./set.js";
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
const ANGLES = {
  wide: () => ({
    at: [0.55, 1.85, 10.7],
    to: [0.13, 1.99, -4.7],
    fov: 27.4,
    focus: 13.6,
    lens: 0.012,
  }),
  // the presenter and the whole picture together, from the front seats
  both: () => ({
    at: [-0.7, 1.4, 4.9],
    to: [-0.98, 2.24, -4.7],
    fov: 36,
    focus: 7,
    lens: 0.006,
  }),
  close: (t) => {
    const p = near(t);
    return {
      at: [-6.1, 1.62, 6.6],
      to: [p.x + 0.46, 1.27, p.z],
      fov: 10.6,
      focus: Math.hypot(-6.1 - p.x, 6.6 - p.z),
      lens: 0.03,
    };
  },
  // from the stage, beside the speaker: the people the talk is for
  faces: () => ({
    at: [-1.2, 1.42, -1.3],
    to: [0.9, 0.2, 5.2],
    fov: 27,
    focus: 4.6,
    lens: 0.022,
  }),
  // over the speaker's shoulder, out at the room
  behind: (t) => {
    const p = near(t);
    return {
      at: [p.x - 1.15, 1.75, p.z - 2.1],
      to: [p.x + 1.5, 0.75, p.z + 4.4],
      fov: 38,
      focus: 2.4,
      lens: 0.012,
    };
  },
};
const FLOORY = -0.2;
const CUTS = story.cuts(cue);
const angleAt = (t) => CUTS.findLast((c) => c[0] <= t + 1e-6)[1];

// ---------- the light ----------
const COLORS = {
  key: "#ffe0b8", // the warm lamp on the speaker. It follows them
  rim: "#cfe0ff", // from behind and above, through the haze
  fill: "#93a9cc", // the little light that is everywhere
  wall: "#ffc58a", // along the timber behind the screen
  house: "#ffbd7e", // the lamps on the side wall
  audience: "#8fb2e8", // on hair and shoulders in the seats
  faces: "#ffd9b4", // on the front rows when a camera looks at them
};
// The screen is the strongest light. The lamps leave it room.
const LEVELS = { key: 0.95, wall: 0.45, house: 0.55, audience: 0.85 };
const WASH = { wall: 0.5 * LEVELS.wall, house: 1.15 * LEVELS.house };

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
function light(t, looking) {
  const p = near(t),
    { key, rim, seats, rows, soft, low } = lamps,
    set = (l, at, to, angle, edge, level, color, beam) => {
      Object.assign(l.userData, { level, beam });
      l.userData.at.set(...at);
      l.userData.to.set(...to);
      l.angle = rad(angle);
      l.penumbra = edge;
      l.color.copy(C(color));
    };
  set(
    key,
    [-5.2, 5.3, 7.6],
    [p.x, 0.75, p.z],
    8.6,
    0.5,
    330 * LEVELS.key,
    COLORS.key,
    0.12,
  );
  set(
    rim,
    [p.x - 0.75, 6.4, -4.35],
    [p.x + 0.05, 0.55, p.z],
    13,
    0.6,
    120,
    COLORS.rim,
    1,
  );
  // the lamps can't be as bright on a face as a face is to somebody standing there, so the camera that looks at them gets help
  const out = looking === "faces" || looking === "behind",
    level = LEVELS.audience * (out ? 1.25 : 1),
    color = out ? COLORS.faces : COLORS.audience;
  set(
    seats,
    [1.4, 6.1, -3.1],
    [0, FLOORY, 4.9],
    33,
    0.8,
    280 * level,
    color,
    0,
  );
  set(
    rows,
    [0.4, 6.4, 1.2],
    [0, FLOORY, 11.2],
    38,
    0.9,
    (out ? 60 : 160) * level,
    color,
    0,
  );
  // two small footlights at the edge of the stage, so that chins and eyes never go black
  const foot = C(COLORS.key).lerp(C("#c4d4f4"), 0.35);
  set(
    soft,
    [p.x + 1.3, 0.12, 0.6],
    [p.x, 1.25, p.z],
    24,
    1,
    8 * LEVELS.key,
    foot,
    0,
  );
  set(
    low,
    [p.x - 0.8, 0.12, 0.5],
    [p.x, 1.25, p.z],
    24,
    1,
    3 * LEVELS.key,
    foot,
    0,
  );
  sky.color.copy(C(COLORS.fill));
  sky.groundColor.copy(C(COLORS.fill)).lerp(C("#5a3a22"), 0.7);
  sky.intensity = 0.055;
  room.parent.environmentIntensity = 0.01;
  wash.list.forEach((w, i) => {
    const c = C(COLORS[w.group]);
    wash.uC.value[i].set(c.r, c.g, c.b).multiplyScalar(w.level * WASH[w.group]);
  });
  for (const m of sconces)
    m.color.copy(C(COLORS.house)).multiplyScalar(2.2 * LEVELS.house);
  const f = C("#0a0d14").multiplyScalar(0.35);
  return {
    screen: 1,
    spill: 1.4, // how much light the screen throws into the room
    haze: 1,
    sheen: {
      house: C(COLORS.house)
        .lerp(C("#8fa4c8"), 0.6)
        .multiplyScalar(0.012 * LEVELS.house),
      pool: C(COLORS.key).multiplyScalar(0.014 * LEVELS.key),
      x: p.x,
    },
    fog: [f.r, f.g, f.b],
  };
}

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
    r = light(t, which),
    shot = ANGLES[which](t);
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
