// Grown-up people for the kit's rig: a sculpted skull, a real nose, ears, combed hair, matte skin, finer cloth, real elbows and knees.
//   person({ cut, skin, hair, top, trousers, shoes, ... })  any adult. Poses work as in acting.js and poses.js
//   cut      crop, bob, bun, curls, thin, shaved, long. Also beard: 1, moustache: 1, stubble: .1, glasses: true or a colour
//   face     jaw 0 slim .. 1 square, chin, cheek, noseL, noseW, hook, lips, chub, age: 0 or 1, bk: brow weight, earS
//   body     w: width, scale: height, shirt: true for a collar and buttons
//   jacket(K, colour, { mat, open, y1, lapels, sleeves })  an open jacket on top. lapels: false for a cardigan, sleeves: false for a waistcoat
// Importing this file also gives every puppet in the film the new limbs and hands.
import {
  THREE,
  V,
  C,
  clamp,
  ss,
  lerp,
  rad,
  rnd,
  seg,
  DETAIL,
  clayTex,
  knitTex,
  canvasTex,
  blobs,
  std,
  add,
  box,
  Tube,
  capR,
  Kid,
  skinMat,
  hairMat,
} from "./kit.js";
import { Legs, brass, wool } from "./cast.js";
import "./limbs.js";
import "./hands.js";
// skin as a puppet maker leaves it: thumb-pressed clay, thinly painted by hand, never shiny
const lump = (d, k) =>
  Math.sin(d.x * 9.1 * k + 1.3 * Math.sin(d.y * 7.3 * k)) *
  Math.sin(d.y * 8.3 * k + 2.1 * Math.sin(d.z * 5.9 * k)) *
  Math.sin(d.z * 7.7 * k + d.x * 3.1 * k + 0.7);
const pressed = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, w, h);
  blobs(g, w, h, 160, 14, 44, 0.2);
  blobs(g, w, h, 5000, 0.8, 2.4, 0.22);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      a = rnd() * 6.28,
      l = 8 + rnd() * 22;
    g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.07)";
    g.lineWidth = 1 + rnd() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
});
const matte = (m, rx, ry, b) => {
  const t = pressed.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  m.bumpMap = t;
  m.bumpScale = b;
  m.roughness = 0.88;
  m.sheen = 0.35;
  m.sheenRoughness = 0.7;
};
const G = (d2, s) => Math.exp(-d2 / (2 * s * s)),
  UP = V(0, 1, 0);
