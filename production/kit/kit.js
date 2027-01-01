// Maths, keyed timing, textures, tubes and the puppet rig.
// Every puppet lives in its own group (S), origin at the feet, facing +z, so poses are authored in the puppet's own space.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const [W, H] = window.SIZE || [1280, 720],
  FPS = 24;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const lerp = (a, b, u) => a + (b - a) * u;
const rad = (d) => (d * Math.PI) / 180;
// How finely people are made. 1 for anybody we get close to, less for people far away. Set it before person().
const DETAIL = { q: 1 },
  seg = (n, min = 6) => Math.max(min, 2 * Math.round((n * DETAIL.q) / 2));
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// ---------- timing: "at `start`, over `dur`, go to `value`" ----------
const EASE = {
  io: (u) => u * u * (3 - 2 * u),
  out: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  snap: (u) => {
    const k = 1.9;
    const w = u - 1;
    return 1 + w * w * ((k + 1) * w + k);
  }, // slight overshoot
  lin: (u) => u,
};
function M(t, v0, moves) {
  let v = v0;
  for (const [s, d, to, e] of moves) {
    if (t < s) break;
    const u = EASE[e || "io"](clamp((t - s) / d));
    v = Array.isArray(to) ? to.map((x, i) => lerp(v[i], x, u)) : lerp(v, to, u);
  }
  return v;
}
const blinkAt = (t, list) => {
  let b = 0;
  for (const s of list) {
    const d = t - s;
    if (d > 0 && d < 0.24)
      b = Math.max(
        b,
        d < 0.07 ? d / 0.07 : d < 0.11 ? 1 : 1 - (d - 0.11) / 0.13,
      );
  }
  return b;
};
const osc = (t, a, b, f, amp) =>
  t < a || t > b
    ? 0
    : Math.sin((t - a) * f * Math.PI * 2) *
      amp *
      Math.min(1, (t - a) * 6, (b - t) * 6);

// ---------- textures ----------
function canvasTex(w, h, draw, srgb) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function blobs(g, w, h, n, r0, r1, a) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      r = lerp(r0, r1, rnd()),
      v = rnd() > 0.5 ? 255 : 0;
    for (const ox of [-w, 0, w])
      for (const oy of [-h, 0, h]) {
        if (x + ox < -r || x + ox > w + r || y + oy < -r || y + oy > h + r)
          continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        q.addColorStop(0, `rgba(${v},${v},${v},${a})`);
        q.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = q;
        g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
  }
}
const clayTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, w, h);
  blobs(g, w, h, 500, 10, 50, 0.12);
  blobs(g, w, h, 2500, 1, 5, 0.16);
});
const crustTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, w, h);
  blobs(g, w, h, 1500, 2, 10, 0.35);
});
const knitTex = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = "#202020";
  g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let k = 0; k < 6; k++) {
    const a = 60 + k * 36;
    g.strokeStyle = `rgb(${a},${a},${a})`;
    g.lineWidth = 22 - k * 3.6;
    for (const oy of [-64, 0, 64]) {
      g.beginPath();
      g.moveTo(14, 4 + oy);
      g.lineTo(27, 50 + oy);
      g.stroke();
      g.beginPath();
      g.moveTo(50, 4 + oy);
      g.lineTo(37, 50 + oy);
      g.stroke();
    }
  }
});
const woodTex = (base, dark, planks) =>
  canvasTex(
    1024,
    1024,
    (g, w, h) => {
      const n = planks,
        ph = h / n;
      for (let p = 0; p < n; p++) {
        g.save();
        g.beginPath();
        g.rect(0, p * ph, w, ph);
        g.clip();
        g.fillStyle = base;
        g.fillRect(0, p * ph, w, ph);
        g.fillStyle = dark;
        g.globalAlpha = rnd() * 0.12;
        g.fillRect(0, p * ph, w, ph);
        for (let i = 0; i < 60; i++) {
          g.globalAlpha = 0.03 + rnd() * 0.11;
          g.strokeStyle = dark;
          g.lineWidth = 0.7 + rnd() * 3;
          const y = p * ph + rnd() * ph,
            a = rnd() * 8,
            f = 1 + rnd() * 2,
            q = rnd() * 6;
          g.beginPath();
          for (let x = 0; x <= w; x += 16)
            g.lineTo(x, y + Math.sin((x / w) * 6.283 * Math.round(f) + q) * a);
          g.stroke();
        }
        g.globalAlpha = 0.5;
        g.fillStyle = dark;
        g.fillRect(0, p * ph, w, 2.2);
        g.restore();
      }
    },
    true,
  );

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.setSize(W, H, false);
document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = true;
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.14;
const cam = new THREE.PerspectiveCamera(28, W / H, 0.12, 400);

