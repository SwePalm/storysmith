// The people in the seats, seen mostly from behind. Each one is built once, coarsely, then only sways and turns the head.
// The first rows also meet the camera on the stage: they have finer faces that blink, smile and take something in.
import {
  THREE,
  V,
  C,
  clamp,
  lerp,
  rad,
  ss,
  DETAIL,
  mergeGeometries,
  std,
  clayTex,
} from "../../../production/kit/kit.js";
import { person, jacket } from "../../../production/kit/people.js";
import { sit, hand } from "../../../production/kit/poses.js";
import { mouth } from "../../../production/kit/acting.js";
import { room, mirrored } from "./rooms/build.js";
import { SEATS } from "room/room.js";
import { thin } from "./thin.js";
import { PEOPLE, EYES } from "room/look.js";
const S = 0.472;
const h01 = (n) => {
  const x = Math.sin(n * 91.7 + 3.1) * 24634.6345;
  return x - Math.floor(x);
};
const pick = (a, n) => a[Math.floor(h01(n) * a.length)];
// few people, all seen up close: deal the looks out, so nobody is like anybody else
const deal = (a, n, i, step, from) =>
  PEOPLE.close ? a[(n * step + from) % a.length] : pick(a, n * 3 + i);
const SKIN = [
    "#e2a67e",
    "#d79a74",
    "#efbd9a",
    "#8b6043",
    "#6e4a35",
    "#c98a62",
    "#b57d58",
    "#f0c3a2",
  ],
  HAIR = [
    "#2b1b16",
    "#3a241c",
    "#1b1310",
    "#6d5a4a",
    "#8d8781",
    "#7a4a26",
    "#b9905a",
    "#4a3a32",
    "#c9c2b8",
    "#201815",
  ],
  CUTS = [
    "crop",
    "bob",
    "bun",
    "crop",
    "long",
    "thin",
    "crop",
    "curls",
    "bob",
    "bun",
    "shaved",
    "long",
  ];
const glint = new THREE.MeshBasicMaterial({
  color: C("#ffffff").multiplyScalar(0.12),
});
const cloth = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.9,
    bumpMap: clayTex,
    bumpScale: 0.7,
    sheen: 0.7,
    sheenRoughness: 0.55,
    sheenColor: C("#6d7280"),
    side: THREE.DoubleSide,
  }),
  hair = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.48,
    sheen: 0.6,
    sheenRoughness: 0.4,
    sheenColor: C("#8a7f78"),
    side: THREE.DoubleSide,
  });
