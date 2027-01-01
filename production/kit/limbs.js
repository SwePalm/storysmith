// Arms and legs with real elbows and knees: two straight bones, a tight joint, calves and forearms, cloth that creases at the bend.
// Import it once before any puppet is made. Poses work as before.
import { seg, THREE, V, add, clamp, ss, lerp, Tube, ik, Kid } from "./kit.js";
import { Legs } from "./cast.js";
// a path a > j > b whose corner starts r before the joint ; gives points at even distances and where the joint is, 0 to 1
function limb(a, j, b, r, n, tail) {
  const d1 = a.distanceTo(j),
    d2 = b.distanceTo(j),
    r1 = Math.min(r, d1 * 0.8),
    r2 = Math.min(r, d2 * 0.8),
    p = j.clone().lerp(a, r1 / d1),
    q = j.clone().lerp(b, r2 / d2),
    D = [a.clone()],
    m = 40;
  for (let i = 0; i <= m; i++) {
    const u = i / m,
      w = 1 - u;
    D.push(
      V()
        .addScaledVector(p, w * w)
        .addScaledVector(j, 2 * u * w)
        .addScaledVector(q, u * u),
    );
  }
  if (tail) {
    const s = b.clone().lerp(j, Math.min(0.09, d2 * 0.3) / d2);
    D.push(s.clone());
    for (let i = 1; i <= 14; i++) {
      const u = i / 14,
        w = 1 - u;
      D.push(
        V()
          .addScaledVector(s, w * w)
          .addScaledVector(b, 2 * u * w)
          .addScaledVector(tail, u * u),
      );
    }
  } else D.push(b.clone());
  const L = [0];
  for (let i = 1; i < D.length; i++)
    L.push(L[i - 1] + D[i].distanceTo(D[i - 1]));
  const T = L[L.length - 1],
    out = [];
  let k = 1;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * T;
    while (k < D.length - 1 && L[k] < s) k++;
    out.push(
      D[k - 1]
        .clone()
        .lerp(D[k], clamp((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)),
    );
  }
  return {
    pts: out,
    uj: L[1 + m / 2] / T,
    bend: Math.PI - a.clone().sub(j).angleTo(b.clone().sub(j)),
  };
}
// creases gather on both sides of a bent joint and die away from it
const crease = (u, uj, bend, k) =>
  k *
  Math.min(1, bend / 1.2) *
  Math.exp(-(((u - uj) / 0.11) ** 2)) *
  Math.cos((u - uj) * 95);

const plainArm = Kid.prototype.arm;
Kid.prototype.arm = function (i, h, bend) {
  plainArm.call(this, i, h, bend);
  const A = this.arms[i],
    k = this.hs,
    NA = (A.n ||= seg(72, 14));
  if (!A.sl2) {
    A.sl2 = new Tube(
      NA,
      seg(32, 10),
      A.sl.mesh.material,
      A.sl.mesh.parent,
      1,
      [16, 24],
    );
    A.sl2.mesh.frustumCulled = false;
  }
  A.sl2.mesh.material = A.sl.mesh.material;
  A.sl.mesh.visible = false;
  const Q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(h.roll || 0, h.yaw, h.pitch, "YZX"),
    ),
    wr = V(-0.1, 0.005, 0).multiplyScalar(k).applyQuaternion(Q).add(h.p),
    back = V(-1, 0, 0).applyQuaternion(Q),
    end = wr.clone(),
    w2 = wr.addScaledVector(back, (this.tailored ? 0.025 : 0.1) * k),
    el = ik(h.shoulder, w2, this.al, this.al, bend);
  if (h.minY !== undefined) el.y = Math.max(el.y, h.minY);
  const {
      pts,
      uj,
      bend: b,
    } = limb(h.shoulder, el, w2, 0.15, NA, w2.clone().lerp(wr, 0.45)),
    r = this.ar;
  A.sl2.set(
    pts,
    pts.map((_, q) => {
      const u = q / NA;
      return (
        r *
          (u < uj
            ? lerp(1.25, 1.0, ss(0, uj, u))
            : lerp(1.0, 0.74, ss(uj + 0.1, 1, u))) +
        r * 0.1 * Math.exp(-(((u - uj - 0.16) / 0.12) ** 2)) +
        crease(u, uj, b, 0.006) +
        0.003 * Math.sin(u * 40) * ss(0.7, 1, u)
      );
    }),
  );
  // a jacket sleeve: narrow at the wrist, with a finger's width of shirt showing
  // a shirt sleeve ends in a cuff of its own cloth, and stays closed when the wrist bends
  if (this.tailored === "shirt") {
    A.cuff.set(
      Array.from({ length: 9 }, (_, q) =>
        end.clone().addScaledVector(back, lerp(0.13, -0.012, q / 8) * k),
      ),
      [0.015, 0.076, 0.081, 0.0815, 0.082, 0.082, 0.082, 0.081, 0.07].map(
        (x) => (x * r) / 0.1,
      ),
    );
    A.wrist ||= add(
      A.sl.mesh.parent,
      new THREE.SphereGeometry(1, 28, 20),
      A.sl.mesh.material,
    );
    A.wrist.material = A.sl.mesh.material;
    A.wrist.position.copy(w2);
    A.wrist.scale.setScalar(r * 0.76);
  } else if (this.tailored)
    A.cuff.set(
      Array.from({ length: 9 }, (_, q) =>
        end.clone().addScaledVector(back, lerp(0.09, -0.028, q / 8) * k),
      ),
      [0.05, 0.06, 0.063, 0.064, 0.064, 0.0635, 0.063, 0.0625, 0.052].map(
        (x) => (x * r) / 0.1,
      ),
    );
};

