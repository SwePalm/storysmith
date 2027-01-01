// The room: twelve chairs round an oak table, a screen on a felt wall, tall windows over a town.
import {
  THREE,
  V,
  C,
  lerp,
  rnd,
  add,
  box,
  canvasTex,
  woodTex,
  RoundedBoxGeometry,
} from "../../../../../production/kit/kit.js";
import { hand } from "../../../../../production/kit/poses.js";
import { room, mat, grain, rep, mirrored, inst, slab } from "../build.js";
import { glossy } from "../../light.js";
import { ROOM, SCREEN, TABLE } from "./look.js";

const X0 = -3.5,
  X1 = 3.5,
  Z0 = -3.05,
  Z1 = 6.7,
  TOP = 2.85,
  MID = (Z0 + Z1) / 2,
  LONG = Z1 - Z0;
const metal = mat(ROOM.metal, { roughness: 0.45, metalness: 0.5 }),
  oakTex = woodTex(ROOM.oak[0], ROOM.oak[1], 4),
  oak = mat("#ffffff", { map: oakTex, roughness: 0.5 }),
  plaster = mat(ROOM.plaster, {
    roughness: 0.95,
    bumpMap: rep(grain, 6, 3),
    bumpScale: 0.6,
  }),
  glow = (color, k) =>
    new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k) });
// something far away: drawn sharp, then blurred once
const far = (g, w, h, px, draw) => {
  const c = Object.assign(document.createElement("canvas"), {
    width: w,
    height: h,
  });
  draw(c.getContext("2d"));
  g.filter = `blur(${px}px)`;
  g.drawImage(c, 0, 0);
  g.filter = "none";
};
const wall = (w, h, d, p, m) => mirrored(add(room, box(w, h, d, 0.004), m, p));

// ---------- floor and ceiling ----------
{
  const weave = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        const v = 90 + rnd() * 90;
        g.fillStyle = `rgba(${v},${v},${v},.55)`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 3 + rnd() * 5);
      }
    }),
    tint = canvasTex(
      512,
      512,
      (g, w, h) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const v = 225 + rnd() * 30;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4);
          }
      },
      true,
    );
  add(
    room,
    new THREE.PlaneGeometry(X1 - X0, LONG),
    mat(ROOM.carpet, {
      roughness: 1,
      map: rep(tint, 3.5, 4.9),
      bumpMap: rep(weave, 7, 9.7),
      bumpScale: 2,
    }),
    [0, 0, MID],
    [-Math.PI / 2, 0, 0],
    false,
  );
  // white ceiling, two long lights with felt between them
  add(
    room,
    box(X1 - X0 + 0.4, 0.2, LONG + 0.4, 0.01),
    mat("#d8d3ca", { roughness: 1 }),
    [0, TOP + 0.1, MID],
  );
  inst(
    box(0.05, 0.2, LONG - 1.3, 0.008),
    mat("#b9b2a6", { roughness: 1 }),
    Array.from({ length: 13 }, (_, i) => ({
      p: [TABLE.x - 0.96 + i * 0.16, TOP - 0.1, MID + 0.35],
    })),
  );
  for (const s of [-1, 1]) {
    mirrored(
      add(room, box(0.09, 0.06, LONG - 1.3, 0.01), metal, [
        TABLE.x + s * 1.25,
        TOP - 0.03,
        MID + 0.35,
      ]),
    );
    mirrored(
      add(
        room,
        new THREE.PlaneGeometry(0.065, LONG - 1.34),
        glow("#ffe3bd", 2.6),
        [TABLE.x + s * 1.25, TOP - 0.061, MID + 0.35],
        [Math.PI / 2, 0, 0],
        false,
      ),
    );
  }
}

