// A presenter of around forty: broad, dark curls going grey over the ears, a short beard, a green overshirt with pockets over a T-shirt.
import {
  THREE,
  V,
  C,
  clamp,
  lerp,
  ss,
  std,
  Tube,
  add,
} from "../../../../production/kit/kit.js";
import { person, comb, cap } from "../../../../production/kit/people.js";
import { tailor, turnOver, cloth, thinHair, microphone } from "../tailor.js";
const HAIR = "#1c1512";
const cutHair = (K) => {
  // short at the sides, tight curls on top
  const line = (az) => {
    const a = Math.abs(az);
    return a < 0.55
      ? 0.6 + 0.02 * Math.sin(az * 9)
      : a < 1.12
        ? lerp(0.6, 0.4, ss(0.55, 1.12, a))
        : a < 1.5
          ? lerp(0.4, -0.1, ss(1.12, 1.28, a))
          : lerp(-0.05, -0.55, ss(1.62, 2.2, a));
  };
  const m = K.mHair;
  K.mHair = m.clone();
  K.mHair.color = C("#15100e");
  cap(K, line, 1.022);
  K.mHair = m.clone();
  K.mHair.color = C("#3a322d");
  comb(K, {
    n: 5200,
    where: (d, az) =>
      d.y > line(az) + 0.012 && d.y < 0.6 && Math.abs(az) > 1.08,
    flow: (d) => V(0, -1, -0.5),
    len: 0.1,
    r: 0.013,
    lift: 0.03,
    messy: 0.5,
    steps: 8,
  });
  K.mHair = m.clone();
  K.mHair.color = C(HAIR);
  comb(K, {
    n: 2300,
    where: (d, az) => d.y > Math.max(0.5, line(az) + 0.03),
    // up and back from the forehead
    flow: (d, az, u) =>
      V(
        d.x * 0.8 + 0.4 * Math.sin(az * 7),
        0.5 - u * 0.9,
        d.z > 0.2 ? 0.25 - u * 0.9 : d.z * 0.7,
      ),
    len: 0.2,
    r: 0.021,
    lift: 0.12,
    wob: 0.045,
    freq: 13,
    messy: 0.7,
    steps: 24,
    flat: 0.9,
    shell: 0.03,
  });
  K.mHair = m.clone();
  K.mHair.color = C("#211916");
  // a beard kept so short that the mouth is always seen
  comb(K, {
    n: 5200,
    where: (d, az) => {
      const v = d.z > 0.2 ? d.y / d.z : -9,
        u = Math.abs(d.x / Math.max(0.2, d.z)),
        a = Math.abs(az);
      if (d.z < 0.04 || d.y < -0.95 || d.y > -0.2 - 0.3 * ss(1.15, 0.55, a))
        return false;
      return !(u < 0.36 && v > -0.8 && v < -0.3);
    },
    flow: (d) => V(d.x * 0.25, -1, 0.1),
    len: 0.075,
    r: 0.0125,
    lift: 0.02,
    messy: 0.5,
    steps: 8,
  });
  comb(K, {
    n: 9000,
    where: (d) => {
      if (d.z < 0.5) return false;
      const u = Math.abs(d.x / d.z),
        v = d.y / d.z;
      return (
        u < 0.36 &&
        v < -0.425 - 0.3 * u * u - 0.08 * u &&
        v > -0.49 - 0.9 * u * u - 0.05 * u
      );
    },
    flow: (d) => V(clamp(d.x * 14, -1, 1), -0.5, 0.05),
    len: 0.055,
    r: 0.01,
    lift: 0.02,
    messy: 0.3,
    steps: 8,
  });
  K.mHair = m;
};
export function build({ ARM }) {
  const S = 0.505,
    W = 1.15;
  const K = person({
    style: cutHair,
    hair: HAIR,
    hairSheen: "#7a675c",
    skin: "#9c684a",
    pink: "#8a4a38",
    lip: "#7c4236",
    iris: ["#0d0906", "#4a2c18"],
    lash: "#0f0a08",
    age: 0.35,
    jaw: 0.75,
    chin: 0.5,
    cheek: 0.55,
    lips: 1,
    noseL: 0.92,
    noseW: 1.25,
    er: 0.074,
    bk: 0.85,
    a: 0.3,
    top: "#656c72",
    trousers: "#4a4034",
    shoes: "#b9ad98",
    w: 1.04,
    head: 0.66,
    hs: 0.95,
    al: ARM,
    ar: 0.107,
    scale: S,
    cheat: 0,
  });
  thinHair(K);
  const { at, skin, wrap, patch } = tailor(K, { w: W, d: 1.12, belly: 0.05 }),
    shirt = cloth("#33584a", { sheenColor: C("#7fae98"), roughness: 0.92 }, 7),
    seam = cloth("#2a4a3e", {}, 7),
    tee = std("#656c72", { roughness: 0.9, side: THREE.DoubleSide }),
    button = std("#cdbb98", { roughness: 0.45 });
  K.torso.children[0].visible = K.torso.children[1].visible = false;
  // the T-shirt
  wrap(
    -0.012,
    -1.16,
    (y) => -0.004 + 0.012 * ss(-0.09, -0.03, y),
    () => 0,
    tee,
  );
  new Tube(40, 10, tee, K.torso).set(
    Array.from({ length: 41 }, (_, i) =>
      skin((i / 40) * Math.PI * 2, -0.016, 0),
    ),
    Array(41).fill(0.017),
  );
  // the overshirt hangs open
  const Y1 = -1.31,
    gap = (y) => 0.075 + 0.085 * ss(0, -0.5, y) + 0.05 * ss(-0.6, Y1, y),
    edge = (y) => Math.asin(clamp(gap(y) / at(y)[0], 0, 0.9)),
    off = (y, a = 0) =>
      0.032 +
      0.035 * ss(-0.75, -1.3, y) +
      0.008 * Math.sin(a * 5 + y * 3) * ss(-0.7, -1.2, y);
  wrap(0.0, Y1, off, edge, shirt);
  // the hem, with a line of stitching above it
  const ring = (y, more, r, m, n = 90) =>
    new Tube(n, 8, m, K.torso, 0.6).set(
      Array.from({ length: n + 1 }, (_, i) => {
        const a = lerp(edge(y), Math.PI * 2 - edge(y), i / n);
        return skin(a, y, off(y, a) + more);
      }),
      Array(n + 1).fill(r),
    );
  ring(Y1, 0, 0.013, shirt);
  ring(Y1 + 0.055, 0.002, 0.0035, seam);
  for (const s of [-1, 1]) {
    const ang = (y) => (s > 0 ? edge(y) : Math.PI * 2 - edge(y)),
      n = 60;
    // the front edge with its band
    new Tube(n, 8, shirt, K.torso, 0.6).set(
      Array.from({ length: n + 1 }, (_, i) => {
        const y = lerp(0, Y1, i / n);
        return skin(s * edge(y), y, off(y, ang(y)));
      }),
      Array(n + 1).fill(0.013),
    );
    patch(
      4,
      50,
      (u, v) => {
        const y = lerp(-0.03, Y1 + 0.01, v);
        return [
          s * (edge(y) + 0.13 * u),
          y,
          off(y, ang(y)) + 0.009 * Math.sin(Math.PI * clamp(u * 1.15)),
        ];
      },
      shirt,
      s < 0,
    );
    if (s > 0)
      for (let i = 0; i < 6; i++) {
        const y = -0.16 - i * 0.2,
          p = skin(edge(y) + 0.065, y, off(y) + 0.014);
        add(
          K.torso,
          new THREE.CylinderGeometry(0.017, 0.017, 0.01, 20),
          button,
          p.toArray(),
          [Math.PI / 2, 0, -0.2],
        );
      }
    // a pocket at the hip, open at the top, and one on the chest
    const A0 = 0.52,
      A1 = 1.2;
    const mouthOff = (u, v) =>
      0.012 +
      (0.075 * (1 - v) ** 1.5 + 0.022) *
        Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.6;
    patch(
      24,
      20,
      (u, v) => {
        const y = lerp(-0.94, -1.23, v) - 0.02 * u;
        return [
          s * lerp(A0, A1, u),
          y,
          off(y, s * lerp(A0, A1, u)) + mouthOff(u, v),
        ];
      },
      shirt,
      s < 0,
    );
    new Tube(24, 8, shirt, K.torso, 0.6).set(
      Array.from({ length: 25 }, (_, i) =>
        skin(
          s * lerp(A0, A1, i / 24),
          -0.94 - 0.02 * (i / 24),
          off(-0.94) + mouthOff(i / 24, 0),
        ),
      ),
      Array(25).fill(0.012),
    );
    patch(
      16,
      14,
      (u, v) => {
        const y =
          lerp(-0.34, -0.55, v) -
          (v > 0.8 ? 0.03 * (1 - Math.abs(u * 2 - 1)) * ((v - 0.8) / 0.2) : 0);
        return [s * lerp(0.56, 0.98, u), y, off(y) + 0.012];
      },
      shirt,
      s < 0,
    );
    patch(
      16,
      5,
      (u, v) => [
        s * lerp(0.55, 0.99, u),
        lerp(-0.325, -0.39, v) - 0.02 * v * (1 - Math.abs(u * 2 - 1)),
        off(-0.35) + 0.022,
      ],
      shirt,
      s < 0,
    );
    add(
      K.torso,
      new THREE.CylinderGeometry(0.014, 0.014, 0.01, 18),
      button,
      skin(s * 0.77, -0.385, off(-0.38) + 0.03).toArray(),
      [Math.PI / 2, 0, -0.75 * s],
    );
  }
  // the collar: up round the neck and folded down, its points lying open on the chest
  const g = new THREE.PlaneGeometry(1, 1, 80, 14),
    p = g.attributes.position,
    line = [
      [0.17, -0.03],
      [0.166, 0.035],
      [0.176, 0.066],
      [0.198, 0.062],
      [0.222, 0.01],
      [0.244, -0.05],
    ];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = (0.5 - p.getY(i)) * (line.length - 1),
      k = Math.min(line.length - 2, Math.floor(v)),
      a = lerp(0.5, Math.PI * 2 - 0.5, u),
      front = 1 - ss(0.5, 1.6, Math.min(a, Math.PI * 2 - a)),
      out = clamp((v - 2.5) / 2.5),
      r = lerp(line[k][0], line[k + 1][0], v - k) + 0.05 * front * out,
      y =
        lerp(line[k][1], line[k + 1][1], v - k) - front * (0.035 + 0.13 * out),
      turn = a + (a < Math.PI ? 1 : -1) * 0.1 * front * out;
    p.setXYZ(
      i,
      Math.sin(turn) * r * 1.02,
      y,
      Math.cos(turn) * r * (0.94 + 0.1 * front * out) - 0.012 + 0.02 * front,
    );
  }
  g.computeVertexNormals();
  add(K.torso, g, shirt);
  K.arms.forEach((A) => {
    A.sl.mesh.material = A.ball.material = shirt;
    A.cuff.mesh.material = shirt;
  });
  K.tailored = "shirt";
  Object.assign(K.legs.o, { w: 1.02, wide: 0.155 });
  K.legs.hips.material.sheen = 0;
  K.legs.hips.material.bumpScale = 0.5;
  microphone(K, "#120d0b", 0.035);
  return { K, S, wide: 1.1 };
}
