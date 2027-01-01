// Sculpted hands: the kit's palm and finger capsules are melted into one clay surface, the way a real puppet hand is cast.
// Import it once before any puppet is made. Every pose the kit knows still works ; h.tips may also be given by hand.
import {
  DETAIL,
  THREE,
  V,
  clamp,
  ss,
  lerp,
  add,
  ik,
  curve3,
  Kid,
} from "./kit.js";
const CORN = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]),
  EDGE = [];
for (let a = 0; a < 8; a++)
  for (let b = a + 1; b < 8; b++)
    if ([1, 2, 4].includes(a ^ b)) EDGE.push([a, b]);
const smin = (a, b, k) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * h * k) / 6;
};
// a chain of balls along a path: [x, y, z, r] ; gives distance and how far along the nearest point is
const chain = (P, x, y, z, out) => {
  let best = 9,
    bu = 0;
  const n = P.length - 1;
  for (let i = 0; i < n; i++) {
    const A = P[i],
      B = P[i + 1],
      dx = B[0] - A[0],
      dy = B[1] - A[1],
      dz = B[2] - A[2],
      u = clamp(
        ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) /
          (dx * dx + dy * dy + dz * dz + 1e-9),
        0,
        1,
      ),
      d =
        Math.hypot(x - A[0] - dx * u, y - A[1] - dy * u, z - A[2] - dz * u) -
        lerp(A[3], B[3], u);
    if (d < best) {
      best = d;
      bu = (i + u) / n;
    }
  }
  out.d = best;
  out.u = bu;
};
const ROOT = [
    [-0.035, -0.014, 0.048],
    [0.07, 0.004, 0.056],
    [0.082, 0.009, 0],
    [0.066, 0.002, -0.054],
  ],
  WIDTH = [
    [0.036, 0.031],
    [0.0325, 0.0265],
    [0.034, 0.0275],
    [0.0305, 0.0245],
  ];
function sculpt(paths, palm, cell) {
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const p of [...paths, ...palm])
    for (const q of p)
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], q[a] - q[3] - 0.02);
        hi[a] = Math.max(hi[a], q[a] + q[3] + 0.02);
      }
  const n = lo.map((l, a) => Math.ceil((hi[a] - l) / cell) + 1),
    at = (i, j, k) => i + n[0] * (j + n[1] * k),
    F = new Float32Array(n[0] * n[1] * n[2]),
    o = { d: 0, u: 0 };
  const sdf = (x, y, z) => {
    let D = 9;
    for (const p of palm) {
      chain(p, x, y, z, o);
      D = smin(D, o.d, 0.05);
    }
    for (const p of paths) {
      chain(p, x, y, z, o);
      D = smin(D, o.d, lerp(0.055, 0.007, ss(0.05, 0.42, o.u)));
    }
    return D;
  };
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        F[at(i, j, k)] = sdf(
          lo[0] + i * cell,
          lo[1] + j * cell,
          lo[2] + k * cell,
        );
  const id = new Int32Array(F.length).fill(-1),
    P = [],
    N = [],
    U = [],
    I = [];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const v = CORN.map(([a, b, c]) => F[at(i + a, j + b, k + c)]);
        let neg = 0;
        for (const q of v) if (q < 0) neg++;
        if (!neg || neg === 8) continue;
        let x = 0,
          y = 0,
          z = 0,
          m = 0;
        for (const [a, b] of EDGE)
          if (v[a] < 0 !== v[b] < 0) {
            const u = v[a] / (v[a] - v[b]);
            x += lerp(CORN[a][0], CORN[b][0], u);
            y += lerp(CORN[a][1], CORN[b][1], u);
            z += lerp(CORN[a][2], CORN[b][2], u);
            m++;
          }
        const p = [
            lo[0] + (i + x / m) * cell,
            lo[1] + (j + y / m) * cell,
            lo[2] + (k + z / m) * cell,
          ],
          e = 0.0022,
          g = V(
            sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]),
            sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]),
            sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e),
          ).normalize(),
          d = sdf(...p);
        id[at(i, j, k)] = P.length / 3;
        P.push(p[0] - g.x * d, p[1] - g.y * d, p[2] - g.z * d);
        N.push(g.x, g.y, g.z);
        U.push(p[0] * 3 + p[1], p[2] * 3 + p[1] * 0.7);
      }
  const quad = (a, b, c, d, flip) =>
    flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = F[at(i, j, k)] < 0;
        if (s !== F[at(i + 1, j, k)] < 0)
          quad(
            id[at(i, j - 1, k - 1)],
            id[at(i, j, k - 1)],
            id[at(i, j, k)],
            id[at(i, j - 1, k)],
            !s,
          );
        if (s !== F[at(i, j + 1, k)] < 0)
          quad(
            id[at(i - 1, j, k - 1)],
            id[at(i - 1, j, k)],
            id[at(i, j, k)],
            id[at(i, j, k - 1)],
            !s,
          );
        if (s !== F[at(i, j, k + 1)] < 0)
          quad(
            id[at(i - 1, j - 1, k)],
            id[at(i, j - 1, k)],
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            !s,
          );
      }
  return { P, N, U, I };
}
const plain = Kid.prototype.arm,
  cache = new Map();
