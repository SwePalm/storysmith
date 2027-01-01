// The speaker. Everything they do follows from the voice and from acting.js, so any moment can be drawn
// without the ones before it. What they look like is in presenters/.
import {
  THREE,
  V,
  clamp,
  lerp,
  ss,
  rad,
  EASE,
  M,
  blinkAt,
} from "../../../production/kit/kit.js";
import {
  attend,
  place,
  mixH,
  base,
  mouth,
} from "../../../production/kit/acting.js";
import { hand } from "../../../production/kit/poses.js";
import * as suit from "./presenters/suit.js";
import * as overshirt from "./presenters/overshirt.js";
import { acting } from "./acting.js";
import { cue } from "./cue.js";

const SCREEN = [0.2, 2.9, -4.7], // where they look when they look at it
  LEG = 1.55,
  TOP = 1.18 + LEG - 0.025, // the root of the neck
  ARM = 0.66;
const noise = (t, k) =>
  Math.sin(t * 0.73 + k * 2.1) * 0.5 +
  Math.sin(t * 1.31 + k * 5.3) * 0.3 +
  Math.sin(t * 2.17 + k * 1.7) * 0.2;
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const {
  K,
  S,
  wide: WIDE = 1,
} = { suit, overshirt }[window.TALK.presenter].build({ ARM });
K.S.traverse((m) => m.layers.enable(1));

// ---------- hands. x: outwards, y: from the root of the neck, z: forwards ----------
const relaxed = (s, u) => ({ to: "flat", u });
const low = (h, x = 0.3, z = -0.7) => ({ ...h, pole: V(h.s * x, -1, z) }); // the elbow hangs under the hand
// (in the kit a positive `in` turns the fingers outwards)
const POSE = {
  hang: (s) => ({
    ...hand(0.455 * WIDE * s, -1.4, 0.05, s, "fist", {
      ...relaxed(s, 0.5),
      pitch: -1.42,
      palm: 1,
    }),
    pole: V(s * 0.12, -0.1, -1),
  }),
  // one hand resting in the other, just above the waist
  clasp: (s) =>
    s > 0
      ? low(
          hand(0.075, -0.885, 0.5, 1, "fist", {
            to: "flat",
            u: 0.3,
            in: -1.1,
            palm: 0.55,
            pitch: -0.18,
          }),
          0.75,
        )
      : low(
          hand(-0.075, -0.95, 0.475, -1, "fist", {
            to: "flat",
            u: 0.45,
            in: -1.1,
            palm: 1.25,
            pitch: 0.0,
          }),
          0.75,
        ),
  // in front of the body, ready to speak
  ready: (s) =>
    low(
      hand(0.25 * s, -0.8, 0.56, s, "claw", {
        to: "flat",
        u: 0.45,
        in: -0.35,
        palm: 1.05,
        pitch: 0.1,
      }),
      0.5,
    ),
  // an open hand towards the room, palm up
  open: (s) =>
    low(
      hand(0.42 * s, -0.68, 0.72, s, "claw", {
        to: "flat",
        u: 0.6,
        in: 0.25,
        palm: 1.6,
        pitch: 0.12,
      }),
      0.35,
    ),
  wide: (s) =>
    low(
      hand(0.68 * s, -0.62, 0.58, s, "claw", {
        to: "flat",
        u: 0.65,
        in: 0.6,
        palm: 1.55,
        pitch: 0.18,
      }),
      0.35,
    ),
  // something small between finger and thumb, out beside the chest: any closer and it lands on the nose in the close view
  pinch: (s) =>
    low(
      hand(0.5 * s, -0.4, 0.74, s, "pinch", {
        in: -0.25,
        palm: 0.8,
        pitch: 0.95,
      }),
      0.3,
      -0.2,
    ),
  // flat hand towards the room
  stop: (s) =>
    low(
      hand(0.52 * s, -0.3, 0.78, s, "flat", { palm: 0, pitch: 1.35 }),
      0.35,
      -0.3,
    ),
  heart: (s) =>
    low(
      hand(0.06 * s, -0.43, 0.41, s, "flat", {
        to: "fist",
        u: 0.2,
        in: -1.2,
        palm: 1,
        pitch: 0.35,
      }),
      0.7,
    ),
  offer: (s) =>
    low(
      hand(0.2 * s, -0.56, 0.98, s, "claw", {
        to: "flat",
        u: 0.75,
        in: -0.02,
        palm: 1.85,
        pitch: 0.06,
      }),
      0.35,
    ),
};
// name: what each hand does [their left, their right]. null leaves a hand as it was
const GESTURES = {
  hang: ["hang", "hang"],
  clasp: ["clasp", "clasp"],
  ready: ["ready", "ready"],
  open: ["open", "open"],
  openLeft: ["open", "clasp"],
  openRight: ["clasp", "open"],
  wide: ["wide", "wide"],
  pinch: [null, "pinch"],
  stop: [null, "stop"],
  heart: [null, "heart"],
  offer: [null, "offer"],
};