// per person: jaw (0 slim .. 1 square), age, nose length/width/hook, chub
const SHAPE = {
  jaw: 0.5,
  chin: 0.5,
  cheek: 0.5,
  noseL: 0.84,
  noseW: 1.12,
  hook: 0,
  chub: 0,
  age: 0,
  lips: 0.5,
  a: 0.415,
  b: 0.555,
  c: 0.475,
};
class Adult extends Kid {
  constructor(o) {
    super({ ...SHAPE, ...o, nr: 0.001, earR: 0.001, chub: o.chub || 0 });
  }
  // the lips are sculpted along the line of the mouth, so a smile bends them too
  pose(p, ...a) {
    this.lp = {
      s: p.m.smile * 1.3,
      w: this.mw * p.m.w * (1 - 0.62 * p.m.pucker),
      k: p.m.skew,
    };
    return super.pose(p, ...a);
  }
  mouth(m) {
    super.mouth({ ...m, smile: m.smile * 1.3 });
  }
  bend(u) {
    const q = this.lp || { s: 0.3, w: this.mw, k: 0 },
      s = clamp(u / q.w, -1.15, 1.15);
    return q.s * (0.13 * (s * s - 0.35) * (q.w / 0.3) - 0.01) + q.k * s * 0.06;
  }
  R(d, f) {
    const DV = 0.07;
    const {
        a,
        b: b0,
        c,
        jaw,
        chin,
        cheek,
        noseL,
        noseW,
        hook,
        chub,
        age,
        lips,
      } = (this.fixed ||= { ...SHAPE, ...this }),
      x = Math.abs(d.x),
      y = d.y,
      z = d.z;
    const b = y < 0 ? b0 * 0.93 : b0,
      low = ss(0.05, -0.95, y),
      aa = a * (1 - (0.26 - 0.16 * jaw) * low),
      cc = c * (1 + 0.05 * ss(0.2, 0.7, y) - (z > 0 ? 0.03 : 0.16) * low);
    let r =
      1 /
      Math.pow(
        Math.pow(x / aa, 2.15) +
          Math.pow(Math.abs(y) / b, 2.15) +
          Math.pow(Math.abs(z) / cc, 2.15),
        1 / 2.15,
      );
    if (z > -0.1) {
      const k = ss(-0.1, 0.25, z),
        L = (px, py, pz, s) =>
          G(
            (x - px) ** 2 +
              (y - py + (py > -0.6 ? 0.06 : 0.02)) ** 2 +
              (z - pz) ** 2,
            s,
          );
      r +=
        k *
        (-0.036 * L(0.3, 0.1, 0.95, 0.125) +
          0.02 * L(0.3, 0.33, 0.9, 0.11) +
          0.012 * L(0, 0.32, 0.95, 0.1) +
          (0.012 + 0.018 * cheek + 0.016 * f.smile) *
            L(0.55, -0.17 + 0.05 * f.smile, 0.81, 0.15) -
          0.012 * (1 - chub) * L(0.62, -0.5, 0.6, 0.16) +
          chub * 0.05 * L(0.55, -0.5, 0.67, 0.25));
      r +=
        k *
        ((0.018 + 0.03 * chin) * L(0, -0.83, 0.55, 0.13) -
          0.012 * L(0, -0.66, 0.75, 0.07) +
          0.024 * jaw * L(0.6, -0.62, 0.42, 0.17) +
          0.02 * L(0, -0.42, 0.9, 0.15) +
          f.open * 0.03 * L(0, -0.8, 0.6, 0.2));
      r +=
        k *
        (f.smile * 0.01 * L(0.4, -0.36, 0.86, 0.09) -
          (0.002 + 0.004 * f.smile + 0.004 * age) * L(0.3, -0.3, 0.9, 0.06));
      if (f.puffL || f.puffR)
        r += 0.1 * (d.x < 0 ? f.puffL : f.puffR) * L(0.5, -0.4, 0.75, 0.2);
      if (z > 0.35) {
        const u = d.x / z,
          v = y / z + DV,
          tip = -0.2 - 0.05 * (noseL - 0.84),
          t = clamp((0.17 - v) / (0.17 - tip)),
          h =
            v > tip
              ? 0.018 * ss(0.3, 0.14, v) +
                0.128 * noseL * Math.pow(t, 1.25) +
                hook * 0.03 * Math.sin(Math.PI * t)
              : 0.146 * noseL * (1 - ss(0, 1, (tip - v) / 0.105)),
          w = lerp(0.05, 0.092 * noseW, ss(0.2, 1, t));
        r +=
          h * Math.exp(-Math.pow(Math.abs(u) / w, 2.2) * 0.75) +
          0.036 *
            noseW *
            Math.exp(
              -(
                ((Math.abs(u) - 0.088 * noseW) / 0.036) ** 2 +
                ((v + 0.232) / 0.036) ** 2
              ) * 0.7,
            );
        const mv = this.mv + DV + this.bend(u),
          mw = (this.lp ? this.lp.w : this.mw) * 1.03;
        r +=
          (0.012 + 0.013 * lips) *
          (1 - f.open * 0.6) *
          (G((v - mv - 0.036) ** 2, 0.022) +
            1.15 * G((v - mv + 0.04) ** 2, 0.026)) *
          Math.exp(-Math.pow(Math.abs(u) / mw, 3));
        r -= 0.002 * G(u * u, 0.018) * G((v + 0.36) ** 2, 0.03);
      }
    }
    return r + 0.0022 * lump(d, 1) + 0.0006 * lump(d, 2.7);
  }
  shape(force) {
    if (!this.fine) {
      const old = this.hg,
        nx = (this.nx = seg(300)),
        ny = (this.ny = seg(220)),
        g = (this.hg = new THREE.SphereGeometry(1, nx, ny));
      g.rotateY(-Math.PI / 2);
      this.dirs = Float32Array.from(g.attributes.position.array);
      g.setAttribute(
        "color",
        new THREE.BufferAttribute(
          new Float32Array(g.attributes.position.count * 3),
          3,
        ),
      );
      this.head.traverse((m) => {
        if (m.geometry === old) m.geometry = g;
      });
      this.fine = 1;
      force = true;
    }
    const f = this.face,
      key = [f.puffL, f.puffR, f.smile, f.open, ...Object.values(this.lp || {})]
        .map((x) => x.toFixed(3))
        .join();
    if (key === this.key && !force) return;
    this.key = key;
    const P = this.hg.attributes.position,
      D = this.dirs,
      K = this.hg.attributes.color,
      d = V(),
      sk = C(this.skin),
      pk = C(this.pink),
      lp = C(this.lip || this.pink),
      sh = C(this.skin).multiplyScalar(0.45).lerp(C(this.hair), 0.35),
      c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      d.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]);
      const r = this.R(d, f),
        x = Math.abs(d.x);
      P.setXYZ(i, d.x * r, d.y * r, d.z * r);
      c.copy(sk);
      c.lerp(
        pk,
        0.42 * G((x - 0.52) ** 2 + (d.y + 0.26) ** 2 + (d.z - 0.82) ** 2, 0.17),
      );
      if (d.z > 0.35) {
        const u = d.x / d.z,
          v = d.y / d.z;
        c.lerp(
          pk,
          0.42 * Math.exp(-((u / 0.085) ** 2 + ((v + 0.27) / 0.08) ** 2)),
        );
        c.lerp(pk, 0.22 * G((Math.abs(u) - 0.3) ** 2 + (v + 0.05) ** 2, 0.08));
        c.lerp(
          lp,
          0.6 *
            (1 - 0.5 * f.open) *
            ss(0.07, 0.045, Math.abs(v - this.mv - this.bend(u) + 0.004)) *
            ss(
              1.15,
              0.8,
              (Math.abs(u) + Math.abs(v - this.mv - this.bend(u)) * 0.9) /
                (this.lp ? this.lp.w : this.mw),
            ),
        );
      }
      {
        const n = lump(d, 1.7) + 0.6 * lump(d, 4.3);
        c.multiplyScalar(1 + 0.018 * n);
        c.lerp(pk, 0.05 * clamp(0.5 - n));
      }
      if (this.stubble)
        c.lerp(
          sh,
          this.stubble *
            ss(-0.36, -0.54, d.y + 0.25 * Math.max(0, x - 0.4)) *
            ss(-0.15, 0.15, d.z),
        );
      K.setXYZ(i, c.r, c.g, c.b);
    }
    P.needsUpdate = K.needsUpdate = true;
    this.hg.computeVertexNormals();
    // weld the seam at the back, where the sphere's first and last column meet
    const N = this.hg.attributes.normal;
    for (let j = 0; j <= this.ny; j++) {
      const a = j * (this.nx + 1),
        b = a + this.nx,
        n = V(
          N.getX(a) + N.getX(b),
          N.getY(a) + N.getY(b),
          N.getZ(a) + N.getZ(b),
        ).normalize();
      N.setXYZ(a, n.x, n.y, n.z);
      N.setXYZ(b, n.x, n.y, n.z);
    }
  }
}