Kid.prototype.arm = function (i, h, bend) {
  plain.call(this, i, h, bend);
  const A = this.arms[i];
  if (!A.palm || h.feet) return;
  const k = this.hs,
    s = h.s,
    E = new THREE.Euler(h.roll || 0, 0, 0, "YZX");
  E.y = h.yaw;
  E.z = h.pitch;
  A.palm.visible = A.wr.mesh.visible = false;
  A.f.forEach((T) => (T.mesh.visible = false));
  if (!A.hand)
    ((A.hand = add(A.palm.parent, new THREE.BufferGeometry(), A.palm.material)),
      (A.hand.frustumCulled = false));
  const key = s + (DETAIL.q > 0.4) + JSON.stringify(h.tips);
  if (!cache.has(key)) {
    const paths = ROOT.map((r, j) => {
      const a = V(r[0], r[1], r[2] * s),
        tip = V(...h.tips[j]),
        l = j ? [0, 0.105, 0.115, 0.1][j] : 0.098,
        m = ik(a, tip, l, l * 0.92, V(j ? 0.15 : 0.1, j ? 1 : 0.35, j ? 0 : s));
      return curve3(a, m, tip, 9).map((p, q) => {
        const u = q / 9,
          w = WIDTH[j];
        return [
          p.x,
          p.y,
          p.z,
          lerp(w[0], w[1], u) *
            (1 +
              0.07 * Math.exp(-(((u - 0.52) / 0.13) ** 2)) +
              0.06 * Math.exp(-(((u - 0.95) / 0.12) ** 2))),
        ];
      });
    });
    const palm = [
      [
        [-0.17, 0.004, 0, 0.041],
        [-0.085, 0.002, 0, 0.043],
        [-0.03, -0.002, 0, 0.046],
      ],
      [
        [-0.05, -0.004, 0.012 * s, 0.044],
        [0.055, 0, 0.046 * s, 0.038],
      ],
      [
        [-0.05, 0, 0, 0.044],
        [0.062, 0.004, 0, 0.04],
      ],
      [
        [-0.05, -0.006, -0.018 * s, 0.043],
        [0.048, -0.004, -0.045 * s, 0.036],
      ],
      [
        [-0.075, -0.012, 0.022 * s, 0.036],
        [-0.025, -0.02, 0.052 * s, 0.04],
      ],
    ];
    const g = sculpt(
        paths,
        palm,
        DETAIL.q === 1 ? 0.0072 : DETAIL.q > 0.4 ? 0.0085 : 0.017,
      ),
      b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.Float32BufferAttribute(g.P, 3));
    b.setAttribute("normal", new THREE.Float32BufferAttribute(g.N, 3));
    b.setAttribute("uv", new THREE.Float32BufferAttribute(g.U, 2));
    b.setIndex(g.I);
    cache.set(key, b);
  }
  A.hand.geometry = cache.get(key);
  A.hand.position.copy(h.p);
  A.hand.quaternion.setFromEuler(E);
  A.hand.scale.setScalar(k);
  A.hand.updateMatrixWorld(true);
};
// a point given in a hand's own space, in the world
export const inHand = (K, i, x, y, z) =>
  K.arms[i].hand.localToWorld(V(x, y, z));