// ---------- the wall with the screen ----------
{
  wall(
    X1 - X0,
    TOP,
    0.1,
    [0, TOP / 2, Z0 - 0.05],
    mat("#5d5345", { roughness: 1 }),
  );
  // ribbed felt: narrow strips with a shadow between them
  const n = 88,
    w = (X1 - X0) / n;
  const strips = inst(
    box(w - 0.016, TOP, 0.035, 0.009),
    mat("#ffffff", {
      roughness: 1,
      bumpMap: rep(grain, 1, 12),
      bumpScale: 1.4,
    }),
    Array.from({ length: n }, (_, i) => ({
      p: [X0 + (i + 0.5) * w, TOP / 2, Z0 + 0.017],
      c: C(ROOM.felt[0]).lerp(C(ROOM.felt[1]), rnd() * 0.5),
    })),
  );
  mirrored(strips);
  const { w: sw, h: sh, x, y, z } = SCREEN,
    b = 0.018;
  for (const [a, c, px, py] of [
    [sw + 2 * b, b, x, y - b / 2],
    [sw + 2 * b, b, x, y + sh + b / 2],
    [b, sh, x - sw / 2 - b / 2, y + sh / 2],
    [b, sh, x + sw / 2 + b / 2, y + sh / 2],
  ])
    mirrored(add(room, box(a, c, 0.05, 0.004), metal, [px, py, z - 0.015]));
  add(room, box(sw, sh, 0.03, 0.004), metal, [x, y + sh / 2, z - 0.03]);
  // a low oak cupboard under it
  const top = 0.52;
  mirrored(
    add(room, box(3.3, top - 0.12, 0.42, 0.012), oak, [
      x,
      0.12 + (top - 0.12) / 2,
      Z0 + 0.25,
    ]),
  );
  for (let i = 1; i < 4; i++)
    add(
      room,
      box(0.006, top - 0.16, 0.01, 0.002),
      metal,
      [x - 1.65 + i * 0.825, 0.32, Z0 + 0.458],
      null,
      false,
    );
  add(room, box(3.1, 0.12, 0.34, 0.01), metal, [x, 0.06, Z0 + 0.22]);
  // books and a bowl on it
  const spines = ["#b9552f", "#e4d9c4", "#31505a", "#c9973f", "#5c6b52"];
  spines.forEach((c, i) =>
    add(
      room,
      box(0.26 - 0.015 * i, 0.028, 0.19, 0.004),
      mat(c, { roughness: 0.7 }),
      [x - 1.3, top + 0.014 + i * 0.029, Z0 + 0.25],
      [0, 0.1 * (rnd() - 0.5), 0],
    ),
  );
}