// ---------- hair: strands grown along a flow over the skull, all in one mesh ----------
const F0 = { puffL: 0, puffR: 0, smile: 0, open: 0 };
export function comb(K, o) {
  const P = [],
    N = [],
    I = [],
    q0 = Math.sqrt(DETAIL.q),
    S = DETAIL.q > 0.8 ? 8 : DETAIL.q > 0.4 ? 5 : 4,
    n = Math.max(6, Math.round((o.steps || 16) * q0)),
    count = Math.round(o.n * Math.min(1, (DETAIL.hair || DETAIL.q) * 1.4)),
    fat = Math.sqrt(o.n / count),
    skull = (d) => K.R(d, F0);
  let made = 0;
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count,
      a = i * 2.39996323,
      q = Math.sqrt(1 - y * y),
      d = V(Math.cos(a) * q, y, Math.sin(a) * q),
      az = Math.atan2(d.x, d.z);
    if (!o.where(d, az)) continue;
    made++;
    const len =
        (typeof o.len === "function" ? o.len(d, az) : o.len) *
        (0.85 + 0.3 * rnd()),
      r0 = o.r * fat * (0.75 + 0.5 * rnd()),
      lift =
        (typeof o.lift === "function" ? o.lift(d) : (o.lift ?? 0.03)) *
        (0.6 + 0.8 * rnd()),
      pts = [d.clone().multiplyScalar(skull(d) * 1.0)],
      out = [d.clone()],
      ph = rnd() * 6.28,
      wob = (o.wob || 0) * (0.6 + 0.8 * rnd()),
      jit = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(
        o.messy || 0.12,
      ),
      e = d.clone();
    let p = pts[0].clone(),
      free = false;
    for (let j = 1; j <= n; j++) {
      const u = j / n,
        f = o.flow(e, az, u).add(jit),
        h = f.addScaledVector(e, -f.dot(e)).normalize();
      if (!free) {
        p.addScaledVector(h, len / n);
        e.copy(p).normalize();
        const R =
          skull(e) *
          (1 +
            lift * Math.sin(Math.min(1, u * 1.7) * 1.57) +
            (o.shell || 0.015));
        p = e.clone().multiplyScalar(R);
        if (o.fall !== undefined && e.y < o.fall) free = true;
      } else {
        p.y -= len / n;
        const m = o.inward || 0;
        p.x *= 1 - m * u;
        p.z *= 1 - m * u;
      }
      const side = V().crossVectors(e, h).normalize();
      pts.push(
        p
          .clone()
          .addScaledVector(side, wob * Math.sin(u * (o.freq || 9) + ph))
          .addScaledVector(e, wob * Math.cos(u * (o.freq || 9) + ph)),
      );
      out.push(e.clone());
    }
    const b0 = P.length / 3;
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        T = V()
          .subVectors(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)])
          .normalize(),
        B = V().crossVectors(T, out[j]).normalize(),
        M = V().crossVectors(B, T).normalize(),
        r =
          r0 *
            Math.pow(Math.max(0.0001, 1 - u ** (o.blunt || 2.4)), 0.8) *
            Math.min(1, 0.35 + u * 6) +
          0.0006;
      for (let s = 0; s < S; s++) {
        const w = (s / S) * 6.2832,
          cx = Math.cos(w),
          sy = Math.sin(w) * (o.flat || 0.6),
          v = pts[j]
            .clone()
            .addScaledVector(B, cx * r)
            .addScaledVector(M, sy * r),
          nn = V()
            .addScaledVector(B, cx * (o.flat || 0.6))
            .addScaledVector(M, Math.sin(w))
            .normalize();
        P.push(v.x, v.y, v.z);
        N.push(nn.x, nn.y, nn.z);
      }
    }
    for (let j = 0; j < n; j++)
      for (let s = 0; s < S; s++) {
        const a0 = b0 + j * S + s,
          a1 = b0 + j * S + ((s + 1) % S);
        I.push(a0, a0 + S, a1, a1, a0 + S, a1 + S);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  const m = K.mHair.clone();
  m.side = THREE.DoubleSide;
  m.bumpMap = null;
  m.roughness = 0.5;
  m.sheen = 0.55;
  return add(o.parent || K.hair, g, m);
}
export const cap = (K, line, k = 1.012) => {
  const g = new THREE.SphereGeometry(1, seg(520), seg(380));
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position,
    d = V();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i);
    const e = ss(
        line(Math.atan2(d.x, d.z)) - 0.05,
        line(Math.atan2(d.x, d.z)) + 0.12,
        d.y,
      ),
      r = K.R(d, F0) * lerp(0.95, k, e);
    p.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.computeVertexNormals();
  add(K.hair, g, K.mHair);
};
const L = (front, temple, back) => (az) => {
  const a = Math.abs(az);
  return a < 0.55
    ? front
    : a < 1.15
      ? lerp(front, temple, ss(0.55, 1.15, a))
      : a < 1.5
        ? lerp(temple, 0.02, ss(1.15, 1.32, a))
        : lerp(0.02, back, ss(1.62, 2.1, a));
};
export const CUT = {
  crop(K) {
    const l = L(0.66, 0.5, -0.5);
    cap(K, l);
    comb(K, {
      n: 1500,
      where: (d, az) => d.y > l(az) + 0.02 && d.y < 0.62,
      flow: (d, az) => V(0, -1, -0.45 * ss(0.9, 1.4, Math.abs(az))),
      len: 0.24,
      r: 0.026,
      lift: 0.02,
    });
    comb(K, {
      n: 1500,
      where: (d, az) => d.y > Math.max(0.56, l(az)),
      flow: (d, az, u) => V(0.85, 0.25 - u, d.z > 0.35 ? 0.05 : -0.35),
      len: 0.46,
      r: 0.034,
      lift: (d) => 0.11 + 0.13 * ss(0, 0.7, d.z),
      messy: 0.35,
    });
  },
  bob(K) {
    const l = L(0.7, 0.45, -0.75);
    cap(K, l);
    const part = (d) => (d.x > -0.24 ? 1 : -1);
    comb(K, {
      n: 2300,
      where: (d, az) => d.y > l(az) + 0.02,
      flow: (d, az, u) =>
        V(
          part(d) * (0.9 - 0.6 * u),
          d.z > 0.5 ? 0.1 - u * 0.5 : -0.3,
          -0.42 * ss(0.2, 0.8, d.z) - 0.1,
        ),
      len: (d) => 0.62 + 0.45 * clamp(d.y),
      r: 0.036,
      lift: 0.07,
      fall: -0.12,
      inward: 0.012,
      blunt: 9,
      messy: 0.12,
      steps: 22,
    });
  },
  bun(K) {
    const l = L(0.68, 0.48, -0.62),
      at = V(0, 0.62, -0.78).normalize();
    cap(K, l);
    comb(K, {
      n: 1900,
      where: (d, az) => d.y > l(az) + 0.01,
      flow: (d) => at.clone().sub(d).normalize(),
      len: (d) => Math.min(1.0, d.angleTo(at) * 0.47),
      r: 0.03,
      lift: 0.035,
      messy: 0.06,
    });
    const b = new THREE.Group();
    K.hair.add(b);
    b.position.copy(at.clone().multiplyScalar(0.64));
    b.lookAt(at.clone().multiplyScalar(5));
    add(b, new THREE.SphereGeometry(0.15, 32, 24), K.mHair).scale.z = 0.7;
    for (let i = 0; i < 46; i++) {
      const a0 = i * 2.4,
        r = 0.05 + 0.11 * Math.sqrt(i / 46),
        q = [],
        rr = [];
      for (let j = 0; j <= 14; j++) {
        const u = j / 14,
          a = a0 + u * 2.2,
          z =
            Math.sqrt(Math.max(0, 0.026 - r * r * 0.8)) * 0.95 +
            0.012 * Math.sin(u * 3.14);
        q.push(
          V(
            Math.cos(a) * r * (1 + 0.12 * u),
            Math.sin(a) * r * (1 + 0.12 * u),
            z,
          ),
        );
        rr.push(0.02 * Math.sin(0.25 + u * 2.6));
      }
      new Tube(14, 8, K.mHair, b).set(q, rr);
    }
  },
  curls(K) {
    const l = L(0.64, 0.42, -0.45);
    cap(K, l, 1.05);
    comb(K, {
      n: 1500,
      where: (d, az) => d.y > l(az) + 0.02,
      flow: (d, az, u) => V(d.x, 0.35 - u * 1.2, d.z * 0.7),
      len: 0.34,
      r: 0.026,
      lift: 0.3,
      wob: 0.055,
      freq: 13,
      messy: 0.6,
      steps: 26,
      flat: 0.9,
      shell: 0.03,
    });
  },
  thin(K) {
    const l = (az) => {
      const a = Math.abs(az);
      return a < 1.12
        ? 0.9
        : a < 1.5
          ? lerp(0.62, 0.02, ss(1.15, 1.35, a))
          : lerp(0.02, -0.48, ss(1.62, 2.1, a));
    };
    cap(K, (az) => l(az) + 0.02, 1.006);
    comb(K, {
      n: 1700,
      where: (d, az) => d.y > l(az) + 0.02 && d.y < 0.66,
      flow: () => V(0, -0.75, -0.6),
      len: 0.26,
      r: 0.024,
      lift: 0.045,
      messy: 0.2,
    });
    comb(K, {
      n: 700,
      where: (d, az) => d.y > 0.72 && d.z < 0.42,
      flow: (d) => V(0.35, 0, -1),
      len: 0.4,
      r: 0.022,
      lift: 0.045,
      messy: 0.18,
    });
  },
  shaved(K) {
    K.stubbleTop = 1;
  },
  long(K) {
    const l = L(0.7, 0.45, -0.75);
    cap(K, l);
    const part = (d) => (d.x > 0.05 ? 1 : -1);
    comb(K, {
      n: 2300,
      where: (d, az) => d.y > l(az) + 0.02,
      flow: (d, az, u) =>
        V(
          part(d) * (0.95 - 0.6 * u),
          d.z > 0.5 ? 0.05 - u * 0.4 : -0.3,
          -0.5 * ss(0.2, 0.8, d.z) - 0.1,
        ),
      len: (d) => 1.05 + 0.4 * clamp(d.y),
      r: 0.036,
      lift: 0.07,
      fall: -0.1,
      inward: 0,
      wob: 0.014,
      freq: 7,
      messy: 0.12,
      steps: 26,
    });
  },
};
export const whiskers = (K, full, k = 1) => {
  if (full)
    comb(K, {
      n: 3400,
      where: (d, az) => {
        const v = d.z > 0.2 ? d.y / d.z : -9,
          u = Math.abs(d.x / Math.max(0.2, d.z));
        return (
          d.z > 0.02 &&
          d.y < -0.2 - 0.18 * ss(0.95, 0.5, Math.abs(az)) &&
          d.y > -0.97 &&
          !(u < 0.2 && v > -0.7 && v < -0.43)
        );
      },
      flow: (d) => V(d.x * 0.25, -1, 0.3),
      len: 0.17 * k,
      r: 0.022,
      lift: 0.07,
      messy: 0.35,
    });
  comb(K, {
    n: 9000,
    where: (d) => {
      if (d.z < 0.5) return false;
      const u = Math.abs(d.x / d.z),
        v = d.y / d.z;
      return u < 0.25 && v < -0.405 - 0.14 * u && v > -0.505 - 0.24 * u;
    },
    flow: (d) => V(clamp(d.x * 14, -1, 1), -0.75, 0.1),
    len: 0.115 * k,
    r: 0.017,
    lift: 0.08,
    messy: 0.25,
  });
};
const ear = (K, s) => {
  const e = new THREE.Group(),
    q = V(s, -0.03, -0.1).normalize();
  e.position.copy(q.multiplyScalar(K.R(q, F0) * 0.97));
  e.rotation.set(0, s * rad(68), s * -0.1);
  K.head.add(e);
  e.scale.setScalar(K.earS || 1);
  const m = K.mSkin,
    bowl = add(
      e,
      new THREE.SphereGeometry(1, 28, 20),
      skinMat(K.pink),
      [0, 0, -0.012],
    );
  bowl.scale.set(0.066, 0.1, 0.03);
  const P = [
      [0.045, -0.02],
      [0.05, 0.06],
      [0.03, 0.105],
      [-0.02, 0.118],
      [-0.062, 0.085],
      [-0.072, 0.02],
      [-0.055, -0.045],
      [-0.02, -0.09],
      [0.018, -0.108],
      [0.036, -0.08],
    ].map(([x, y]) => V(x * s * -1, y, 0.012)),
    c = new THREE.CatmullRomCurve3(P).getPoints(40);
  new Tube(40, 12, m, e).set(
    c,
    c.map((_, i) =>
      i > 28 ? lerp(0.016, 0.03, Math.sin(((i - 28) / 12) * 2.6)) : 0.017,
    ),
  );
  add(e, new THREE.SphereGeometry(0.02, 16, 12), m, [
    0.035 * s * -1,
    -0.01,
    0.016,
  ]).scale.y = 1.4;
};
export const glasses = (K, m = brass, w = 0.115, h = 0.095) => {
  const g = (K.specs = new THREE.Group());
  K.head.add(g);
  const e0 = K.eyes[1].e.position,
    z = e0.z + K.er * 1.45;
  for (const s of [-1, 1]) {
    const p = [],
      n = 60;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        q = Math.sin(a);
      p.push(
        V(
          s * (e0.x + 0.006) + Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w,
          e0.y - 0.008 + Math.sign(q) * Math.pow(Math.abs(q), 0.8) * h,
          z -
            0.05 *
              Math.abs(
                Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w * s + e0.x,
              ) **
                2 *
              4,
        ),
      );
    }
    new Tube(n, 10, m, g).set(
      p,
      capR(n, 0.0095, 0.0095).map(() => 0.0095),
    );
    const t = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      t.push(
        V(
          s * lerp(e0.x + w + 0.004, K.a * 1.0, Math.min(1, u * 2.4) ** 0.8),
          e0.y + 0.03 - 0.05 * ss(0.85, 1, u),
          lerp(z - 0.02, -0.08, u),
        ),
      );
    }
    new Tube(20, 8, m, g).set(
      t,
      t.map(() => 0.0085),
    );
    add(
      g,
      new THREE.CylinderGeometry(0.1, 0.1, 0.003, 40),
      std("#ffffff", {
        transparent: true,
        opacity: 0.08,
        roughness: 0.05,
        clearcoat: 1,
      }),
      [s * (e0.x + 0.006), e0.y - 0.008, z - 0.006],
      [Math.PI / 2, 0, 0],
      false,
    ).scale.set(w / 0.1, 1, h / 0.1);
  }
  const p = [];
  for (let i = 0; i <= 12; i++) {
    const u = (i / 12) * 2 - 1;
    p.push(
      V(u * (e0.x + 0.006 - w), e0.y + 0.012 + 0.018 * (1 - u * u), z + 0.004),
    );
  }
  new Tube(12, 8, m, g).set(
    p,
    p.map(() => 0.009),
  );
};
const weave = canvasTex(64, 64, (g) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      g.fillStyle = (i + j) % 2 ? "#a6a6a6" : "#5c5c5c";
      g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6);
    }
});
// a low shoe on a flat sole, under the trouser leg ; person({ boots: true }) keeps the kit's boots
function shoe(L, colour) {
  L.g.children.forEach((c) => (c.visible = false));
  const last = (up, side) => {
    const g = new THREE.SphereGeometry(1, 56, 40),
      p = g.attributes.position,
      sq = (v, k) => Math.sign(v) * Math.abs(v) ** k;
    for (let i = 0; i < p.count; i++) {
      const x = sq(p.getX(i), 0.8),
        y = sq(p.getY(i), 0.75),
        z = sq(p.getZ(i), 0.85),
        toe = ss(-0.1, 0.75, z),
        wide = 0.092 + 0.026 * Math.exp(-(((z - 0.35) / 0.5) ** 2));
      p.setXYZ(
        i,
        x * (wide + side) + 0.012 * L.s * -toe,
        up
          ? 0.036 + Math.max(y, 0) * lerp(0.175, 0.085, toe)
          : 0.018 + y * 0.018,
        0.075 + z * (0.235 + side),
      );
    }
    g.computeVertexNormals();
    return g;
  };
  add(
    L.g,
    last(true, 0),
    std(colour, {
      roughness: 0.55,
      clearcoat: 0.2,
      bumpMap: clayTex,
      bumpScale: 0.6,
    }),
  );
  add(
    L.g,
    last(false, 0.01),
    std("#" + C(colour).multiplyScalar(0.28).getHexString(), {
      roughness: 0.9,
    }),
  );
}
export function person(o = {}) {
  const w = o.w || 1,
    hk = o.head || 0.8,
    top = o.top || "#c98a2e";
  const K = new Adult({
    near: 1,
    eu: 0.315,
    ev: 0.005,
    er: 0.079,
    nv: -0.18,
    mw: 0.2,
    mv: -0.585,
    bu0: 0.12,
    bu1: 0.5,
    bv: 0.195,
    bk: 0.62,
    hs: 0.94,
    al: 0.66,
    ar: 0.1 * w,
    shX: 0.3 * w,
    shY: -0.2,
    collar: o.shirt ? 0.12 : 0.15,
    skin: "#e2a67e",
    pink: "#cf7a5c",
    lip: "#b8604c",
    hair: "#3a241c",
    hairSheen: "#a56a48",
    iris: ["#1a1008", "#6b4a24"],
    lash: "#2a1812",
    stubble: 0,
    sweater: top,
    sleeve: o.sleeve || top,
    trim: o.trim || top,
    cuff: o.cuff || o.trim || top,
    stripes: null,
    profile: [
      [0.12, 0.03],
      [0.18, 0.0],
      [0.27, -0.045],
      [0.35, -0.115],
      [0.388, -0.23],
      [0.385, -0.42],
      [0.36, -0.7],
      [0.365, -0.92],
      [0.355, -1.06],
      [0.32, -1.09],
      [0, -1.09],
    ].map(([r, y]) => [r * (y < -0.02 ? w : 1), y]),
    style(K) {
      CUT[o.cut || "crop"](K);
      if (o.beard) whiskers(K, true, o.beard);
      else if (o.moustache) whiskers(K, false, o.moustache);
    },
    ...o,
  });
  K.head.traverse((q) => {
    if (q.geometry === K.hg) matte(q.material, 5, 3, 0.9);
  });
  matte(K.mSkin, 2, 2, 0.7);
  K.eyes.forEach((E) => {
    Object.assign(E.ball.material, {
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    });
    E.up.material.roughness = 0.88;
    E.gl.scale.setScalar(0.62);
    E.gl2.scale.setScalar(0.5);
  });
  K.nose.visible = false;
  for (const s of [-1, 1]) if (!o.noEars) ear(K, s);
  const lm = std(C(K.lip).multiplyScalar(0.66), { roughness: 0.7 });
  K.lipU.mesh.material = K.lipD.mesh.material = lm;
  // finer cloth than the kit's chunky wool
  const cloth = (m, rx, ry, b) => {
    if (!m || !m.bumpMap) return;
    const t = (o.shirt ? weave : knitTex).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    m.bumpMap = t;
    m.bumpScale = b;
    m.sheen = o.shirt ? 0.15 : 0.5;
  };
  K.torso.children
    .slice(0, 2)
    .forEach((c) => cloth(c.material, 84, 62, o.shirt ? 1 : 3.2));
  K.arms.forEach((A) => {
    cloth(A.sl.mesh.material, 1.8, 1.8, o.shirt ? 1 : 3.2);
    cloth(A.cuff.mesh.material, 1.6, 1.8, o.shirt ? 0.8 : 2.6);
    cloth(A.ball.material, 30, 24, o.shirt ? 1 : 3);
  });
  if (o.shirt) {
    K.torso.children[1].visible = false;
    const m = K.torso.children[0].material;
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(0.17, 0.0);
      sh.lineTo(0.13, -0.13);
      sh.lineTo(0.02, -0.06);
      const c = add(
        K.torso,
        new THREE.ExtrudeGeometry(sh, {
          depth: 0.012,
          bevelEnabled: true,
          bevelSize: 0.008,
          bevelThickness: 0.006,
          bevelSegments: 3,
        }),
        m,
        [0.028 * s, 0.07, 0.168],
      );
      c.scale.x = s;
      c.rotation.set(-0.45, s * 0.35, s * -0.35);
    }
    // the collar stands round the neck and folds over, open under the chin
    const fold = [
      [0.148, -0.02],
      [0.143, 0.05],
      [0.15, 0.088],
      [0.164, 0.09],
      [0.182, 0.045],
      [0.197, -0.005],
    ].map((q) => new THREE.Vector2(...q));
    const band = m.clone();
    band.side = THREE.DoubleSide;
    add(
      K.torso,
      new THREE.LatheGeometry(fold, 60, 0.3, Math.PI * 2 - 0.6),
      band,
    ).scale.z = 0.98;
    for (let i = 0; i < 6; i++) {
      const y = -0.12 - i * 0.16;
      add(
        K.torso,
        new THREE.CylinderGeometry(0.016, 0.016, 0.012, 20),
        std("#f3ead8", { roughness: 0.4 }),
        [0, y, 0.84 * (y > -0.2 ? 0.345 : 0.392) * w - 0.0],
        [Math.PI / 2, 0, 0],
      );
    }
  }
  K.legs = new Legs(K, {
    hipY: -1.0,
    leg: 0.99,
    col: o.trousers || "#39445a",
    boot: o.shoes || "#4a2a1e",
    w: 0.86 * w,
    hem: o.boots ? 0 : 0.12,
  });
  if (!o.boots) K.legs.L.forEach((L) => shoe(L, o.shoes || "#4a2a1e"));
  {
    const m = K.legs.hips.material,
      t = weave.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 30);
    t.needsUpdate = true;
    m.bumpMap = t;
    m.bumpScale = 1.2;
    m.sheen = 0.6;
    m.sheenRoughness = 0.6;
    m.sheenColor = C(o.trousers || "#39445a").lerp(C("#ffffff"), 0.35);
  }
  if (o.glasses)
    glasses(
      K,
      o.glasses === true
        ? brass
        : std(o.glasses, { roughness: 0.35, clearcoat: 0.5 }),
    );
  const pose = K.pose.bind(K);
  K.pose = (p) => {
    pose(p);
    K.head.scale.multiplyScalar(hk);
    K.S.updateMatrixWorld(true);
  };
  K.S.scale.setScalar(o.scale || 1);
  return K;
}