// ---------- the plan ----------
const plan = {
  walks: [],
  hands: [[], []],
  feet: [[], []],
  turns: [],
  steps: [],
  weight: [],
  blinks: [],
};
const facing = (x, z) => THREE.MathUtils.radToDeg(Math.atan2(-x, 5 - z)) * 0.5;
const stance = (x, z, f, w = 1) => {
  // where the two feet stand: a little apart, one ahead of the other
  const a = rad(f),
    c = Math.cos(a),
    s = Math.sin(a);
  return [1, -1].map((k) => {
    const lx = k * 0.092,
      lz = (k === w ? 0.0 : 0.045) - 0.03;
    return {
      x: x + lx * c + lz * s,
      z: z - lx * s + lz * c,
      yaw: f + k * (k === w ? 8 : 17),
    };
  });
};
// quiet: [[from, to]], when nothing should move. glances: [[t, hold]], when to look at the screen
export function rehearse(quiet, glances) {
  plan.quiet = quiet;
  // marks and steps
  let [x, z] = acting.mark,
    f = facing(x, z),
    feet = stance(x, z, f);
  plan.start = { x, z, f, feet };
  let free = 0;
  for (const [at, tx, tz] of acting.walks) {
    const D = Math.hypot(tx - x, tz - z);
    if (D < 0.05) continue;
    const t0 = Math.max(at, free),
      small_ = D < 0.75,
      n = Math.max(2, Math.ceil(D / (small_ ? 0.34 : 0.46)) + 1),
      dur = small_ ? 0.56 : 0.54,
      hd = THREE.MathUtils.radToDeg(Math.atan2(tx - x, tz - z)),
      f1 = facing(tx, tz),
      mid = lerp(f, f1, 0.5),
      diff = ((hd - mid + 540) % 360) - 180,
      // a few steps sideways or back: stay open to the room. A real walk: turn into it
      yaw =
        mid +
        clamp(diff, -100, 100) *
          (Math.abs(diff) > 120 ? 0.05 : small_ ? 0.2 : 0.72),
      a = rad(yaw),
      end = stance(tx, tz, f1),
      // start with the foot on the side they're going to
      lead = (tx - x) * Math.cos(a) - (tz - z) * Math.sin(a) > 0 ? 0 : 1;
    plan.walks.push({ t0, t1: t0 + n * dur, from: [x, z], to: [tx, tz], D });
    for (let k = 1; k <= n; k++) {
      const i = (lead + k - 1) % 2,
        d = Math.min(1, k / (n - 1)),
        s = i ? -1 : 1,
        last = k >= n - 1,
        b = last
          ? end[i]
          : {
              x: lerp(x, tx, d) + s * 0.075 * Math.cos(a),
              z: lerp(z, tz, d) - s * 0.075 * Math.sin(a),
              yaw: yaw + s * 6,
            },
        s0 = t0 + (k - 1) * dur;
      plan.feet[i].push({
        t0: s0,
        t1: s0 + dur * 0.86,
        a: feet[i],
        b,
        h: small_ ? 0.035 : 0.06,
        roll: small_ ? 0.45 : 0.9,
      });
      feet = feet.slice();
      feet[i] = b;
      plan.steps.push({ t: s0 + dur * 0.8, x: b.x, soft: small_ });
    }
    const T = n * dur;
    plan.turns.push(
      [t0 - 0.12, Math.min(0.7, T * 0.5), yaw],
      [t0 + T - 0.62, 0.8, f1],
    );
    free = t0 + T + 0.1;
    [x, z, f] = [tx, tz, f1];
  }
  const busy = (t, a = 0.4, b = 0.4) =>
      plan.walks.some((w) => t > w.t0 - a && t < w.t1 + b),
    still = (t) => plan.quiet.some(([a, b]) => t > a && t < b);
  // weight goes from leg to leg every few seconds, and never in a silence
  let w = 1;
  for (let t = 5; t < cue.duration; t += 4.6 + 4 * hash(t)) {
    if (
      busy(t, 1.6, 0.6) ||
      still(t) ||
      !cue.sentences.some((s) => t > s.start && t + 1 < s.end)
    )
      continue;
    plan.weight.push([t, 1.3 + 0.5 * hash(t + 1), (w = -w)]);
  }
  // hands
  let rest = "clasp";
  acting.gestures.forEach(([t, name, hold, o = {}], j) => {
    const g = GESTURES[name],
      next = acting.gestures[j + 1]?.[0] ?? 1e9;
    g.forEach(
      (p, i) =>
        p && plan.hands[i].push({ t: t - 0.32, dur: 0.62, p, calm: o.calm }),
    );
    if (["hang", "clasp", "ready"].includes(name)) rest = name;
    else if (t + hold < next - 0.5)
      g.forEach(
        (p, i) =>
          p &&
          plan.hands[i].push({ t: t + hold, dur: 0.85, p: GESTURES[rest][i] }),
      );
  });
  // eyes: a new part of the room with each sentence and at some commas
  const spots = [
      [-2.2, 0.35, 3.4],
      [1.4, 0.4, 5.2],
      [0.6, 0.5, 6.0],
      [2.4, 0.35, 4.6],
      [-1.0, 0.45, 5.2],
      [0.4, 0.35, 3.0],
      [-3.3, 0.4, 4.6],
    ],
    auto = [[-5, spots[2]]];
  let q = 2;
  const go = (t) => {
    q = (q + 1 + Math.floor(hash(t) * (spots.length - 1))) % spots.length;
    auto.push([t, spots[q]]);
  };
  cue.sentences.forEach((s, i) => {
    go(s.start - 0.22);
    s.words.forEach((o, j) => {
      const next = s.words[j + 1];
      if (
        next &&
        /,$/.test(o.w) &&
        next.at - s.start > 1.2 &&
        s.end - next.at > 1 &&
        hash(i * 9 + j) > 0.35
      )
        go(next.at + 0.05);
      else if (
        next &&
        j &&
        o.at - auto[auto.length - 1][0] > 3 &&
        s.end - o.at > 1.2
      )
        go(o.at);
    });
  });
  // a look at the screen wins over the look that stays with the people
  const asked = glances.map(([t, d]) => [t, "screen", d]),
    [from, , stay] = acting.look,
    clash = asked.some(
      ([a, , e]) => from < a + e && from + stay > a && !(a > from + 0.6),
    ),
    forced = (clash ? asked : [acting.look, ...asked]).sort(
      (a, b) => a[0] - b[0],
    );
  plan.eyes = auto.filter(
    ([t]) => !forced.some(([a, , d]) => t > a - 0.5 && t < a + d),
  );
  forced.forEach(([t, to, d], i) => {
    const back =
        plan.eyes
          .filter((k) => k[0] < t + d && Array.isArray(k[1]) && k[2] !== 1)
          .pop() || auto[0],
      next = forced[i + 1]?.[0] ?? 1e9;
    plan.eyes.push([t, to, 1]);
    if (t + d < next - 0.3) plan.eyes.push([t + d, back[1]]);
  });
  plan.eyes.sort((a, b) => a[0] - b[0]);
  // blinks: on their own time, and with the big turns
  for (let t = 0.7; t < cue.duration; t += 1.9 + 3.2 * hash(t * 3))
    plan.blinks.push(t);
}
// ---------- one moment ----------
const footAt = (i, t) => {
  const list = plan.feet[i];
  let q = null;
  for (const s of list) if (s.t0 - 0.16 <= t) q = s;
  if (!q) return { ...plan.start.feet[i], y: 0, pitch: 0 };
  const { t0, t1, a, b, h, roll } = q,
    ground = (p) => (p > 0 ? 0.24 : -0.1) * Math.sin(p) * S;
  if (t < t0) {
    const p = roll * 0.62 * ss(t0 - 0.16, t0, t);
    return { ...a, y: ground(p), pitch: p };
  }
  if (t > t1) {
    const p = -0.26 * roll * (1 - ss(t1, t1 + 0.12, t));
    return { ...b, y: ground(p), pitch: p };
  }
  const u = (t - t0) / (t1 - t0),
    e = EASE.io(u),
    p = lerp(roll * 0.62, -0.26 * roll, ss(0.05, 0.9, u));
  return {
    x: lerp(a.x, b.x, e),
    z: lerp(a.z, b.z, e),
    yaw: lerp(a.yaw, b.yaw, e),
    y: Math.sin(Math.PI * u) * h + ground(p),
    pitch: p,
  };
};
const centre = (t) => {
  let x = 0,
    z = 0,
    n = 0;
  for (let i = -3; i <= 3; i++) {
    const w = 4 - Math.abs(i),
      a = footAt(0, t + i * 0.075),
      b = footAt(1, t + i * 0.075);
    x += ((a.x + b.x) / 2) * w;
    z += ((a.z + b.z) / 2) * w;
    n += w;
  }
  return [x / n, z / n];
};
export const where = (t) => {
  const [x, z] = centre(t);
  return V(x, 0, z);
};
const Q8 = (u) => Math.round(u * 8) / 8;
const quietAt = (t) =>
  plan.quiet.reduce(
    (m, [a, b]) => Math.max(m, ss(a - 0.5, a, t) * (1 - ss(b, b + 0.8, t))),
    0,
  );