// ---------- the windows ----------
{
  const view = canvasTex(
    2048,
    1024,
    (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#a9c8e4");
      sky.addColorStop(1, "#f3ead9");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      far(g, w, h, 14, (g) => {
        for (let i = 0; i < 16; i++) {
          g.fillStyle = "rgba(255,252,246,.5)";
          g.beginPath();
          g.ellipse(
            rnd() * w,
            h * (0.08 + 0.34 * rnd()),
            90 + rnd() * 190,
            12 + rnd() * 22,
            0,
            0,
            7,
          );
          g.fill();
        }
      });
      // a town in the haze, three rows deep
      for (const [y, c, lit, tall, n] of [
        [0.56, "#c3c8c9", "#d8d6cf", 130, 20],
        [0.64, "#aeb0aa", "#cfc4b0", 150, 16],
        [0.74, "#a08672", "#d9bf9b", 170, 12],
      ]) {
        far(g, w, h, y < 0.6 ? 6 : 4, (g) => {
          for (let i = 0; i < n; i++) {
            const bw = (w / n) * (0.7 + 0.7 * rnd()),
              x = (i / n) * w + rnd() * 20,
              th = tall * (0.5 + 0.9 * rnd()),
              col = C(c).lerp(C(lit), rnd());
            g.fillStyle = "#" + col.getHexString();
            g.fillRect(x, y * h - th, bw, h);
            g.fillStyle = "rgba(70,84,96,.28)";
            for (let k = 0; k < bw / 20 - 1; k++)
              for (let m = 0; m < th / 26; m++)
                g.fillRect(x + 9 + k * 20, y * h - th + 12 + m * 26, 9, 14);
          }
        });
      }
      // trees close by
      far(g, w, h, 5, (g) => {
        for (let i = 0; i < 420; i++) {
          const x = rnd() * w,
            y = h * (0.8 + 0.2 * rnd() + 0.035 * Math.sin(x * 0.012));
          g.fillStyle = `hsl(${72 + rnd() * 38},${24 + rnd() * 18}%,${34 + rnd() * 26}%)`;
          g.beginPath();
          g.arc(x, y, 16 + rnd() * 40, 0, 7);
          g.fill();
        }
      });
    },
    true,
  );
  mirrored(
    add(
      room,
      new THREE.PlaneGeometry(46, 23),
      new THREE.MeshBasicMaterial({
        map: view,
        color: C("#ffffff").multiplyScalar(2.1),
      }),
      [12, 3.2, MID + 1],
      [0, -Math.PI / 2, 0],
      false,
    ),
  );
  const sill = 0.34,
    head = 2.62,
    n = 6,
    step = LONG / n,
    frame = mat("#2a2724", { roughness: 0.5 });
  wall(0.3, sill, LONG, [X1 + 0.15, sill / 2, MID], plaster);
  wall(
    0.3,
    TOP - head + 0.2,
    LONG,
    [X1 + 0.15, (TOP + head) / 2 + 0.1, MID],
    plaster,
  );
  mirrored(
    add(room, box(0.34, 0.035, LONG, 0.008), oak, [
      X1 + 0.1,
      sill + 0.017,
      MID,
    ]),
  );
  for (let i = 0; i <= n; i++)
    mirrored(
      add(room, box(0.12, head - sill, 0.07, 0.006), frame, [
        X1 + 0.1,
        (head + sill) / 2,
        Z0 + i * step,
      ]),
    );
  for (const y of [sill + 0.055, head - 0.02])
    mirrored(add(room, box(0.1, 0.05, LONG, 0.006), frame, [X1 + 0.1, y, MID]));
  // blinds, pulled down a little. The daylight comes through the cloth
  const drop = [0.95, 0.62, 0.5, 0.5, 0.62, 0.5];
  for (let i = 0; i < n; i++) {
    const z = Z0 + (i + 0.5) * step;
    const cloth = mat("#d9cfbf", {
      roughness: 1,
      emissive: C("#e8d8bd"),
      emissiveIntensity: 0.55,
    });
    mirrored(
      add(room, box(0.008, drop[i], step - 0.1, 0.002), cloth, [
        X1 + 0.02,
        head - drop[i] / 2,
        z,
      ]),
    );
    mirrored(
      add(room, box(0.022, 0.022, step - 0.1, 0.006), metal, [
        X1 + 0.02,
        head - drop[i],
        z,
      ]),
    );
  }
}

