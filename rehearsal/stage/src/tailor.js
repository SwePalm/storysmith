// Cloth for a speaker: everything they wear is cut round one profile of the body.
import { HEADSET } from "room/look.js";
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
  clayTex,
} from "../../../production/kit/kit.js";
import { thin } from "./thin.js";
// half width, half depth and how far forward its middle is, by height below the neck
const BODY = [
  [0.03, 0.12, 0.12, 0.0],
  [-0.02, 0.17, 0.15, -0.005],
  [-0.075, 0.27, 0.175, -0.01],
  [-0.13, 0.345, 0.2, -0.01],
  [-0.22, 0.375, 0.23, 0],
  [-0.38, 0.37, 0.265, 0.01],
  [-0.55, 0.335, 0.24, 0.005],
  [-0.72, 0.31, 0.22, 0],
  [-0.9, 0.35, 0.25, -0.01],
  [-1.08, 0.385, 0.285, -0.015],
  [-1.4, 0.405, 0.3, -0.015],
];
// w and d make the whole body wider and deeper, belly pushes it out at the waist
export function tailor(K, { w: wide = 1, d: deep = 1, belly = 0 } = {}) {
  const at = (y) => {
    let i = 0;
    while (i < BODY.length - 2 && y < BODY[i + 1][0]) i++;
    const u = ss(BODY[i][0], BODY[i + 1][0], y),
      [w, d, c] = [1, 2, 3].map((k) =>
        lerp(
          BODY[i][k],
          BODY[i + 1][k],
          lerp(u, clamp((y - BODY[i][0]) / (BODY[i + 1][0] - BODY[i][0])), 0.5),
        ),
      ),
      b = belly * Math.exp(-(((y + 0.78) / 0.24) ** 2)),
      neck = ss(-0.02, -0.14, y); // the neck itself stays as it is
    return [
      w * lerp(1, wide, neck) + b * 0.75,
      d * lerp(1, deep, neck) + b * 0.5,
      c + b * 0.5,
    ];
  };
  // the point on the body at an angle (0 is the front, positive their left) and a height, pushed out by off
  const skin = (a, y, off = 0, chest = 0.05) => {
    const [w, d, c] = at(y),
      s = Math.sin(a),
      q = Math.cos(a),
      k =
        1 /
        Math.pow(
          Math.pow(Math.abs(s), 2.3) + Math.pow(Math.abs(q), 2.3),
          1 / 2.3,
        ),
      bust =
        chest *
        Math.exp(
          -(((Math.abs(s * w) - 0.15) / 0.12) ** 2) - ((y + 0.4) / 0.13) ** 2,
        ) *
        ss(0, 0.5, q);
    return V(s * k * (w + off), y, q * k * (d + off) + c + bust);
  };
  // any patch of cloth: f(u, v) gives [angle, height, how far off the body]
  const patch = (nu, nv, f, m, flip) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [a, y, off] = f(p.getX(i) + 0.5, 0.5 - p.getY(i)),
        q = skin(a, y, off);
      p.setXYZ(i, q.x, q.y, q.z);
    }
    if (flip) turnOver(g);
    g.computeVertexNormals();
    return add(K.torso, g, m);
  };
  // a closed shape round the body, from y0 down to y1, open at the front between two angles
  const wrap = (y0, y1, off, edge, m, nu = 96, nv = 60) =>
    patch(
      nu,
      nv,
      (u, v) => {
        const y = lerp(y0, y1, v),
          e = edge(y),
          a = lerp(e, Math.PI * 2 - e, u);
        return [a, y, typeof off === "function" ? off(y, a) : off];
      },
      m,
    );
  return { at, skin, patch, wrap };
}
export const turnOver = (g) => {
  const i = g.index;
  for (let k = 0; k < i.count; k += 3) {
    const a = i.getX(k);
    i.setX(k, i.getX(k + 1));
    i.setX(k + 1, a);
  }
};
export const cloth = (color, o = {}, n = 5) => {
  const m = std(color, {
    roughness: 0.86,
    bumpMap: clayTex.clone(),
    bumpScale: 0.5,
    side: THREE.DoubleSide,
    sheen: 0.3,
    sheenRoughness: 0.45,
    ...o,
  });
  m.bumpMap.repeat.set(n, n);
  return m;
};
// the closest camera sees two millimetres in a pixel, so hair needs no more than that
export const thinHair = (K, mm = 1.2) => {
  K.S.updateMatrixWorld(true);
  K.hair.traverse((m) => {
    if (m.isMesh && m.geometry.attributes.position.count > 20000)
      m.geometry = thin(m.geometry, mm / 1000 / m.getWorldScale(V()).x);
  });
};
// a thin microphone along the cheek, on their right side
export const microphone = (K, color = "#2a211c", out = 0.022) => {
  if (!HEADSET) return;
  const m = std(color, { roughness: 0.5 }),
    p = [
      [1.02, -0.02, 0],
      [1.0, -0.2, 0.25],
      [0.86, -0.42, 0.62],
      [0.66, -0.52, 0.86],
    ].map(([x, y, z]) => {
      const d = V(-x, y, z).normalize();
      return d.multiplyScalar(
        K.R(d, { puffL: 0, puffR: 0, smile: 0, open: 0 }) + out,
      );
    }),
    c = new THREE.CatmullRomCurve3(p).getPoints(24);
  new Tube(24, 8, m, K.head).set(
    c,
    c.map(() => 0.0075),
  );
  add(K.head, new THREE.SphereGeometry(0.03, 20, 14), m, c[24].toArray());
};