// A cardigan or jacket: two open fronts over what is underneath, with lapels. Pass knit(colour) as `mat` for wool.
export function jacket(K, c, o = {}) {
  const m =
      o.mat ||
      std(c, {
        roughness: 0.95,
        bumpMap: clayTex,
        bumpScale: 1.2,
        side: THREE.DoubleSide,
        sheen: 0.4,
        sheenColor: C(c),
      }),
    soft = m.clone(),
    pr = K.profile,
    R = (y) => {
      for (let i = 0; i < pr.length - 1; i++)
        if (y <= pr[i][1] && y >= pr[i + 1][1])
          return lerp(
            pr[i][0],
            pr[i + 1][0],
            (pr[i][1] - y) / (pr[i][1] - pr[i + 1][1] || 1),
          );
      return pr[pr.length - 3][0];
    };
  soft.side = THREE.DoubleSide;
  soft.color.multiplyScalar(1.12);
  const g = new THREE.PlaneGeometry(1, 1, 90, 40),
    p = g.attributes.position,
    open = o.open ?? 0.42,
    y1 = o.y1 ?? -1.16;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = 0.5 - p.getY(i),
      y = lerp(0.005, y1, v ** 1.25),
      gap = open * (0.45 + 0.55 * v),
      a = lerp(gap, Math.PI * 2 - gap, u),
      r =
        R(Math.max(y, -1.0)) +
        0.035 +
        0.02 * v * v +
        0.008 * Math.sin(a * 9) * v;
    p.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r * 0.86);
  }
  g.computeVertexNormals();
  add(K.torso, g, m);
  for (const s of [-1, 1]) {
    const q = [],
      n = 24;
    for (let i = 0; i <= n; i++) {
      const v = i / n,
        y = lerp(0.01, y1, v),
        gap = open * (0.45 + 0.55 * v),
        r = R(Math.max(y, -1.0)) + 0.045 + 0.02 * v * v;
      q.push(V(s * Math.sin(gap) * r, y, Math.cos(gap) * r * 0.86));
    }
    new Tube(n, 10, o.edge || m, K.torso, 0.5).set(
      q,
      capR(n, o.lapel || 0.026, 0.024),
    );
    if (o.lapels === false) continue;
    // a lapel folded back over the chest, widest at the notch
    const l = new THREE.PlaneGeometry(1, 1, 10, 30),
      lp = l.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const u = lp.getX(i) + 0.5,
        v = 0.5 - lp.getY(i),
        y = lerp(-0.01, y1 * 0.56, v),
        w = v / 0.56,
        wide = 0.36 * (v < 0.22 ? lerp(0.75, 1, v / 0.22) : (1 - v) / 0.78),
        a = open * (0.45 + 0.31 * v) - 0.02 + wide * u,
        r = R(y) + 0.05 + 0.02 * Math.sin(u * 3.1);
      lp.setXYZ(i, s * Math.sin(a) * r, y, Math.cos(a) * r * 0.86);
    }
    l.computeVertexNormals();
    add(K.torso, l, soft);
  }
  if (o.lapels !== false) {
    const q = [];
    for (let i = 0; i <= 40; i++) {
      const a = lerp(0.5, Math.PI * 2 - 0.5, i / 40);
      q.push(
        V(
          Math.sin(a) * 0.225,
          0.0 + 0.045 * ss(0.9, 2.2, Math.min(a, Math.PI * 2 - a)),
          Math.cos(a) * 0.2,
        ),
      );
    }
    new Tube(40, 14, soft, K.torso, 0.5).set(
      q,
      q.map((_, i) => 0.058 * Math.min(1, 0.2 + Math.min(i, 40 - i) / 9)),
    );
  }
  if (o.sleeves !== false)
    K.arms.forEach((A) => {
      A.sl.mesh.material = A.ball.material = m;
      if (A.sl2) A.sl2.mesh.material = m;
    });
  return m;
}