const std = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color: C(color), roughness: 0.7, ...o });
function add(parent, geo, mat, p, r, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  if (p) m.position.set(...p);
  if (r) m.rotation.set(...r);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d, r = 0.02) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

// ---------- dynamic tube (sleeves, fingers, brows, lips, hair) ----------
class Tube {
  constructor(n, k, mat, parent = scene, flat = 1, wrapUV = [1, 1]) {
    this.n = n;
    this.k = k;
    this.flat = flat;
    this.uvS = wrapUV;
    const c = (n + 1) * (k + 1);
    this.P = new Float32Array(c * 3);
    this.N = new Float32Array(c * 3);
    this.U = new Float32Array(c * 2);
    const idx = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const a = i * (k + 1) + j,
          b = a + k + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.N, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(this.U, 2));
    g.setIndex(idx);
    this.mesh = add(parent, g, mat);
    this.mesh.frustumCulled = false;
  }
  set(pts, rs, up = V(0, 1, 0)) {
    const { n, k, P, N, U } = this;
    let len = 0;
    const T = V(),
      A = V(),
      B = V(),
      q = V();
    let pa = null;
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n, i + 1)];
      T.subVectors(b, a);
      const dl = T.length() || 1e-6;
      T.divideScalar(dl);
      if (!pa) {
        A.crossVectors(up, T);
        if (A.lengthSq() < 1e-4) A.crossVectors(V(1, 0, 0), T);
        A.normalize();
      } else {
        A.copy(pa).addScaledVector(T, -pa.dot(T)).normalize();
      }
      pa = A.clone();
      B.crossVectors(T, A);
      const dr = clamp(
        (rs[Math.min(n, i + 1)] - rs[Math.max(0, i - 1)]) / dl,
        -3,
        3,
      );
      if (i) len += pts[i].distanceTo(pts[i - 1]);
      for (let j = 0; j <= k; j++) {
        const th = (j / k) * Math.PI * 2,
          c = Math.cos(th),
          s = Math.sin(th),
          o = i * (k + 1) + j;
        q.set(0, 0, 0)
          .addScaledVector(A, c * rs[i])
          .addScaledVector(B, s * rs[i] * this.flat);
        P[o * 3] = pts[i].x + q.x;
        P[o * 3 + 1] = pts[i].y + q.y;
        P[o * 3 + 2] = pts[i].z + q.z;
        q.set(0, 0, 0)
          .addScaledVector(A, c * this.flat)
          .addScaledVector(B, s)
          .addScaledVector(T, -dr)
          .normalize();
        N[o * 3] = q.x;
        N[o * 3 + 1] = q.y;
        N[o * 3 + 2] = q.z;
        U[o * 2] = (j / k) * this.uvS[0];
        U[o * 2 + 1] = len * this.uvS[1];
      }
    }
    for (const a of ["position", "normal", "uv"])
      this.g.attributes[a].needsUpdate = true;
    return this;
  }
}
const capR = (n, r0, r1) => {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      r = lerp(r0, r1, u);
    const e = Math.min(u, 1 - u) * n;
    o.push(
      r *
        Math.sqrt(clamp(1 - Math.pow(1 - Math.min(1, e / 2.4), 2), 0.0004, 1)),
    );
  }
  return o;
};
function curve3(a, m, b, n) {
  // rounded bend through m
  const o = [];
  const c = V()
    .copy(m)
    .multiplyScalar(2)
    .addScaledVector(a, -0.5)
    .addScaledVector(b, -0.5);
  c.lerp(m, 0.45);
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      w = 1 - u;
    o.push(
      V()
        .addScaledVector(a, w * w)
        .addScaledVector(c, 2 * u * w)
        .addScaledVector(b, u * u),
    );
  }
  return o;
}
function ik(a, b, l1, l2, pole) {
  // middle joint
  const d = V().subVectors(b, a);
  let L = d.length();
  d.normalize();
  const S = Math.max(1, L / ((l1 + l2) * 0.995));
  l1 *= S;
  l2 *= S;
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = V().copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  return V().copy(a).addScaledVector(d, x).addScaledVector(p, h);
}

// ---------- characters ----------
const skinMat = (c = "#ffffff", o = {}) =>
  std(c, {
    roughness: 0.62,
    bumpMap: clayTex,
    bumpScale: 0.45,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: C("#ff7a50"),
    ...o,
  });
const hairMat = (c, s = "#ffa050") =>
  std(c, {
    roughness: 0.6,
    bumpMap: clayTex,
    bumpScale: 0.5,
    sheen: 0.4,
    sheenColor: C(s),
    sheenRoughness: 0.4,
  });
const mLip = std("#a94a35", { roughness: 0.5 });

