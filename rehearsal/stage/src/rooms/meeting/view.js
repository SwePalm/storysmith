// Where the cameras stand in the meeting room, and where its light comes from.
import { C } from "../../../../../production/kit/kit.js";
import { lamps, aim, sky } from "../../light.js";
import { room } from "../build.js";
import "./room.js";

// ---------- the angles. p: where the presenter stands ----------
export const ANGLES = {
  // from the far corner: the table, the windows, the picture and everybody
  wide: () => ({
    at: [-1.75, 1.78, 6.1],
    to: [0.35, 1.22, -2.9],
    fov: 37,
    focus: 6.5,
    lens: 0.008,
  }),
  // the presenter and the whole picture together, from a chair
  both: () => ({
    at: [0.55, 1.92, 3.3],
    to: [-0.42, 1.42, -2.9],
    fov: 33,
    focus: 5.6,
    lens: 0.01,
  }),
  close: (p) => ({
    at: [0.75, 1.5, 0.5],
    to: [p.x + 0.06, 1.3, p.z],
    fov: 23,
    focus: Math.hypot(0.75 - p.x, 0.5 - p.z),
    lens: 0.02,
  }),
  // from beside the screen: the people the talk is for
  faces: () => ({
    at: [-0.1, 1.62, -2.5],
    to: [0.36, 0.98, 2.2],
    fov: 33,
    focus: 3.4,
    lens: 0.014,
  }),
  // over the presenter's shoulder, out at the room
  behind: (p) => ({
    at: [p.x + 0.5, 1.7, p.z - 1.05],
    to: [p.x + 1.5, 1.0, p.z + 3.2],
    fov: 42,
    focus: 2.4,
    lens: 0.01,
  }),
};

// ---------- the light ----------
for (const l of [lamps.key, lamps.rim, lamps.seats]) {
  // these fill the whole room from close by
  l.shadow.camera.near = 0.08;
  l.shadow.camera.far = 24;
  l.shadow.bias = -0.0015;
  l.shadow.normalBias = 0.02;
  l.userData.size = 0;
  l.shadow.radius = 3;
}
lamps.rim.shadow.camera.near = 4;
lamps.rim.shadow.mapSize.set(2048, 2048);
lamps.key.userData.spread = [
  [0, 0.95, 0],
  [0, 0, 4.2],
];
lamps.seats.userData.spread = [
  [3.1, 0, 0],
  [0, 0, 4.5],
];
export function light(p) {
  const { key, rim, seats, rows, soft, low } = lamps;
  // daylight, as wide as the windows
  aim(key, [3.42, 1.5, 1.8], [-1.2, 0.9, 1.0], 82, 1, 26, "#dfeaff", 0);
  // a low sun behind the town
  aim(rim, [11, 4.7, -6.5], [0.2, 0.7, 2.6], 24, 0.2, 1500, "#ffd9a6", 0);
  // the white ceiling
  aim(seats, [0, 2.6, 1.8], [0, 0, 1.8], 84, 1, 13, "#ffeeda", 0);
  // a little light back from the table, for the presenter's eyes
  aim(
    soft,
    [p.x + 1.7, 1.55, p.z + 2.6],
    [p.x, 1.4, p.z],
    26,
    1,
    3.5,
    "#fff0dc",
    0,
  );
  // and from the table and the floor, up at the ceiling
  aim(low, [0.3, 0.3, 2], [0.3, 2.8, 2], 86, 1, 5, "#ffe9cf", 0);
  aim(rows, [0, 1, 0], [0, 0, 0], 10, 1, 0, "#fff", 0);
  sky.color.copy(C("#dbe4ee"));
  sky.groundColor.copy(C("#a58e74"));
  sky.intensity = 0.75;
  room.parent.environmentIntensity = 0.22;
  return {
    screen: 1,
    spill: 1,
    haze: 0,
    sheen: {
      house: C("#8a98a0").multiplyScalar(0.03),
      pool: C("#000"),
      x: p.x,
    },
    fog: [0, 0, 0],
  };
}