// ---------- the other two walls ----------
{
  wall(0.1, TOP, LONG, [X0 - 0.05, TOP / 2, MID], plaster);
  // oak to shoulder height, a print above it
  const panels = [];
  for (let i = 0; i < 8; i++)
    panels.push({
      p: [X0 + 0.012, 0.55, Z0 + (i + 0.5) * (LONG / 8)],
      r: [Math.PI / 2, 0, 0],
    });
  mirrored(inst(box(0.024, LONG / 8 - 0.008, 1.1, 0.003), oak, panels));
  mirrored(
    add(room, box(0.05, 0.025, LONG, 0.005), oak, [X0 + 0.025, 1.112, MID]),
  );
  const print = (draw) => canvasTex(512, 680, draw, true);
  const prints = [
    print((g, w, h) => {
      g.fillStyle = "#efe6d6";
      g.fillRect(0, 0, w, h);
      const shape = (c, f) => ((g.fillStyle = c), g.beginPath(), f(), g.fill());
      shape("#c8552d", () => g.arc(w * 0.62, h * 0.3, 92, 0, 7));
      shape(
        "#27474e",
        () => (g.moveTo(60, 560), g.quadraticCurveTo(190, 250, 452, 560)),
      );
      shape(
        "#dca54a",
        () => (g.moveTo(60, 600), g.quadraticCurveTo(330, 400, 452, 600)),
      );
      g.fillStyle = "#1f2b2c";
      g.fillRect(60, 600, 392, 10);
    }),
    print((g, w, h) => {
      g.fillStyle = "#e9e0d0";
      g.fillRect(0, 0, w, h);
      ["#27474e", "#7d9a8c", "#dca54a", "#c8552d"].forEach((c, i) => {
        g.strokeStyle = c;
        g.lineWidth = 42;
        g.beginPath();
        g.arc(w / 2, h * 0.72, 62 + i * 50, Math.PI, 0);
        g.stroke();
      });
    }),
  ];
  prints.forEach((map, i) => {
    const z = 1.2 + i * 1.25;
    mirrored(
      add(room, box(0.03, 1.02, 0.78, 0.006), oak, [X0 + 0.02, 1.86, z]),
    );
    add(
      room,
      new THREE.PlaneGeometry(0.72, 0.96),
      mat("#ffffff", { map, roughness: 0.6 }),
      [X0 + 0.037, 1.86, z],
      [0, Math.PI / 2, 0],
      false,
    );
  });
  // behind everybody: a glass wall, and the office on the other side of it
  const office = canvasTex(
    1024,
    512,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "#cbbca5");
      q.addColorStop(0.55, "#a8937a");
      q.addColorStop(1, "#5d5148");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      far(g, w, h, 9, (g) => {
        for (let i = 0; i < 9; i++) {
          g.fillStyle = "#fff3da";
          g.fillRect(40 + i * 112, 70 + (i % 2) * 22, 64, 10);
        }
        for (let i = 0; i < 26; i++) {
          g.fillStyle = [
            "#3f4c4b",
            "#7a5336",
            "#2f3a40",
            "#8a6a4a",
            "#c9b48f",
            "#516257",
          ][i % 6];
          g.fillRect(
            rnd() * w,
            h * (0.5 + 0.22 * rnd()),
            30 + rnd() * 90,
            50 + rnd() * 130,
          );
        }
      });
    },
    true,
  );
  add(
    room,
    new THREE.PlaneGeometry(10, 4.4),
    new THREE.MeshBasicMaterial({
      map: office,
      color: C("#ffffff").multiplyScalar(0.55),
    }),
    [0, 1.5, Z1 + 2],
    [0, Math.PI, 0],
    false,
  );
  const posts = 6,
    step = (X1 - X0) / posts;
  for (let i = 0; i <= posts; i++)
    add(room, box(0.06, TOP, 0.08, 0.006), oak, [X0 + i * step, TOP / 2, Z1]);
  for (const y of [0.05, 2.25, TOP - 0.04])
    add(room, box(X1 - X0, 0.08, 0.08, 0.006), oak, [0, y, Z1]);
  // frosted to sitting height
  add(
    room,
    new THREE.PlaneGeometry(X1 - X0, 1.1),
    mat("#cfc9bd", {
      roughness: 1,
      emissive: C("#a89a86"),
      emissiveIntensity: 0.25,
    }),
    [0, 0.6, Z1 + 0.01],
    [0, Math.PI, 0],
    false,
  );
}

// ---------- a plant by the window ----------
{
  const at = [2.95, 0, -2.45],
    leaf = (len, wide) => {
      const g = new THREE.PlaneGeometry(1, 1, 8, 12),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * 2,
          v = p.getY(i) + 0.5,
          w = Math.sin(Math.PI * Math.pow(v, 0.75)) * wide;
        p.setXYZ(
          i,
          u * w,
          v * len,
          Math.abs(u) * 0.25 * w - 0.42 * len * v * v,
        );
      }
      g.computeVertexNormals();
      return g;
    },
    green = ["#3f6b45", "#527c4c", "#2f5a41"].map(
      (c) =>
        new THREE.MeshPhysicalMaterial({
          color: C(c),
          roughness: 0.42,
          side: THREE.DoubleSide,
          clearcoat: 0.25,
          clearcoatRoughness: 0.4,
        }),
    ),
    bark = mat("#5a4230", { roughness: 0.9 });
  mirrored(
    add(
      room,
      new THREE.CylinderGeometry(0.2, 0.155, 0.4, 40),
      mat("#c9bda9", { roughness: 0.7 }),
      [at[0], 0.2, at[2]],
    ),
  );
  add(room, new THREE.CylinderGeometry(0.185, 0.185, 0.01, 30), bark, [
    at[0],
    0.385,
    at[2],
  ]);
  for (let s = 0; s < 3; s++) {
    const a = s * 2.1 + 0.4,
      tall = [1.25, 0.95, 0.75][s],
      pts = [0, 0.35, 0.7, 1].map((u) =>
        V(
          at[0] + Math.cos(a) * 0.17 * u * u,
          0.38 + tall * u,
          at[2] + Math.sin(a) * 0.17 * u * u,
        ),
      ),
      curve = new THREE.CatmullRomCurve3(pts);
    mirrored(add(room, new THREE.TubeGeometry(curve, 16, 0.013, 8), bark));
    const n = 9 - s;
    for (let i = 0; i < n; i++) {
      const u = 0.28 + (0.72 * i) / (n - 1),
        g = leaf(0.24 + 0.1 * rnd(), 0.07 + 0.02 * rnd()),
        m = mirrored(add(room, g, green[(i + s) % 3]));
      m.position.copy(curve.getPoint(u));
      m.rotation.set(
        lerp(1.25, 0.45, u) + 0.25 * (rnd() - 0.5),
        i * 2.4 + s,
        0,
        "YXZ",
      );
    }
  }
}