function eyeMat(iris) {
  const m = std("#ffffff", {
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  m.userData.u = {
    uP: { value: 1 },
    uA: { value: C(iris[0]) },
    uB: { value: C(iris[1]) },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vO;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvO=position;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vO; uniform float uP; uniform vec3 uA,uB;",
      )
      .replace(
        "#include <color_fragment>",
        `
      float an=acos(clamp(normalize(vO).z,-1.,1.)); float ir=.70, pu=.37*uP;
      float az=atan(vO.y,vO.x); float fib=.5+.5*sin(az*23.+sin(az*7.)*2.);
      vec3 iris=mix(uA,uB,smoothstep(pu,ir,an)*(.7+.3*fib)); iris*=1.+.5*smoothstep(.2,-.6,normalize(vO).y/ir);
      iris=mix(iris,vec3(.035,.014,.006),smoothstep(ir-.09,ir-.01,an));
      vec3 col=mix(vec3(1.,.985,.95),iris,1.-smoothstep(ir-.012,ir+.012,an)); col=mix(col,vec3(.006,.004,.004),1.-smoothstep(pu-.012,pu+.012,an));
      diffuseColor.rgb=col;`,
      );
  };
  return m;
}

const LASH = 2.15;
class Kid {
  constructor(o) {
    Object.assign(this, o);
    this.cheat = o.cheat ?? 0.72; // 0 turns it off ; see the gaze below
    const S = (this.S = new THREE.Group());
    (o.world || scene).add(S);
    const head = (this.head = new THREE.Group());
    head.rotation.order = "YXZ";
    S.add(head);
    const mSkin = (this.mSkin = skinMat(o.skin)),
      mHair = (this.mHair = hairMat(o.hair, o.hairSheen)),
      mPink = skinMat(o.pink);
    // head mesh, re-evaluated from R() as cheeks & jaw move
    const g = (this.hg = new THREE.SphereGeometry(1, 96, 72));
    g.rotateY(-Math.PI / 2); // seam to the back
    this.dirs = Float32Array.from(g.attributes.position.array);
    const n = g.attributes.position.count;
    g.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    );
    this.face = { puffL: 0, puffR: 0, smile: 0, open: 0 };
    add(head, g, skinMat("#ffffff", { vertexColors: true }));
    this.shape(true);
    // eyes
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group();
      const d = this.F(s * o.eu, o.ev).multiplyScalar(0.9);
      e.position.copy(d);
      head.add(e);
      const ball = add(
        e,
        new THREE.SphereGeometry(o.er, 48, 32),
        eyeMat(o.iris),
      );
      const up = add(
        e,
        new THREE.SphereGeometry(
          o.er * 1.075,
          40,
          20,
          0,
          6.2832,
          0,
          Math.PI / 2,
        ),
        std(o.skin, {
          roughness: 0.6,
          side: THREE.DoubleSide,
          sheen: 0.5,
          sheenColor: C("#ff7a50"),
        }),
      );
      const lash = add(
        up,
        // open toward the nose, where a full ring would draw a line across the skin
        new THREE.TorusGeometry(o.er * 1.072, 0.0085, 8, 40, LASH).rotateZ(
          s > 0 ? 0 : Math.PI - LASH,
        ),
        std(o.lash || "#3a2018"),
        null,
        [Math.PI / 2, 0, 0],
      );
      const lo = add(
        e,
        new THREE.SphereGeometry(
          o.er * 1.06,
          40,
          20,
          0,
          6.2832,
          Math.PI / 2,
          Math.PI / 2,
        ),
        up.material,
      );
      up.rotation.order = lo.rotation.order = "ZXY";
      const gl = add(
        e,
        new THREE.SphereGeometry(o.er * 0.15, 16, 12),
        new THREE.MeshBasicMaterial({ color: C("#fff").multiplyScalar(1.5) }),
        null,
        null,
        false,
      );
      const gl2 = add(
        e,
        new THREE.SphereGeometry(o.er * 0.07, 12, 8),
        new THREE.MeshBasicMaterial({
          color: C("#ffe9c8").multiplyScalar(0.9),
        }),
        null,
        null,
        false,
      );
      return { s, e, ball, up, lo, gl, gl2 };
    });
    this.brows = [-1, 1].map((s) => new Tube(14, 12, mHair, head, 0.75));
    // nose, ears, freckles
    const np = this.F(0, o.nv).multiplyScalar(1.03);
    this.nose = add(
      head,
      new THREE.SphereGeometry(o.nr, 32, 24),
      mPink,
      np.toArray(),
    );
    this.nose.scale.set(...(o.ns || [1.12, 0.92, 0.95]));
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      const q = V(s, -0.02, -0.02).normalize();
      e.position.copy(q.multiplyScalar(this.R(q, this.face) * 0.985));
      e.rotation.set(0, s * rad(62), s * -0.12);
      head.add(e);
      const a = add(e, new THREE.SphereGeometry(o.earR, 28, 20), mSkin);
      a.scale.set(0.82, 1.05, 0.42);
      const b = add(e, new THREE.SphereGeometry(o.earR * 0.62, 24, 16), mPink, [
        0,
        0,
        o.earR * 0.27,
      ]);
      b.scale.set(0.8, 1.05, 0.4);
    }
    // mouth: strip + lip line, regenerated on the face surface each step
    const NM = (this.NM = 34),
      MM = (this.MM = 8),
      mg = (this.mg = new THREE.BufferGeometry());
    mg.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array((NM + 1) * (MM + 1) * 3), 3),
    );
    mg.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array((NM + 1) * (MM + 1) * 3), 3),
    );
    const ix = [];
    for (let i = 0; i < NM; i++)
      for (let j = 0; j < MM; j++) {
        const a = i * (MM + 1) + j,
          b = a + MM + 1;
        ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    mg.setIndex(ix);
    this.mMouth = add(
      head,
      mg,
      std("#fff", {
        vertexColors: true,
        roughness: 0.5,
        side: THREE.DoubleSide,
      }),
      null,
      null,
      false,
    );
    this.mMouth.frustumCulled = false;
    this.lipU = new Tube(NM, 8, mLip, head);
    this.lipD = new Tube(NM, 8, mLip, head);
    // hair
    this.hair = new THREE.Group();
    head.add(this.hair);
    this.tips = [];
    o.style(this);
    // body
    const tor = (this.torso = new THREE.Group());
    tor.rotation.order = "YXZ";
    S.add(tor);
    const kt = knitTex.clone();
    kt.repeat.set(1, 1);
    kt.needsUpdate = true;
    const st = o.stripes
      ? canvasTex(
          8,
          512,
          (g, w, h) => {
            g.fillStyle = o.sweater;
            g.fillRect(0, 0, w, h);
            g.fillStyle = o.stripes;
            for (let i = 0; i < 8; i++) g.fillRect(0, i * 64, w, 26);
          },
          true,
        )
      : null;
    const tb = knitTex.clone();
    tb.repeat.set(46, 34);
    tb.needsUpdate = true;
    const mT = std(st ? "#fff" : o.sweater, {
      roughness: 1,
      bumpMap: tb,
      bumpScale: 5,
      map: st || null,
      sheen: 0.35,
      sheenColor: C(o.sweater),
      sheenRoughness: 0.8,
    });
    const tg = new THREE.LatheGeometry(
      o.profile
        .slice()
        .reverse()
        .map((p) => new THREE.Vector2(...p)),
      72,
    );
    {
      const p = tg.attributes.position,
        uv = tg.attributes.uv;
      const y0 = o.profile[0][1];
      for (let i = 0; i < p.count; i++) uv.setY(i, (y0 - p.getY(i)) / 1.4);
    }
    const tm = add(tor, tg, mT);
    tm.scale.z = 0.84;
    const rib = add(
      tor,
      new THREE.TorusGeometry(o.collar, 0.055, 16, 60),
      std(o.trim, { roughness: 1, bumpMap: tb, bumpScale: 4 }),
      [0, 0.0, 0],
      [Math.PI / 2, 0, 0],
    );
    rib.scale.z = 1.35;
    add(
      tor,
      new THREE.CylinderGeometry(0.13, 0.15, 0.4, 28),
      mSkin,
      [0, 0.1, 0],
    );
    const ta = knitTex.clone();
    ta.repeat.set(1, 1);
    ta.needsUpdate = true;
    const sa = st ? st.clone() : null;
    if (sa) {
      sa.repeat.set(1, ((1 / 1.4) * 1) / 24);
      sa.needsUpdate = true;
    }
    const mA = std(st ? "#fff" : o.sleeve || o.sweater, {
      roughness: 1,
      bumpMap: ta,
      bumpScale: 5,
      map: sa,
      sheen: 0.35,
      sheenColor: C(o.sweater),
      sheenRoughness: 0.8,
    });
    this.arms = [0, 1].map((i) => ({
      sl: new Tube(30, 24, mA, S, 1, [16, 24]),
      cuff: new Tube(
        8,
        24,
        std(o.cuff || o.trim, { roughness: 1, bumpMap: ta, bumpScale: 4 }),
        S,
        1,
        [14, 24],
      ),
      ball: add(
        S,
        new THREE.SphereGeometry(o.ar * 1.32, 32, 24),
        std(st ? o.trim : o.sleeve || o.sweater, {
          roughness: 1,
          bumpMap: tb,
          bumpScale: 4,
        }),
      ),
      wr: new Tube(4, 14, o.glove || mSkin, S),
      palm: add(S, new THREE.SphereGeometry(1, 32, 24), o.glove || mSkin),
      f: [0, 1, 2, 3].map(() => new Tube(14, 14, o.glove || mSkin, S)),
    }));
  }
  R(d, f) {
    const { a, b, c } = this;
    const y = d.y;
    let r = 1 / Math.sqrt((d.x / a) ** 2 + (y / b) ** 2 + (d.z / c) ** 2);
    const L = Math.hypot(d.x + 0.6, y + 0.4 - f.smile * 0.07, d.z - 0.7),
      Q = Math.hypot(d.x - 0.6, y + 0.4 - f.smile * 0.07, d.z - 0.7),
      s2 = 2 * 0.3 * 0.3;
    r +=
      (this.chub + f.smile * 0.022 + f.puffL * 0.15) * Math.exp((-L * L) / s2) +
      (this.chub + f.smile * 0.022 + f.puffR * 0.15) * Math.exp((-Q * Q) / s2);
    r +=
      (0.018 + f.open * 0.05) *
      Math.exp(-(d.x ** 2 + (y + 0.8) ** 2 + (d.z - 0.6) ** 2) / 0.16);
    r -=
      0.02 *
      Math.exp(-(d.x ** 2 * 0.6 + (y - 0.2) ** 2 * 5 + (d.z - 1) ** 2) / 0.3);
    return r;
  }
  F(u, v, k = 1) {
    const d = V(u, v, 1).normalize();
    return d.multiplyScalar(this.R(d, this.face) * k);
  }
  shape(force) {
    const f = this.face,
      key = [f.puffL, f.puffR, f.smile, f.open].map((x) => x.toFixed(3)).join();
    if (key === this.key && !force) return;
    this.key = key;
    const P = this.hg.attributes.position,
      D = this.dirs,
      K = this.hg.attributes.color,
      d = V(),
      sk = C(this.skin),
      pk = C(this.pink);
    for (let i = 0; i < P.count; i++) {
      d.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]);
      const r = this.R(d, f);
      P.setXYZ(i, d.x * r, d.y * r, d.z * r);
      const q =
        Math.exp(
          -(
            (Math.abs(d.x) - 0.62) ** 2 +
            (d.y + 0.33) ** 2 +
            (d.z - 0.7) ** 2
          ) / 0.07,
        ) * 0.6;
      K.setXYZ(
        i,
        lerp(sk.r, pk.r, q),
        lerp(sk.g, pk.g, q),
        lerp(sk.b, pk.b, q),
      );
    }
    P.needsUpdate = K.needsUpdate = true;
    this.hg.computeVertexNormals();
  }
  lock(d0, d1, r, o = {}) {
    // sculpted clump along the skull from dir d0 to d1
    const n = 18,
      pts = [],
      rs = [],
      a = V(...d0).normalize(),
      b = V(...d1).normalize(),
      f0 = { puffL: 0, puffR: 0, smile: 0, open: 0 };
    const k0 = o.k0 ?? 1.03,
      k1 = o.k1 ?? 1.05,
      arch = o.arch ?? 0.05,
      side = V().crossVectors(a, b).normalize();
    const ang = a.angleTo(b),
      sn = Math.sin(ang);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const d = V()
        .addScaledVector(a, Math.sin((1 - u) * ang) / sn)
        .addScaledVector(b, Math.sin(u * ang) / sn)
        .addScaledVector(side, (o.sweep || 0) * Math.sin(u * 2.6))
        .normalize();
      pts.push(
        d
          .clone()
          .multiplyScalar(
            this.R(d, f0) * (lerp(k0, k1, u) + arch * Math.sin(u * Math.PI)),
          ),
      );
      if (o.flick) pts[i].addScaledVector(V(...o.flick), u * u * u);
      rs.push(
        r *
          Math.sqrt(clamp(u * 5, 0.02, 1)) *
          Math.pow(1 - Math.pow(u, 2.6), 0.7) +
          0.002,
      );
    }
    const t = new Tube(
      n,
      14,
      o.mat || this.mHair,
      o.parent || this.hair,
      o.flat ?? 0.55,
    );
    t.set(
      pts,
      rs,
      pts[8]
        .clone()
        .normalize()
        .cross(V().subVectors(pts[9], pts[7]))
        .cross(V().subVectors(pts[9], pts[7])),
    );
    return t;
  }
  mouth(m) {
    // m: x, y, w, smile, open, pucker, skew
    const { NM, MM } = this,
      P = this.mg.attributes.position,
      K = this.mg.attributes.color;
    const w = this.mw * m.w * (1 - 0.62 * m.pucker),
      up = [],
      dn = [];
    const op = m.open * 0.5 + m.pucker * 0.085,
      bv = this.mv + m.y + m.smile * -0.01;
    const dark = C("#3a0d0c"),
      ton = C("#c9484c"),
      tee = C("#f4ead6");
    for (let i = 0; i <= NM; i++) {
      const s = (i / NM) * 2 - 1,
        e = Math.pow(Math.max(0, 1 - s * s), m.pucker > 0.3 ? 0.5 : 0.62),
        x = m.x + s * w,
        cy =
          bv + m.smile * 0.13 * (s * s - 0.35) * (w / 0.3) + m.skew * s * 0.06;
      const yu = cy + op * e * (0.3 + m.pucker * 0.25),
        yd = cy - op * e * (0.75 - m.pucker * 0.2);
      up.push(this.F(x, yu, 1.004));
      dn.push(this.F(x, yd, 1.004));
      for (let j = 0; j <= MM; j++) {
        const v = lerp(yu, yd, j / MM),
          p = this.F(x, v, 1.003),
          o = i * (MM + 1) + j;
        P.setXYZ(o, p.x, p.y, p.z);
        const dU = yu - v,
          dD = v - yd;
        let c = dark;
        if (m.open > 0.14 && j <= 2 && Math.abs(s) < 0.8) c = tee;
        else if (m.open > 0.14 && j >= 6 && Math.abs(s) < 0.65) c = ton;
        K.setXYZ(o, c.r, c.g, c.b);
      }
    }
    P.needsUpdate = K.needsUpdate = true;
    this.mg.computeVertexNormals();
    const rr = capR(NM, 0.0125, 0.0125);
    this.lipU.set(up, rr);
    this.lipD.set(dn, rr);
  }
  arm(i, h, bend) {
    // h: {p, yaw, pitch, roll, tips:[4 local], feet}
    const A = this.arms[i];
    const E = new THREE.Euler(h.roll || 0, 0, 0, "YZX");
    E.y = h.yaw;
    E.z = h.pitch;
    const Q = new THREE.Quaternion().setFromEuler(E);
    const k = this.hs;
    const L = (x, y, z) =>
      V(x, y, z).multiplyScalar(k).applyQuaternion(Q).add(h.p);
    A.palm.position.copy(h.p);
    A.palm.quaternion.copy(Q);
    A.palm.scale.set(0.105 * k, 0.052 * k, 0.092 * k);
    const s = h.s;
    const roots = [
      [-0.02, -0.012, 0.062 * s],
      [0.075, 0, 0.056 * s],
      [0.088, 0.004, 0],
      [0.075, 0, -0.056 * s],
    ];
    A.f.forEach((T, j) => {
      const r = L(...roots[j]);
      let tip = h.feet && h.feet[j] ? h.feet[j].clone() : L(...h.tips[j]);
      const l = (j ? (h.feet && h.feet[j] ? 0.13 : 0.115) : 0.095) * k;
      const pole = V(
        j ? 0.15 : 0,
        j ? (h.feet ? 0.25 : 1) : 0.35,
        j ? 0 : s,
      ).applyQuaternion(Q);
      const m = ik(r, tip, l, l * 0.95, pole);
      T.set(
        curve3(r, m, tip, 14),
        capR(14, (j ? 0.038 : 0.041) * k, 0.033 * k),
      );
    });
    const wr = L(-0.1, 0.005, 0),
      sh = h.shoulder;
    const cuffEnd = L(-0.1, 0.005, 0),
      back = V(-1, 0, 0).applyQuaternion(Q);
    const w2 = wr.clone().addScaledVector(back, 0.1 * k);
    const el = ik(sh, w2, this.al, this.al, bend);
    if (h.minY !== undefined) el.y = Math.max(el.y, h.minY);
    A.ball.position.copy(sh);
    const pts = curve3(sh, el, w2, 30);
    A.sl.set(
      pts,
      pts.map((_, q) => {
        const u = q / 30;
        return (
          this.ar *
          (lerp(1.25, 0.82, u) + 0.035 * Math.sin(u * 34) * Math.sin(u * 3.1))
        );
      }),
    );
    const cd = V().subVectors(w2, pts[27]).normalize();
    const cp = [];
    for (let q = 0; q <= 8; q++)
      cp.push(
        w2
          .clone()
          .addScaledVector(cd, -0.05 * k)
          .lerp(wr.clone().addScaledVector(back, -0.0), q / 8),
      );
    A.cuff.set(
      cp,
      [0.6, 0.92, 1.02, 1.04, 1.0, 1.04, 1.02, 0.92, 0.62].map(
        (x) => x * this.ar * 0.92,
      ),
    );
    A.wr.set(
      [0, 1, 2, 3, 4].map((q) => V().lerpVectors(cp[5], h.p, q / 4)),
      [0.05, 0.05, 0.05, 0.05, 0.045].map((x) => x * k),
    );
  }
  pose(p) {
    const f = this.face;
    f.puffL = p.puff[0];
    f.puffR = p.puff[1];
    f.smile = Math.max(0, p.m.smile);
    f.open = p.m.open;
    this.shape();
    this.head.position.copy(p.hp);
    this.head.rotation.set(rad(p.pitch), rad(p.yaw), rad(p.roll));
    const sq = p.sq || 0;
    this.head.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    this.S.updateMatrixWorld(true);
    // gaze in head space
    const g = this.head.worldToLocal(V(...p.look));
    const ey = this.eyes[0].e.position;
    g.y -= ey.y;
    g.z -= ey.z;
    const yaw = clamp(Math.atan2(g.x, Math.max(0.02, g.z)), -0.52, 0.52),
      pit = clamp(Math.atan2(-g.y, Math.hypot(g.x, g.z)), -0.6, 0.55);
    const camL = this.head.worldToLocal(cam.position.clone());
    let yw = yaw;
    if (this.cheat) {
      const a = Math.atan2(camL.x, camL.z),
        c = this.cheat + ss(0.7, 1.3, Math.abs(a)) * 0.6;
      yw = clamp(clamp(yaw, a - c, a + c), -0.52, 0.52);
    } // cheat the eyes to the lens, so a sideways look keeps its iris
    this.eyes.forEach((E, i) => {
      E.ball.rotation.set(pit, yw - E.s * 0.05, 0, "YXZ");
      E.ball.material.userData.u.uP.value = p.pupil;
      const rx = p.lid[i],
        up =
          lerp(lerp(-58, -20, clamp(rx * 2)), 20, clamp(rx * 2 - 1)) +
          pit * 57 * 0.35 * (1 - rx),
        lo = lerp(62, 20, Math.max(clamp(rx * 2 - 1), p.squint));
      E.up.rotation.x = rad(up);
      E.lo.rotation.x = rad(Math.max(lo, up));
      E.up.rotation.z = E.s * p.lidTilt * -0.35;
      const c = camL.clone().sub(E.e.position).normalize();
      const G = c
        .clone()
        .multiplyScalar(0.8)
        .add(V(-0.34, 0.46, 0))
        .normalize()
        .multiplyScalar(this.er * 0.985);
      E.gl.position.copy(G);
      E.gl2.position.copy(
        c
          .clone()
          .multiplyScalar(0.9)
          .add(V(0.25, -0.22, 0))
          .normalize()
          .multiplyScalar(this.er * 0.985),
      );
      const lc = V(0, Math.sin(-rad(up)), 1);
      const hid = Math.atan2(G.y, G.z) > -rad(up) - 0.06;
      E.gl.visible = !hid;
      E.gl2.visible = rx < 0.8;
      const pts = [];
      for (let k = 0; k <= 14; k++) {
        const u = k / 14;
        pts.push(
          this.F(
            E.s * lerp(this.bu0, this.bu1, u),
            this.bv +
              p.brow[i] * 0.115 +
              p.browA * 0.11 * (0.5 - u) * 1 +
              0.05 * Math.sin(u * 3.14),
            1.045 + 0.02 * Math.sin(u * 3.14),
          ),
        );
      }
      this.brows[i].set(pts, capR(14, 0.036 * this.bk, 0.024 * this.bk));
    });
    this.mouth(p.m);
    for (const T of this.tips)
      T.g.rotation.set(
        T.r[0] + p.lag[1] * 0.012 * T.k,
        0,
        T.r[2] + p.lag[0] * 0.014 * T.k,
      );
    this.torso.position.copy(p.tp);
    this.torso.rotation.set(p.trot[0], p.trot[1], p.trot[2]);
    this.torso.scale.set(1, 1 + p.breath, 1);
    this.torso.updateMatrix();
    this.S.updateMatrixWorld(true);
    p.hands.forEach((h, i) => {
      h.shoulder = V(
        this.shX * (i ? -1 : 1) * this.near,
        this.shY,
        0.04,
      ).applyMatrix4(this.torso.matrix);
      this.arm(i, h, h.pole);
    });
  }
}