const FACES = 5; // how many rows are close enough to have a face
const melt = (meshes, inv, cap = 0.2) => {
  const gs = meshes.map((m) => {
    const g = m.geometry.clone(),
      n = g.attributes.position.count,
      c = new Float32Array(n * 3),
      vc = m.material.vertexColors && g.attributes.color,
      col = m.material.color,
      iris = m.material.userData.u,
      p = g.attributes.position;
    for (let i = 0; i < n; i++) {
      let r = col.r,
        gg = col.g,
        b = col.b;
      if (vc) ((r *= vc.getX(i)), (gg *= vc.getY(i)), (b *= vc.getZ(i)));
      if (iris) {
        const a = Math.acos(
          clamp(p.getZ(i) / Math.hypot(p.getX(i), p.getY(i), p.getZ(i)), -1, 1),
        );
        if (a < 0.62) [r, gg, b] = [0.03, 0.017, 0.01];
        else [r, gg, b] = [0.45, 0.42, 0.38];
      }
      // when they're in the dark, skin and pale clothes never compete with the stage
      const top = Math.max(r, gg, b, 1e-4),
        q = (cap * (1 - Math.exp(-top / cap))) / top;
      c.set([r * q, gg * q, b * q], i * 3);
    }
    for (const a of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    g.morphAttributes = {};
    if (!g.attributes.uv)
      g.setAttribute(
        "uv",
        new THREE.BufferAttribute(new Float32Array(n * 2), 2),
      );
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    g.applyMatrix4(M);
    if (M.determinant() < 0) {
      // mirrored pieces turn inside out
      const I = g.index;
      for (let i = 0; i < I.count; i += 3) {
        const a = I.getX(i);
        I.setX(i, I.getX(i + 1));
        I.setX(i + 1, a);
      }
    }
    return g;
  });
  return mergeGeometries(gs);
};
// where every corner of those meshes is now, in the same order
const where = (meshes, inv) => {
  const out = [],
    v = V(),
    M = new THREE.Matrix4();
  for (const m of meshes) {
    M.multiplyMatrices(inv, m.matrixWorld);
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      out.push(...v.fromBufferAttribute(p, i).applyMatrix4(M).toArray());
  }
  return out;
};
const people = [];
export function fill() {
  DETAIL.q = 0.22;
  const world = new THREE.Group();
  SEATS.forEach((seat, n) => {
    if (h01(n + 0.5) < PEOPLE.empty && seat.r > 1) return;
    const hero = seat.r < FACES;
    DETAIL.q = PEOPLE.close ? 0.6 : seat.r < 3 ? 0.46 : hero ? 0.36 : 0.2;
    DETAIL.hair = PEOPLE.close ? 0.65 : seat.r < 3 || seat.r > 9 ? 0.65 : 0.42;
    const cut = deal(CUTS, n, 1, 5, 4),
      man = ["crop", "thin", "shaved"].includes(cut),
      hairC = deal(HAIR, n, 2, 3, 6),
      top = deal(PEOPLE.tops, n, 3, 5, 3),
      K = person({
        world,
        cheat: 0,
        cut,
        hair: hairC,
        hairSheen: "#ffffff",
        skin: deal(SKIN, n, 4, 3, 1),
        top,
        trousers: "#22262e",
        jaw: man ? 0.75 : 0.25,
        w: man ? 1.08 + 0.12 * h01(n + 7) : 0.97 + 0.14 * h01(n + 8),
        a: 0.4,
        head: 0.61,
        hs: 0.9,
        scale: S * (man ? 1.03 : 0.97),
        beard:
          cut === "shaved" || (cut === "crop" && h01(n + 40) > 0.62) ? 1 : 0,
        ...(hero
          ? {
              jaw: (man ? 0.6 : 0.15) + 0.3 * h01(n + 41),
              cheek: h01(n + 42),
              noseL: 0.74 + 0.24 * h01(n + 43),
              noseW: 0.95 + 0.4 * h01(n + 44),
              lips: 0.3 + 0.7 * h01(n + 45),
              chin: 0.2 + 0.6 * h01(n + 46),
              age: h01(n + 47),
            }
          : {}),
        glasses: h01(n + 9) > 0.72 ? "#1c1a1a" : undefined,
        shirt: h01(n + 10) > 0.7,
      });
    if (h01(n + 11) > 1 - PEOPLE.jacketed)
      jacket(K, pick(PEOPLE.jackets, n + 12), { open: 0.4 });
    // hands in the lap, arms crossed, hands on the knees, leaning forward
    const h = 0.95,
      way = PEOPLE.ways?.[n] ?? Math.floor(h01(n + 13) * 4),
      lean = way === 3 ? 0.3 : -0.06 + 0.1 * h01(n + 14),
      y = h + 1.15;
    const hands =
      seat.hands?.(way, S) ||
      [
        [1, -1].map((s) =>
          hand(0.07 * s, h + 0.34, 0.46 + 0.05 * s, s, "fist", {
            to: "flat",
            u: 0.5,
            in: -1.1,
            palm: 0.4,
            up: -1,
          }),
        ),
        [
          hand(-0.14, y - 0.62, 0.42, 1, "fist", {
            to: "flat",
            u: 0.4,
            in: -1.4,
            palm: 0.9,
            up: -0.7,
          }),
          hand(0.12, y - 0.56, 0.47, -1, "fist", {
            to: "flat",
            u: 0.4,
            in: -1.4,
            palm: 0.9,
            up: -0.7,
          }),
        ],
        [1, -1].map((s) =>
          hand(0.24 * s, h + 0.33, 0.62, s, "flat", {
            to: "fist",
            u: 0.3,
            in: -0.3,
            pitch: -0.2,
            up: -1.2,
          }),
        ),
        [1, -1].map((s) =>
          hand(0.08 * s, h + 0.4, 0.74 + 0.05 * s, s, "fist", {
            to: "flat",
            u: 0.5,
            in: -1.1,
            palm: 0.5,
            up: -1,
          }),
        ),
      ][way];
    const as = {
      h,
      lean,
      tw: 0.16 * (h01(n + 15) - 0.5),
      tilt: 0.12 * (h01(n + 16) - 0.5),
      hands,
      fz: 0.75,
      leg: 1.3,
      hy: -0.13,
      look: [0, h + 1.6, 6],
      m: mouth({ smile: 0.1 + 0.2 * h01(n + 48), w: 0.95 }),
      lid: [0.2, 0.2],
      brow: [0.05, 0.05],
    };
    sit(K, as);
    K.S.updateMatrixWorld(true);
    const inside = (m, g) => {
      for (let q = m; q; q = q.parent) if (q === g) return true;
      return false;
    };
    const all = [[], [], []];
    K.S.traverse((m) => {
      if (!m.isMesh || !m.geometry.attributes.position) return;
      for (let q = m; q; q = q.parent) if (!q.visible) return;
      if (m.material.transparent || m.material.isMeshBasicMaterial) return;
      const g =
        inside(m, K.hair) || m.material === K.mHair
          ? 2
          : inside(m, K.head)
            ? 1
            : 0;
      all[g].push(m);
    });
    // the head turns at the top of the neck
    const neck = K.head.position.clone();
    neck.y -= 0.26;
    neck.z -= 0.05;
    K.S.localToWorld(neck);
    const body = new THREE.Group(),
      head = new THREE.Group(),
      toHead = new THREE.Matrix4().makeTranslation(-neck.x, -neck.y, -neck.z);
    const put = (list, m, into, inv, cell, shut) => {
      if (!list.length) return;
      const g = melt(list, inv, PEOPLE.cap || (hero ? 0.3 : 0.2));
      if (shut)
        g.setAttribute("shut", new THREE.Float32BufferAttribute(shut, 3));
      const slim = thin(g, cell),
        q = new THREE.Mesh(slim, m);
      if (shut) {
        slim.morphTargetsRelative = true;
        slim.morphAttributes.position = [slim.attributes.shut];
        slim.deleteAttribute("shut");
        q.updateMorphTargets();
      }
      q.castShadow = q.receiveShadow = true;
      if (PEOPLE.close) mirrored(q);
      into.add(q);
      return q;
    };
    let shut, glints;
    if (hero) {
      // what a blink moves
      const rest = where(all[1], toHead);
      sit(K, { ...as, lid: [1, 1] });
      K.S.updateMatrixWorld(true);
      shut = where(all[1], toHead).map((v, i) => v - rest[i]);
      sit(K, as);
      K.S.updateMatrixWorld(true);
      // the light in their eyes
      const list = K.eyes.map((E) => E.gl);
      glints = new THREE.Mesh(
        mergeGeometries(
          list.map((m) => {
            const g = new THREE.SphereGeometry(0.011, 8, 6);
            return g.applyMatrix4(
              new THREE.Matrix4()
                .multiplyMatrices(
                  toHead,
                  new THREE.Matrix4().makeTranslation(
                    ...m.getWorldPosition(V()).toArray(),
                  ),
                )
                .multiply(new THREE.Matrix4().makeScale(S, S, S)),
            );
          }),
        ),
        glint,
      );
      head.add(glints);
    }
    put(
      all[0],
      cloth,
      body,
      new THREE.Matrix4(),
      PEOPLE.close ? 0.0045 : hero ? 0.004 : 0.007,
    );
    const face = put(
      all[1],
      cloth,
      head,
      toHead,
      PEOPLE.close ? 0.0014 : hero ? 0.0016 : 0.005,
      shut,
    );
    put(
      all[2],
      hair,
      head,
      toHead,
      PEOPLE.close ? 0.003 : seat.r < 6 || seat.r > 9 ? 0.003 : 0.005,
    );
    head.position.copy(neck);
    body.add(head);
    body.position.set(
      seat.x + 0.05 * (h01(n + 17) - 0.5),
      seat.y,
      seat.z + 0.1,
    );
    if (seat.turn) {
      // against the back of a chair that isn't turned straight to the front
      body.position.x = seat.x - 0.1 * Math.sin(seat.turn);
      body.position.z = seat.z + 0.1 * Math.cos(seat.turn);
    }
    body.rotation.y = Math.PI;
    room.add(body);
    people.push({
      n,
      body,
      head,
      face,
      glints,
      at: body.position.clone(),
      tall: neck.y,
      turn: seat.turn || 0,
    });
    K.S.removeFromParent();
    K.S.traverse((m) => m.geometry?.dispose());
  });
  DETAIL.q = 0.72;
  DETAIL.hair = 0;
}
const wave = (t, k) =>
  Math.sin(t * 0.31 + k * 4.1) * 0.6 + Math.sin(t * 0.83 + k * 2.3) * 0.4;
const blink = (t, n) => {
  // every few seconds, everybody in their own time
  const every = 3.2 + 2.6 * h01(n + 60),
    q = t / every + h01(n + 61),
    i = Math.floor(q),
    a = (q - i - 0.15 - 0.6 * h01(n * 7 + i)) * every;
  return a < 0 || a > 0.26
    ? 0
    : a < 0.07
      ? a / 0.07
      : a < 0.11
        ? 1
        : 1 - (a - 0.11) / 0.15;
};
const FOLLOW = PEOPLE.close ? [0.07, 0.8] : [0.22, 0.62]; // how far the body and the head turn
// eyes on the speaker, now and then on the screen when something is there to see
export function watch(t, speakerAt, screen) {
  for (const p of people) {
    const late = speakerAt(t - 0.35 - 0.5 * h01(p.n)),
      w =
        ss(0.0, 0.5, wave(t * 1.6, p.n * 1.37) - 0.15 + 0.5 * h01(p.n + 30)) *
        screen,
      x = lerp(late.x, EYES.seats[0], w),
      z = lerp(late.z, EYES.seats[2], w),
      y = lerp(1.5, EYES.seats[1], w),
      dx = x - p.at.x,
      dz = p.at.z - z,
      yaw = Math.atan2(dx, dz) - p.turn,
      up = Math.atan2(y - (p.at.y + p.tall), Math.hypot(dx, dz)),
      s = wave(t, p.n);
    p.body.rotation.set(
      0.012 * wave(t * 0.7, p.n + 9),
      Math.PI - p.turn - yaw * FOLLOW[0],
      0.016 * s,
    );
    p.head.rotation.set(
      -up * 0.75 - 0.05 + 0.03 * wave(t * 0.9, p.n + 3),
      -yaw * FOLLOW[1] + 0.05 * wave(t * 0.8, p.n + 5),
      0.07 * (h01(p.n + 20) - 0.5) + 0.03 * s,
      "YXZ",
    );
    if (p.glints) {
      const b = blink(t, p.n);
      p.face.morphTargetInfluences[0] = b;
      p.glints.visible = b < 0.4;
    }
  }
}