export const knit = (c) => {
  const m = wool(c, 3.2);
  m.bumpMap.repeat.set(60, 34);
  m.side = THREE.DoubleSide;
  return m;
};

// Six different people to start from. Change them until they belong to this story: person({ ...LOOKS[0], top: "#345" })
export const LOOKS = [
  {
    top: "#8f3a34",
    cut: "bob",
    jaw: 0.1,
    chin: 0.3,
    lips: 1,
    noseL: 0.76,
    noseW: 0.98,
    bk: 0.5,
    hair: "#7a3a1e",
    hairSheen: "#ff9a5a",
    skin: "#efbd9a",
    pink: "#e08a6a",
    iris: ["#12241c", "#5a8a6a"],
    shoes: "#8a3b2c",
    trousers: "#33425e",
  },
  {
    top: "#7f9db0",
    shirt: true,
    shoes: "#33231c",
    cut: "shaved",
    beard: 1,
    jaw: 0.9,
    lips: 1,
    noseW: 1.3,
    bk: 0.8,
    hair: "#2b1b16",
    hairSheen: "#7a4a38",
    skin: "#8b6043",
    pink: "#8f5a40",
    trousers: "#7d6547",
    w: 1.12,
  },
  {
    top: "#c7b48a",
    cut: "bun",
    jaw: 0.2,
    age: 1,
    chin: 0.4,
    noseL: 0.88,
    bk: 0.5,
    glasses: "#7a2f2a",
    hair: "#d8d2c8",
    hairSheen: "#ffffff",
    skin: "#e8b08c",
    pink: "#d9805f",
    iris: ["#15262c", "#5a8c94"],
    shoes: "#5c5f62",
    trousers: "#6d4a4a",
  },
  {
    top: "#5b6b3c",
    cut: "curls",
    jaw: 0.2,
    lips: 1.2,
    noseL: 0.78,
    noseW: 1.2,
    chin: 0.4,
    bk: 0.55,
    hair: "#231714",
    hairSheen: "#6a4030",
    skin: "#7d553c",
    pink: "#865039",
    shoes: "#a8702f",
    trousers: "#3d5674",
  },
  {
    top: "#7d5a86",
    cut: "long",
    jaw: 0.15,
    chin: 0.35,
    lips: 0.8,
    noseL: 0.84,
    bk: 0.5,
    glasses: true,
    hair: "#b9803e",
    hairSheen: "#ffd08a",
    skin: "#f0c3a2",
    pink: "#e08c6e",
    iris: ["#14202c", "#4f7a9a"],
    shoes: "#2a2a30",
    trousers: "#8d8376",
  },
  {
    top: "#b8622f",
    cut: "thin",
    moustache: 0.9,
    jaw: 0.9,
    chub: 0.5,
    noseW: 1.2,
    bk: 0.8,
    hair: "#5a5550",
    hairSheen: "#d8d0c8",
    skin: "#c98a62",
    pink: "#bb6446",
    shirt: true,
    shoes: "#4a2a1e",
    trousers: "#38424a",
    w: 1.08,
  },
];