const baseHair = (K, line) => {
  // under-shell that sinks into the skull below the hairline
  const g = new THREE.SphereGeometry(1, 120, 80);
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position,
    d = V(),
    f0 = { puffL: 0, puffR: 0, smile: 0, open: 0 };
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i);
    const az = Math.atan2(d.x, d.z),
      e = ss(line(az) - 0.07, line(az) + 0.1, d.y);
    const r =
      K.R(d, f0) *
      (lerp(0.94, 1.055, e) + 0.009 * e * Math.sin(az * 26 + d.y * 6));
    p.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.computeVertexNormals();
  add(K.hair, g, K.mHair);
};
// ---------- hand poses: tip targets in hand space (x forward, y up, z toward thumb) ----------
const TIPS = {
  point: [
    [0.1, -0.07, 0.06],
    [0.27, -0.15, 0.045],
    [0.125, -0.1, -0.01],
    [0.12, -0.1, -0.06],
  ],
  flat: [
    [0.1, -0.045, 0.135],
    [0.275, -0.04, 0.075],
    [0.3, -0.04, 0],
    [0.27, -0.04, -0.075],
  ],
  edge: [
    [0.08, -0.05, 0.12],
    [0.2, -0.1, 0.07],
    [0.215, -0.1, 0],
    [0.2, -0.1, -0.07],
  ],
  fist: [
    [0.1, -0.07, 0.06],
    [0.12, -0.1, 0.05],
    [0.125, -0.1, 0],
    [0.12, -0.1, -0.05],
  ],
  walk: [
    [0.1, -0.06, 0.05],
    [0.27, -0.17, 0.045],
    [0.24, -0.17, -0.035],
    [0.115, -0.09, -0.055],
  ],
  claw: [
    [0.16, -0.13, 0.11],
    [0.26, -0.11, 0.08],
    [0.28, -0.11, 0],
    [0.25, -0.11, -0.08],
  ],
  pinch: [
    [0.2, -0.055, 0.03],
    [0.245, 0.035, 0.06],
    [0.255, 0.035, 0],
    [0.24, 0.03, -0.06],
  ],
  push: [
    [0.09, -0.06, 0.1],
    [0.25, -0.075, 0.045],
    [0.255, -0.075, -0.015],
    [0.13, -0.09, -0.06],
  ],
};
const tips = (a, b, u, s) =>
  TIPS[a].map((p, i) =>
    [0, 1, 2].map((k) => lerp(p[k], TIPS[b][i][k], u) * (k === 2 ? s : 1)),
  );