const tone = (t) => M(t, [0.3, 0, 0], acting.face);
const breath = (t) => {
  // in before a sentence, slowly out while it lasts
  let b = 0.35 + 0.35 * Math.sin(t * 1.5);
  for (const s of cue.sentences) {
    const a = s.start - 0.5;
    if (t > a && t < s.end + 0.2)
      b = lerp(
        b,
        t < s.start ? 1 : 1 - (t - s.start) / (s.end - s.start),
        Math.min(1, (t - a) * 3, (s.end + 0.2 - t) * 4),
      );
  }
  return b;
};
export function pose(t) {
  const [x, z] = centre(t),
    f = M(t, plan.start.f, plan.turns) + 1.2 * noise(t * 0.6, 3),
    root = V(x, 0, z),
    calm = 1 - quietAt(t),
    toL = (p) =>
      p
        .sub(root)
        .applyAxisAngle(V(0, 1, 0), -rad(f))
        .divideScalar(S);
  const feet = [0, 1].map((i) => {
    const q = footAt(i, t),
      p = toL(V(q.x, q.y, q.z));
    return { x: p.x, y: p.y, z: p.z, yaw: rad(q.yaw - f), pitch: q.pitch };
  });
  const walking = plan.walks.reduce(
      (m, w) =>
        Math.max(
          m,
          ss(w.t0 - 0.2, w.t0 + 0.4, t) * (1 - ss(w.t1 - 0.5, w.t1 + 0.1, t)),
        ),
      0,
    ),
    b = breath(t),
    lv = cue.level(t),
    // the voice, smoothed: what moves the head and the hands
    push =
      [-2, -1, 0, 1, 2].reduce(
        (m, i) => m + cue.level(t - 0.06 + i * 0.05),
        0,
      ) / 5,
    slow =
      [-3, -2, -1, 0, 1, 2, 3].reduce(
        (m, i) => m + cue.level(t + i * 0.16),
        0,
      ) / 7,
    beat = (push - slow) * calm;
  // weight: on the standing foot while walking, otherwise where it was put
  const idle = M(t, 1, plan.weight),
    lift = feet.map((q) => clamp(q.y * 6)),
    wgt = lerp(idle, lift[1] - lift[0], walking);
  const tx = lerp(0.05, 0.075, walking) * wgt + 0.012 * noise(t * 0.5, 1),
    lean = 0.035 + 0.05 * slow + 0.02 * noise(t * 0.45, 2) + 0.05 * walking;
  // the hips come down when the feet are apart
  const reach = LEG * 1.0 + 0.02;
  let drop = 0;
  for (const [i, q] of feet.entries()) {
    const dx = q.x - (tx + (i ? -0.17 : 0.17)),
      dz = q.z;
    drop = Math.max(
      drop,
      (reach - Math.sqrt(Math.max(0.5, reach * reach - dx * dx - dz * dz))) *
        (1 - 0.8 * lift[i]),
    );
  }
  const top = TOP - 0.03 - drop - 0.012 * Math.abs(wgt) + 0.01 * b,
    tilt = -0.028 * wgt,
    twist = 0.05 * noise(t * 0.4, 4) + 0.05 * walking * wgt;
  // where the hands are on their way between two gestures
  const free = [0, 1].map((i) => {
    const s = i ? -1 : 1;
    let h = POSE.clasp(s),
      c = 0,
      swing = 0;
    for (const m of plan.hands[i]) {
      if (t < m.t) break;
      const u = clamp((t - m.t) / m.dur),
        e = EASE.io(u),
        goal = POSE[m.p](s);
      if (u >= 1) h = goal;
      else {
        const tips = goal.tips.map((v, j) =>
          v.map((q, k) => lerp(h.tips[j][k], q, Q8(ss(0.15, 0.9, u)))),
        );
        h = { ...mixH(h, goal, e), tips };
        // hands travel in arcs: out and a little up
        const arc = Math.sin(Math.PI * e) * 0.07;
        h.p.x += s * arc;
        h.p.y += arc * 0.5;
      }
      c = lerp(c, m.calm ? 1 : 0, e);
      swing = lerp(swing, m.p === "hang" ? 1 : 0, e);
    }
    return { h, c, swing };
  });
  // eyes and head
  const eyes = plan.eyes
    .filter((k) => k[0] <= t + 0.01 || k[0] < 0)
    .map(([a, to]) => [
      a,
      to === "screen" ? SCREEN : to,
      { turn: 0.78, dur: 0.5, lag: 0.1, dip: 0.7 },
    ]);
  K.S.position.copy(root);
  const at = attend(t, eyes, K, root, f, TOP + 0.45);
  const nod = -7 * beat + 2.2 * noise(t * 1.1, 5) * calm,
    yawH = at.yaw + 1.6 * noise(t * 0.8, 6),
    follow = clamp(at.yaw * 0.22, -14, 14); // the chest goes some of the way with the head
  // hands
  const hands = [0, 1].map((i) => {
    const { h, c, swing } = free[i],
      live = calm * (1 - 0.7 * c) * (1 - 0.8 * swing),
      up = clamp((h.p.y + 1.1) * 2.2),
      p = h.p.clone();
    // hands go with the chest, beat with the voice and never quite rest
    p.x +=
      tx +
      0.012 * noise(t * 0.9, 7 + i) * calm +
      Math.sin(twist + rad(follow)) * 0.25;
    p.y +=
      top -
      TOP +
      (0.24 * beat * up + 0.012 * noise(t * 1.1, 9 + i)) * live +
      TOP;
    p.z +=
      lean * 0.55 +
      (0.1 * beat * up + 0.012 * noise(t, 11 + i)) * live +
      swing * walking * 0.22 * (i ? 1 : -1) * (feet[1].z - feet[0].z);
    return { ...h, p, pitch: h.pitch + 0.35 * beat * live * up };
  });
  // face
  const [smile, brow, frown] = tone(t),
    open = cue.open(t),
    wide = cue.wide(t),
    talk = clamp(lv * 3);
  const bl = Math.max(at.blink, blinkAt(t, plan.blinks));
  place(
    K,
    () =>
      Object.assign(
        base({
          root,
          f,
          tp: V(tx, top, lean * 0.5),
          hp: V(
            tx + 0.25 * tx,
            top + 0.43 - Math.abs(lean) * 0.05,
            lean + 0.065 + rad(at.pitch) * 0.06,
          ),
          trot: [lean * 0.55, twist + rad(follow), tilt],
          pitch: at.pitch + nod,
          yaw: yawH,
          roll: 2.2 * noise(t * 0.55, 8) - 1.5 * wgt,
          breath: 0.007 * b,
          look: at.look,
          lid: [0.3 - 0.12 * Math.max(0, brow), 0.3 - 0.12 * Math.max(0, brow)],
          squint: 0.12 + 0.28 * Math.max(0, smile),
          pupil: 0.95,
          brow: [
            brow * 0.6 + 0.5 * Math.max(0, beat),
            brow * 0.6 + 0.4 * Math.max(0, beat),
          ],
          browA: -frown * 0.5,
          blink: bl,
          m: mouth({
            smile: smile * (1 - 0.35 * open),
            open: open * 0.42,
            w: 0.9 + 0.22 * (wide - 0.4) * talk + 0.1 * smile,
            pucker: clamp(0.5 - wide) * 0.75 * talk,
          }),
          hands,
          feet,
        }),
      ),
    0,
  );
  K.S.updateMatrixWorld(true);
}
export const steps = () => plan.steps;
