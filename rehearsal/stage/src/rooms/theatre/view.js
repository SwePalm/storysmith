// Where the cameras stand in the theatre, and what the lamps do.
import { C } from "../../../../../production/kit/kit.js";
import { lamps, aim, sky, wash } from "../../light.js";
import { room } from "../build.js";
import { sconces } from "./room.js";

// ---------- the angles. p: where the presenter stands ----------
export const ANGLES = {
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
  close: (p) => ({
    at: [-6.1, 1.62, 6.6],
    to: [p.x + 0.46, 1.27, p.z],
    fov: 10.6,
    focus: Math.hypot(-6.1 - p.x, 6.6 - p.z),
    lens: 0.03,
  }),
  // from the stage, beside the speaker: the people the talk is for
  faces: () => ({
    at: [-1.2, 1.42, -1.3],
    to: [0.9, 0.2, 5.2],
    fov: 27,
    focus: 4.6,
    lens: 0.022,
  }),
  // over the speaker's shoulder, out at the room
  behind: (p) => ({
    at: [p.x - 1.15, 1.75, p.z - 2.1],
    to: [p.x + 1.5, 0.75, p.z + 4.4],
    fov: 38,
    focus: 2.4,
    lens: 0.012,
  }),
};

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

// looking: the angle it is seen from
export function light(p, looking) {
  const { key, rim, seats, rows, soft, low } = lamps;
  aim(
    key,
    [-5.2, 5.3, 7.6],
    [p.x, 0.75, p.z],
    8.6,
    0.5,
    330 * LEVELS.key,
    COLORS.key,
    0.12,
  );
  aim(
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
  aim(seats, [1.4, 6.1, -3.1], [0, -0.2, 4.9], 33, 0.8, 280 * level, color, 0);
  aim(
    rows,
    [0.4, 6.4, 1.2],
    [0, -0.2, 11.2],
    38,
    0.9,
    (out ? 60 : 160) * level,
    color,
    0,
  );
  // two small footlights at the edge of the stage, so that chins and eyes never go black
  const foot = C(COLORS.key).lerp(C("#c4d4f4"), 0.35);
  aim(
    soft,
    [p.x + 1.3, 0.12, 0.6],
    [p.x, 1.25, p.z],
    24,
    1,
    8 * LEVELS.key,
    foot,
    0,
  );
  aim(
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