const jolt = (t, list, amp, k = 11) => {
  let y = 0;
  for (const [s, a] of list)
    if (t > s)
      y += a * amp * Math.exp(-(t - s) * k) * Math.min(1, (t - s) * 30);
  return y;
};
const mkHand = (x, y, z, side, pose, o = {}) => ({
  p: V(x, y, z),
  yaw: -Math.PI / 2 + (o.in || 0) * side,
  pitch: o.pitch ?? -0.08,
  s: side,
  tips: tips(pose, o.to || pose, o.u || 0, side),
  pole: V(side * 1, o.up ?? 0.1, -0.35).multiplyScalar(1),
  minY: o.minY,
});
const lagFrom = { t: 0 }; // the stage sets this at every cut, so hair never swings from where the last shot left it
function withLag(fn, t) {
  // hair follows late
  const p = fn(t);
  let a = 0,
    b = 0;
  for (let i = 1; i <= 8; i++) {
    const q = fn(Math.max(Math.min(t, lagFrom.t), t - i * 0.035)),
      w = Math.exp(-i * 0.28) * Math.cos(i * 0.75);
    a += (q.yaw - p.yaw) * w;
    b += (q.pitch - p.pitch + (q.hp.y - p.hp.y) * 90) * w;
  }
  p.lag = [clamp(a, -45, 45), clamp(b, -45, 45)];
  return p;
}
// merge every static mesh under g into one mesh per material
function bake(g, into) {
  g.updateMatrixWorld(true);
  const by = new Map();
  g.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return;
    const k = m.material.uuid + m.castShadow + m.receiveShadow;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(m);
  });
  for (const L of by.values()) {
    const gs = L.map((m) => {
      let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      q.applyMatrix4(m.matrixWorld);
      for (const a of Object.keys(q.attributes))
        if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a);
      return q;
    });
    const m = add(
      into,
      mergeGeometries(gs),
      L[0].material,
      null,
      null,
      L[0].castShadow,
    );
    m.receiveShadow = L[0].receiveShadow;
  }
  g.removeFromParent();
}
export {
  DETAIL,
  seg,
  THREE,
  W,
  H,
  FPS,
  V,
  C,
  clamp,
  ss,
  lerp,
  rad,
  rnd,
  EASE,
  M,
  blinkAt,
  osc,
  canvasTex,
  blobs,
  clayTex,
  crustTex,
  knitTex,
  woodTex,
  renderer,
  scene,
  cam,
  std,
  add,
  box,
  RoundedBoxGeometry,
  mergeGeometries,
  Tube,
  capR,
  curve3,
  ik,
  Kid,
  skinMat,
  hairMat,
  baseHair,
  TIPS,
  tips,
  jolt,
  mkHand,
  withLag,
  lagFrom,
  bake,
};