// ---------- the table ----------
const half = (z) =>
  TABLE.w / 2 - 0.11 * Math.pow((z - TABLE.z) / (TABLE.l / 2), 2); // a boat: wider in the middle
{
  const { x, z, l, h } = TABLE,
    s = new THREE.Shape(),
    N = 40,
    r = 0.12,
    e = l / 2;
  const side = (k) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const v = lerp(-e + r, e - r, i / N);
      return [k * half(z + v), v];
    });
  const right = side(1),
    left = side(-1).reverse();
  s.moveTo(...right[0]);
  right.forEach((p) => s.lineTo(...p));
  s.quadraticCurveTo(right.at(-1)[0], e, right.at(-1)[0] - r, e);
  s.lineTo(left[0][0] + r, e);
  s.quadraticCurveTo(left[0][0], e, ...left[0]);
  left.forEach((p) => s.lineTo(...p));
  s.quadraticCurveTo(left.at(-1)[0], -e, left.at(-1)[0] + r, -e);
  s.lineTo(right[0][0] - r, -e);
  s.quadraticCurveTo(right[0][0], -e, ...right[0]);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getY(i) * 0.42, uv.getX(i) * 0.62 + 0.5);
  add(
    room,
    g,
    glossy(
      mat("#ffffff", {
        map: woodTex(ROOM.oak[0], ROOM.oak[1], 5),
        roughness: 0.42,
        bumpMap: rep(grain, 2, 2),
        bumpScale: 0.15,
      }),
      1.1,
    ),
    [x, h - 0.008, z],
  );
  for (const k of [-1, 1]) {
    add(room, box(0.62, 0.66, 0.07, 0.01), metal, [x, 0.36, z + k * 1.45]);
    add(room, box(0.95, 0.03, 0.4, 0.01), metal, [x, 0.015, z + k * 1.45]);
  }
  add(room, box(0.1, 0.06, 2.9, 0.01), metal, [x, 0.62, z]);
  // the lid over the cables
  add(
    room,
    box(0.13, 0.006, 0.6, 0.002),
    mat("#2c2b2a", { roughness: 0.5, metalness: 0.4 }),
    [x, h + 0.002, z],
  );
}