const plainLegs = Legs.prototype.set;
Legs.prototype.set = function (feet) {
  plainLegs.call(this, feet);
  const o = this.o,
    NL = (this.n ||= seg(80, 16)),
    w = o.w || 1,
    bone = (d, l) =>
      Math.max(d * 0.502, Math.min(l, Math.hypot(d / 2, o.knee ?? 9)));
  // the lap: hips that join the two legs under the sweater
  if (!this.lap) {
    this.lap = add(
      this.K.torso,
      new THREE.SphereGeometry(1, 48, 32),
      this.L[0].t.mesh.material,
    );
    this.lap.frustumCulled = false;
  }
  this.lap.visible = !!o.lap;
  if (o.lap) {
    this.lap.position.set(0, o.hipY + 0.005, 0.2);
    this.lap.scale.set(0.375 * w, 0.2 * w, 0.36);
  }
  this.L.forEach((L) => {
    if (!L.t2) {
      L.t2 = new Tube(NL, seg(36, 10), L.t.mesh.material, L.t.mesh.parent);
      L.t2.mesh.frustumCulled = false;
    }
    L.t2.mesh.material = L.t.mesh.material;
    L.t.mesh.visible = false;
    const hip = V(L.s * 0.18 * w, o.hipY, 0).applyMatrix4(this.K.torso.matrix),
      up = V(0, 1, 0).applyQuaternion(L.shaft.quaternion),
      inside = (h) =>
        V(0, 0.22, -0.02).addScaledVector(up, h).applyMatrix4(L.g.matrix),
      end = inside(0.03 - (o.hem || 0)),
      l = bone(hip.distanceTo(end), o.leg * 0.5 * 0.96),
      kn = ik(hip, end, l, l, V(L.s * 0.35, 0.2, 1));
    const { pts, uj, bend: b } = limb(hip, kn, end, 0.17, NL);
    L.t2.set(
      pts,
      pts.map((_, q) => {
        const u = q / NL;
        return (
          w *
            (u < uj
              ? lerp(0.205, o.wide ? 0.158 : 0.16, ss(0, uj, u))
              : lerp(
                  o.wide ? 0.158 : 0.16,
                  o.wide || 0.118,
                  ss(uj + (o.wide ? 0 : 0.22), 0.98, u),
                )) +
          0.012 * Math.exp(-(((u - uj - 0.17) / 0.1) ** 2)) +
          crease(u, uj, b, 0.0075) +
          0.004 * Math.sin(u * 60) * ss(0.82, 0.95, u)
        );
      }),
      V(1, 0, 0),
    );
  });
};