// ---------- the chairs, and what people brought ----------
const FRONT = [-0.5, -2.7]; // between the presenter and the picture
export const SEATS = [];
const seat = (x, z, base) => {
  const to = Math.atan2(FRONT[0] - x, z - FRONT[1]),
    turn = lerp(base, to, 0.52);
  // which way the table is, and how far
  const n = [Math.sin(base), -Math.cos(base)];
  const local = (out, along) => {
    // a place on the table in front of this chair, as the person in it sees it: x to their left, z forwards
    const wx = n[0] * out - n[1] * along,
      wz = n[1] * out + n[0] * along,
      f = [Math.sin(turn), -Math.cos(turn)];
    return [wx * f[1] - wz * f[0], wx * f[0] + wz * f[1]];
  };
  SEATS.push({
    r: 0,
    i: SEATS.length,
    x,
    y: 0,
    z,
    turn,
    base,
    n,
    // hands that rest on the table. The kit's people are bigger than life: k makes them fit
    hands(way, k) {
      const y = (TABLE.h + 0.035) / k,
        at = (out, along) => {
          const [a, b] = local(out, along);
          return [a / k, b / k + 0.1 / k];
        },
        near = base > 0 ? -1 : 1, // the hand on the side of the table
        on = (s, out, along, o) => {
          const [hx, hz] = at(out, along);
          return hand(hx, y, hz, s, "fist", {
            to: "flat",
            u: 0.72,
            in: -0.5,
            palm: 0.15,
            up: -0.6,
            ...o,
          });
        },
        clasp = (s) => on(s, 0.5 + 0.02 * s, 0.045 * s, { u: 0.45, in: -0.9 }),
        lap = (s) =>
          hand(0.2 * s, 1.33, 0.56, s, "flat", {
            to: "fist",
            u: 0.4,
            in: -0.5,
            pitch: -0.2,
            up: -1.2,
          });
      const both = base
        ? [1, -1].map((s) =>
            on(s, 0.52, s * near > 0 ? 0.16 * near * -1 : -0.02, {}),
          )
        : [1, -1].map((s) => on(s, 0.5, -0.12 * s, {}));
      const one = [1, -1].map((s) =>
        s === near ? on(s, 0.52, 0, {}) : lap(s),
      );
      return [both, [clasp(1), clasp(-1)], one, both, [lap(1), lap(-1)]][way];
    },
  });
};
for (let i = 0; i < 5; i++) {
  const z = -0.3 + i * 0.86;
  seat(TABLE.x - half(z) - 0.44, z, Math.PI / 2);
  seat(TABLE.x + half(z) + 0.44, z, -Math.PI / 2);
}
for (const k of [-1, 1])
  seat(TABLE.x + k * 0.37, TABLE.z + TABLE.l / 2 + 0.44, 0);
{
  const leather = new THREE.MeshPhysicalMaterial({
      color: C(ROOM.chairs[0]),
      roughness: 0.55,
      bumpMap: rep(grain, 3, 3),
      bumpScale: 0.8,
      sheen: 0.3,
      sheenColor: C(ROOM.chairs[1]),
    }),
    // a piece of a chair, placed as if it faced the screen
    part = (x, y, z, rx = 0, ry = 0) =>
      SEATS.map((s) => {
        const c = Math.cos(-s.turn),
          q = Math.sin(-s.turn);
        return {
          p: [s.x + x * c + z * q, y, s.z - x * q + z * c],
          r: [0, -s.turn + ry, 0],
          tilt: rx,
        };
      });
  const back = slab(0.5, 0.5, 0.07, 0.07, 0.3);
  back.rotateX(0.16);
  const pad = slab(0.5, 0.1, 0.48, 0, 0.3);
  pad.rotateX(0.05);
  for (const m of [
    inst(back, leather, part(0, 0.74, 0.29)),
    inst(pad, leather, part(0, 0.405, 0)),
    inst(box(0.05, 0.36, 0.02, 0.008), metal, part(0, 0.52, 0.325)),
    inst(box(0.05, 0.02, 0.3, 0.008), metal, part(0, 0.345, 0.18)),
    inst(
      new THREE.CylinderGeometry(0.03, 0.03, 0.3, 16),
      metal,
      part(0, 0.2, 0),
    ),
  ])
    mirrored(m);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.785;
    inst(
      box(0.04, 0.03, 0.32, 0.01),
      metal,
      part(Math.sin(a) * 0.16, 0.05, Math.cos(a) * 0.16, 0, a),
    );
  }

  // things on the table. out: from the chair towards the middle of the table, along: to their right
  const y = TABLE.h,
    spot = (s, out, along) => [
      s.x + s.n[0] * out - s.n[1] * along,
      y,
      s.z + s.n[1] * out + s.n[0] * along,
    ],
    put = (g, m, p, dy, r = 0) =>
      mirrored(add(room, g, m, [p[0], p[1] + dy, p[2]], [0, r, 0])),
    china = mat("#e9e4da", { roughness: 0.3 }),
    coffee = mat("#2a170d", { roughness: 0.25 }),
    paper = mat("#ece7dc", { roughness: 0.9 }),
    silver = mat("#8d9093", { roughness: 0.38, metalness: 0.6 }),
    glass = new THREE.MeshPhysicalMaterial({
      color: C("#dfeaea"),
      roughness: 0.06,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      clearcoat: 1,
    }),
    cup = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.024, 0],
        [0.033, 0.02],
        [0.039, 0.062],
        [0.0365, 0.062],
        [0.031, 0.022],
        [0, 0.008],
      ].map((p) => new THREE.Vector2(...p)),
      36,
    ),
    tumbler = new THREE.CylinderGeometry(0.034, 0.029, 0.1, 30, 1, true),
    covers = ["#2f4a4d", "#a84b2b", "#1f2226", "#c2953f", "#5c4a66"];
  SEATS.forEach((s, i) => {
    const r = -s.base;
    if (i % 3 !== 1) {
      // a cup of coffee
      const p = spot(s, 0.62, 0.27);
      put(new THREE.CylinderGeometry(0.066, 0.045, 0.01, 36), china, p, 0.006);
      put(cup, china, p, 0.011);
      put(
        new THREE.CircleGeometry(0.034, 24).rotateX(-Math.PI / 2),
        coffee,
        p,
        0.062,
      );
      add(room, new THREE.TorusGeometry(0.017, 0.0045, 8, 20), china, [
        p[0] + 0.044,
        p[1] + 0.043,
        p[2],
      ]);
    } else {
      const p = spot(s, 0.66, 0.24);
      put(tumbler, glass, p, 0.052).castShadow = false;
      put(
        new THREE.CylinderGeometry(0.031, 0.028, 0.06, 30),
        glass,
        p,
        0.033,
      ).castShadow = false;
    }
    if (i % 4 === 2) {
      // a laptop
      const p = spot(s, 0.7, -0.08);
      put(box(0.31, 0.012, 0.215, 0.005), silver, p, 0.007, r);
      const lid = new THREE.Group();
      room.add(lid);
      lid.position.set(...spot(s, 0.8, -0.08)).setY(y + 0.014);
      lid.rotation.y = r;
      const m = mirrored(
        add(
          lid,
          box(0.31, 0.008, 0.21, 0.004),
          silver,
          [0, 0.1, -0.031],
          [1.27, 0, 0],
        ),
      );
      m.castShadow = true;
      add(
        m,
        box(0.29, 0.002, 0.185, 0.001),
        mat("#14171b", { roughness: 0.3 }),
        [0, 0.0045, 0],
      );
    } else {
      // a notebook and a pen
      const p = spot(s, 0.66, -0.06),
        a = r + 0.3 * (rnd() - 0.5),
        open = i % 2;
      if (open) {
        for (const k of [-1, 1])
          put(
            box(0.145, 0.01, 0.205, 0.004),
            paper,
            [
              p[0] + Math.cos(a) * 0.0735 * k,
              p[1],
              p[2] - Math.sin(a) * 0.0735 * k,
            ],
            0.006,
            a,
          );
      } else
        put(
          box(0.15, 0.014, 0.21, 0.004),
          mat(covers[i % 5], { roughness: 0.6 }),
          p,
          0.008,
          a,
        );
      const pen = new THREE.CylinderGeometry(0.0042, 0.0042, 0.14, 10).rotateZ(
        Math.PI / 2,
      );
      put(
        pen,
        mat(covers[(i + 2) % 5], { roughness: 0.4 }),
        [p[0], p[1], p[2]],
        open ? 0.016 : 0.02,
        a + 0.9,
      );
    }
  });
  // two bottles of water in the middle
  for (const z of [0.55, 2.75]) {
    const bottle = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.04, 0],
        [0.042, 0.02],
        [0.042, 0.16],
        [0.017, 0.225],
        [0.017, 0.26],
      ].map((p) => new THREE.Vector2(...p)),
      36,
    );
    put(
      bottle,
      new THREE.MeshPhysicalMaterial({
        color: C("#3f6a58"),
        roughness: 0.1,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        clearcoat: 1,
      }),
      [TABLE.x - 0.02, y, z],
      0.001,
    );
    put(
      new THREE.CylinderGeometry(0.019, 0.019, 0.022, 20),
      metal,
      [TABLE.x - 0.02, y, z],
      0.268,
    );
  }
}
