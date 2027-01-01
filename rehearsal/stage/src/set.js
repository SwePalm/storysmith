// The room: a timber wall, a dark stage, 216 seats between two panelled walls. Metres. The stage floor is y = 0 and its front edge z = 0, the audience sits at +z.
import {
  THREE,
  V,
  C,
  clamp,
  lerp,
  ss,
  rad,
  rnd,
  scene,
  add,
  box,
  canvasTex,
  blobs,
  woodTex,
  mergeGeometries,
  Tube,
  capR,
} from "../../../production/kit/kit.js";
import { SCREEN, addWash, washed, glossy, inMirror } from "./light.js";
import { ROOM } from "./looks.js";

export const FLOOR = -0.85,
  ROWS = 12,
  PER = 9,
  rowZ = (r) => 2.45 + r * 0.95,
  rowY = (r) => FLOOR + r * 0.12,
  seatX = (i) => (i < PER ? -1 : 1) * (1.0 + (i % PER) * 0.58);
export const room = new THREE.Group();
scene.add(room);
const mat = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color: C(color), roughness: 0.8, ...o });
const grain = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, w, h);
  blobs(g, w, h, 200, 20, 80, 0.1);
  blobs(g, w, h, 9000, 0.6, 1.8, 0.25);
});
const rep = (t, x, y) => {
  const q = t.clone();
  q.repeat.set(x, y);
  q.needsUpdate = true;
  return q;
};
const mirrored = (m) => (m.layers.enable(inMirror), m);
const inst = (geo, m, list, cast = true) => {
  const I = new THREE.InstancedMesh(geo, m, list.length),
    o = new THREE.Object3D();
  list.forEach((q, i) => {
    o.position.set(...q.p);
    o.rotation.set(...(q.r || [0, 0, 0]));
    o.scale.set(...(q.s || [1, 1, 1]));
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
    if (q.c) I.setColorAt(i, q.c);
  });
  I.castShadow = cast;
  I.receiveShadow = true;
  I.frustumCulled = false;
  room.add(I);
  return I;
};

// ---------- the stage ----------
{
  // black-stained boards, worn where people walk
  const boards = canvasTex(
      2048,
      1024,
      (g, w, h) => {
        g.fillStyle = "#1b1613";
        g.fillRect(0, 0, w, h);
        const n = 26,
          ph = h / n;
        for (let i = 0; i < n; i++) {
          const v = 20 + rnd() * 16;
          g.fillStyle = `rgb(${v * 1.18},${v * 0.98},${v * 0.86})`;
          g.fillRect(0, i * ph, w, ph);
          for (let k = 0; k < 70; k++) {
            g.strokeStyle =
              rnd() > 0.5 ? "rgba(255,225,200,.035)" : "rgba(0,0,0,.16)";
            g.lineWidth = 0.6 + rnd() * 1.6;
            const y = (i + rnd()) * ph,
              x = rnd() * w,
              l = 100 + rnd() * 700;
            g.beginPath();
            g.moveTo(x, y);
            g.bezierCurveTo(
              x + l * 0.3,
              y + rnd() * 3,
              x + l * 0.6,
              y - rnd() * 3,
              x + l,
              y,
            );
            g.stroke();
          }
          g.fillStyle = "#050403";
          g.fillRect(0, i * ph, w, 1.6);
          const j = rnd() * w;
          g.fillRect(j, i * ph, 2, ph);
          g.fillRect((j + w * 0.52) % w, i * ph, 2, ph);
        }
        for (let k = 0; k < 420; k++) {
          g.strokeStyle = `rgba(210,190,170,${0.02 + rnd() * 0.05})`;
          g.lineWidth = 0.7;
          const x = rnd() * w,
            y = rnd() * h,
            a = rnd() * 6.28,
            l = 10 + rnd() * 70;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          g.stroke();
        }
      },
      true,
    ),
    wear = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = "#6a6a6a";
      g.fillRect(0, 0, w, h);
      blobs(g, w, h, 260, 20, 90, 0.12);
      blobs(g, w, h, 1500, 2, 9, 0.12);
    });
  const g = new THREE.PlaneGeometry(16, 5.6);
  g.rotateX(-Math.PI / 2);
  const f = add(
    room,
    g,
    glossy(
      mat("#ffffff", {
        map: rep(boards, 2, 1),
        roughnessMap: wear,
        roughness: 1,
        bumpMap: rep(boards, 2, 1),
        bumpScale: 0.6,
      }),
      0.8,
    ),
    [0, 0, -2.75],
    null,
    false,
  );
  f.userData.stage = 1;
  // the front: a rounded edge, a dark face, and a thin line of light under the lip
  add(
    room,
    box(16, 0.06, 0.12, 0.028),
    mat("#1c1512", { roughness: 0.5 }),
    [0, -0.03, 0.02],
  );
  add(
    room,
    new THREE.PlaneGeometry(16, 0.85),
    mat("#0d0b0a", { roughness: 0.9 }),
    [0, -0.45, -0.02],
    null,
    false,
  );
  inst(
    box(0.02, 0.7, 0.03, 0.008),
    mat("#17110e", { roughness: 0.7 }),
    Array.from({ length: 110 }, (_, i) => ({
      p: [-7.8 + i * 0.143, -0.47, 0],
    })),
    false,
  );
}

// ---------- the timber wall ----------
{
  const z = SCREEN.z - 0.55,
    list = [],
    n = 116;
  for (let i = 0; i < n; i++) {
    const x = -7.3 + (i / (n - 1)) * 14.6,
      v = 0.7 + 0.5 * rnd();
    list.push({
      p: [x, 3.6, z],
      s: [1, 1, 0.8 + 0.5 * rnd()],
      c: C(ROOM.timber[0]).lerp(C(ROOM.timber[1]), rnd()).multiplyScalar(v),
    });
  }
  const wood = woodTex("#ffffff", "#7a5436", 1),
    bat = box(0.062, 7.4, 0.075, 0.008);
  const uv = bat.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getY(i) * 1.5, uv.getX(i) * 0.12);
  mirrored(
    inst(
      bat,
      washed(mat("#ffffff", { map: wood, roughness: 0.62 })),
      list,
      false,
    ),
  );
  mirrored(
    add(
      room,
      new THREE.PlaneGeometry(16, 8),
      washed(mat("#120d0a", { roughness: 1 })),
      [0, 3.6, z - 0.07],
      null,
      false,
    ),
  );
  // lamps on the floor behind the screen, looking up along the timber
  for (let i = 0; i < 9; i++) {
    const x = -6.4 + i * 1.6;
    addWash("wall", [x, -0.35, z + 0.42], [0, 1, -0.08], "#ffb066", 1.5, 1.15);
    mirrored(
      add(
        room,
        box(0.5, 0.05, 0.12, 0.01),
        mat("#0b0a0a", { roughness: 0.5 }),
        [x, 0.03, z + 0.34],
      ),
    );
  }
  // the screen hangs in a slim frame, with a soft shadow gap behind it
  const { w, h, x, y } = SCREEN,
    fr = mat("#090909", { roughness: 0.45, metalness: 0.3 }),
    b = 0.05;
  for (const [sx, sy, px, py] of [
    [w + 2 * b, b, x, y - b / 2],
    [w + 2 * b, b, x, y + h + b / 2],
    [b, h, x - w / 2 - b / 2, y + h / 2],
    [b, h, x + w / 2 + b / 2, y + h / 2],
  ])
    mirrored(
      add(room, box(sx, sy, 0.07, 0.01), fr, [px, py, SCREEN.z - 0.012]),
    );
  mirrored(
    add(
      room,
      new THREE.PlaneGeometry(w, h),
      fr,
      [x, y + h / 2, SCREEN.z - 0.04],
      [0, Math.PI, 0],
    ),
  );
  for (const s of [-1, 1])
    mirrored(
      add(room, new THREE.CylinderGeometry(0.012, 0.012, 3, 8), fr, [
        x + s * w * 0.36,
        y + h + 1.5,
        SCREEN.z - 0.04,
      ]),
    );
}

// ---------- velvet at the sides ----------
export const velvet = (o = {}) =>
  new THREE.MeshPhysicalMaterial({
    color: C("#160d10"),
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.45,
    sheenColor: C("#5a3038"),
    side: THREE.DoubleSide,
    ...o,
  });
const drape = (x0, z0, x1, z1, y0, y1, folds, k) => {
  const g = new THREE.PlaneGeometry(1, 1, folds * 14, 40),
    p = g.attributes.position,
    n = V(z1 - z0, 0, x0 - x1).normalize(),
    ph = Array.from({ length: folds + 2 }, () => rnd());
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = 0.5 - p.getY(i),
      a = u * folds,
      j = Math.floor(a),
      w = lerp(ph[j], ph[j + 1], a - j),
      d =
        (Math.sin(a * 6.283 + 1.4 * w) +
          0.35 * Math.sin(a * 12.6 + 5 * w + v * 1.5)) *
        k *
        (0.75 + 0.5 * w) *
        (0.7 + 0.5 * v);
    p.setXYZ(
      i,
      lerp(x0, x1, u) + n.x * d,
      lerp(y1, y0, v),
      lerp(z0, z1, u) + n.z * d,
    );
  }
  g.computeVertexNormals();
  return add(room, g, velvet());
};
for (const s of [-1, 1]) {
  mirrored(drape(s * 6.0, -4.5, s * 7.9, -4.3, 0.015, 7.2, 9, 0.075));
  mirrored(drape(s * 6.7, -2.2, s * 8.3, -1.9, 0.015, 7.2, 8, 0.075));
}
// a border across the top, so nobody looks up into nothing
mirrored(drape(-8.2, -3.9, 8.2, -3.9, 5.9, 7.4, 44, 0.06));

// ---------- the bar with the lamps ----------
const steel = mat("#0c0c0d", { roughness: 0.42, metalness: 0.6 }),
  lens = new THREE.MeshBasicMaterial({ color: "#000" });
export const sconces = []; // the glowing ends of the lamps on the side walls
const lantern = (at, to) => {
  const g = new THREE.Group(),
    b = new THREE.Group();
  room.add(g);
  g.position.set(...at);
  g.add(b);
  b.lookAt(
    V(...to)
      .sub(V(...at))
      .multiplyScalar(1)
      .add(g.position),
  ); // lookAt works in the world
  const cyl = (r0, r1, l, z, m = steel) =>
    add(
      b,
      new THREE.CylinderGeometry(r0, r1, l, 28),
      m,
      [0, 0, z],
      [Math.PI / 2, 0, 0],
      false,
    );
  cyl(0.1, 0.085, 0.3, 0.12);
  cyl(0.115, 0.115, 0.05, 0.28);
  cyl(0.085, 0.13, 0.12, -0.08);
  cyl(0.11, 0.09, 0.16, -0.2);
  add(b, new THREE.CircleGeometry(0.095, 28), lens, [0, 0, 0.307], null, false);
  const y = new THREE.TorusGeometry(0.17, 0.012, 8, 24, Math.PI);
  add(
    g,
    y,
    steel,
    [0, 0, 0],
    [0, Math.atan2(to[0] - at[0], to[2] - at[2]), 0],
    false,
  );
  add(
    g,
    new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10),
    steel,
    [0, 0.23, 0],
    null,
    false,
  );
  return g;
};
{
  const bar = (y, z, x0, x1) => {
    const L = [];
    for (const [dy, dz] of [
      [0, 0],
      [0.26, 0],
      [0.13, 0.22],
    ])
      L.push([[x0, y + dy, z + dz], [x1, y + dy, z + dz], 0.025]);
    for (let x = x0; x < x1 - 0.2; x += 0.3)
      for (const [a, b, c, d] of [
        [0, 0, 0.26, 0],
        [0.26, 0, 0.13, 0.22],
        [0.13, 0.22, 0, 0],
      ])
        L.push([[x, y + a, z + b], [x + 0.3, y + c, z + d], 0.009]);
    const G = L.map(([a, b, r]) => {
      const A = V(...a),
        B = V(...b),
        g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8);
      g.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          V(0, 1, 0),
          B.clone().sub(A).normalize(),
        ),
      );
      g.translate(...A.add(B).multiplyScalar(0.5).toArray());
      return g;
    });
    add(room, mergeGeometries(G), steel, null, null, false);
  };
  bar(5.62, -1.35, -7.5, 7.5);
  [-5.6, -4.3, -1.9, 0.6, 2.2, 4.4, 5.7].forEach((x, i) =>
    lantern([x, 5.3, -1.3], [x * 0.55 + (i % 2) * 0.8, 0, -2 - (i % 3)]),
  );
}

// ---------- the house ----------
{
  const carpet = mat("#17130f", {
    roughness: 1,
    bumpMap: rep(grain, 12, 8),
    bumpScale: 1.5,
  });
  add(
    room,
    new THREE.PlaneGeometry(15, 2),
    carpet,
    [0, FLOOR, 1],
    [-Math.PI / 2, 0, 0],
    false,
  );
  for (let r = 0; r <= ROWS; r++) {
    const last = r === ROWS,
      z0 = rowZ(r) - 0.42,
      d = last ? 4 : 0.95;
    add(
      room,
      box(15, 0.4, d, 0.01),
      carpet,
      [0, rowY(r) - 0.2, z0 + d / 2],
      null,
      false,
    );
    if (!last && r)
      for (const s of [-1, 1])
        add(
          room,
          box(0.34, 0.012, 0.02, 0.004),
          new THREE.MeshBasicMaterial({
            color: C("#ffb266").multiplyScalar(0.32),
          }),
          [s * 0.42, rowY(r) - 0.035, z0 - 0.004],
          null,
          false,
        );
  }
  // the two long walls: upholstered panels between timber fins, with a lamp in every second gap
  const pan = washed(
      mat(ROOM.panels, {
        roughness: 1,
        bumpMap: rep(grain, 3, 6),
        bumpScale: 2,
      }),
    ),
    fin = washed(mat(ROOM.fins, { roughness: 0.6 })),
    back = washed(mat("#1a1512", { roughness: 1 }));
  for (const side of [-1, 1]) {
    const x = 6.3 * side,
      pans = [],
      fins = [];
    add(
      room,
      new THREE.PlaneGeometry(21, 9),
      back,
      [x + 0.12 * side, 3.2, 8.2],
      [0, (-side * Math.PI) / 2, 0],
      false,
    );
    for (let i = 0; i < 12; i++) {
      const z = 0.1 + i * 1.5;
      pans.push({ p: [x, 2.2, z + 0.75] });
      for (const q of [-0.09, 0.09]) fins.push({ p: [x, 2.9, z + q] });
      if (i % 2 === 1) {
        const m = new THREE.MeshBasicMaterial({ color: "#000" });
        sconces.push(m);
        add(
          room,
          box(0.09, 0.42, 0.13, 0.03),
          steel,
          [x - 0.13 * side, 1.5, z],
          null,
          false,
        );
        add(
          room,
          new THREE.PlaneGeometry(0.07, 0.11),
          m,
          [x - 0.13 * side, 1.712, z],
          [-Math.PI / 2, 0, 0],
          false,
        );
        add(
          room,
          new THREE.PlaneGeometry(0.07, 0.11),
          m,
          [x - 0.13 * side, 1.288, z],
          [Math.PI / 2, 0, 0],
          false,
        );
        addWash(
          "house",
          [x - 0.2 * side, 1.74, z],
          [0.12 * side, 1, 0],
          "#ff9a4a",
          0.55,
          1.3,
        );
        addWash(
          "house",
          [x - 0.2 * side, 1.26, z],
          [0.12 * side, -1, 0],
          "#ff9a4a",
          0.4,
          1.3,
        );
      }
    }
    inst(box(0.1, 5.4, 1.12, 0.04), pan, pans);
    inst(box(0.2, 7.5, 0.05, 0.01), fin, fins);
  }
  // the back of the house: the same timber, two doors, and the window where somebody runs the lights
  {
    const z = 16.6,
      list = [],
      wood = washed(mat(ROOM.fins, { roughness: 0.6 }));
    add(
      room,
      new THREE.PlaneGeometry(13, 9),
      back,
      [0, 3.2, z],
      [0, Math.PI, 0],
      false,
    );
    const door = (x) => Math.abs(Math.abs(x) - 4.4) < 0.98,
      glass = (x) => Math.abs(x) < 1.45;
    for (let i = 0; i < 84; i++) {
      const x = -6.2 + (i / 83) * 12.4,
        c = C("#ffffff").multiplyScalar(0.75 + 0.45 * rnd());
      if (door(x)) list.push({ p: [x, 4.75, z - 0.05], s: [1, 0.62, 1], c });
      else if (glass(x))
        list.push(
          { p: [x, 5.1, z - 0.05], s: [1, 0.5, 1], c },
          { p: [x, 0.95, z - 0.05], s: [1, 0.36, 1], c },
        );
      else list.push({ p: [x, 3.2, z - 0.05], c });
    }
    inst(box(0.075, 6.4, 0.08, 0.01), wood, list, false);
    const dark = mat("#0f1312", { roughness: 0.55 }),
      frame = mat("#241a12", { roughness: 0.5 });
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        add(room, box(0.9, 2.3, 0.05, 0.01), dark, [
          s * 4.4 + k * 0.455,
          1.55,
          z - 0.06,
        ]);
        add(room, box(0.03, 0.5, 0.04, 0.01), steel, [
          s * 4.4 + k * 0.08,
          1.5,
          z - 0.11,
        ]);
      }
      add(room, box(2.0, 0.07, 0.12, 0.01), frame, [s * 4.4, 2.74, z - 0.07]);
      // the green sign over the way out
      const sign = canvasTex(
        256,
        96,
        (g, w, h) => {
          g.fillStyle = "#0a5a34";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "#e9fff2";
          g.font = "600 62px Helvetica, Arial, sans-serif";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText("Exit", w / 2, h / 2 + 4);
        },
        true,
      );
      add(room, box(0.5, 0.2, 0.06, 0.01), dark, [s * 4.4, 2.95, z - 0.1]);
      add(
        room,
        new THREE.PlaneGeometry(0.46, 0.17),
        new THREE.MeshBasicMaterial({
          map: sign,
          color: C("#ffffff").multiplyScalar(0.34),
        }),
        [s * 4.4, 2.95, z - 0.135],
        [0, Math.PI, 0],
        false,
      );
    }
    const lit = canvasTex(
      256,
      96,
      (g, w, h) => {
        const q = g.createRadialGradient(
          w * 0.42,
          h * 0.95,
          4,
          w * 0.42,
          h * 0.95,
          w * 0.55,
        );
        q.addColorStop(0, "#e8b070");
        q.addColorStop(0.5, "#5a3c22");
        q.addColorStop(1, "#130e0b");
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#0a0807"; // somebody at the desk
        g.beginPath();
        g.arc(w * 0.42, h * 0.5, 11, 0, 7);
        g.fill();
        g.beginPath();
        g.ellipse(w * 0.42, h * 0.98, 30, 36, 0, 0, 7);
        g.fill();
      },
      true,
    );
    add(
      room,
      new THREE.PlaneGeometry(2.8, 1.05),
      new THREE.MeshBasicMaterial({
        map: lit,
        color: C("#ffffff").multiplyScalar(0.22),
      }),
      [0, 2.75, z - 0.03],
      [0, Math.PI, 0],
      false,
    );
    for (const y of [2.2, 3.3])
      add(room, box(2.95, 0.07, 0.1, 0.01), frame, [0, y, z - 0.07]);
    for (const s of [-1, 0, 1])
      add(room, box(0.05, 1.1, 0.08, 0.01), frame, [s * 1.45, 2.75, z - 0.07]);
  }
  // the ceiling: dark boards hung across the room
  add(
    room,
    new THREE.PlaneGeometry(13, 17),
    mat("#0b0908", { roughness: 1 }),
    [0, 7.3, 9.1],
    [Math.PI / 2, 0, 0],
    false,
  );
  inst(
    box(12.6, 0.36, 0.06, 0.01),
    mat("#2a1f17", { roughness: 0.8 }),
    Array.from({ length: 13 }, (_, i) => ({
      p: [0, 6.85 - 0.02 * i, 2.6 + i * 1.08],
    })),
    false,
  );
  // steps up to the stage at the side
  for (let i = 0; i < 4; i++)
    add(room, box(1.3, 0.2, 0.3, 0.01), mat("#14100e", { roughness: 0.7 }), [
      -5.1,
      FLOOR + 0.1 + i * 0.21,
      1.1 - i * 0.3,
    ]);
}

// ---------- the seats ----------
export const SEATS = [];
for (let r = 0; r < ROWS; r++)
  for (let i = 0; i < PER * 2; i++)
    SEATS.push({ r, i, x: seatX(i), y: rowY(r), z: rowZ(r) });
{
  // the back: a soft slab that curves round the sitter, thicker in the middle
  const slab = (w, h, d, curve, puff) => {
    const g = box(w, h, d, 0.045);
    const q = new THREE.BoxGeometry(w, h, d, 14, 16, 4),
      p = q.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) / (w / 2),
        y = p.getY(i) / (h / 2),
        z = p.getZ(i) / (d / 2);
      const e = Math.max(Math.abs(x), Math.abs(y)),
        round = Math.sqrt(
          1 - Math.pow(Math.max(0, (e - 0.72) / 0.28), 2) * 0.75,
        );
      const k = 1 - 0.09 * Math.pow(Math.abs(x * y), 5);
      p.setXYZ(
        i,
        x * k * (w / 2),
        y * k * (h / 2),
        z * (d / 2) * round * (1 + puff * (1 - x * x) * (1 - y * y)) -
          curve * x * x,
      );
    }
    q.computeVertexNormals();
    g.dispose();
    return q;
  };
  const cloth = new THREE.MeshPhysicalMaterial({
      color: C(ROOM.seats[0]),
      roughness: 0.92,
      bumpMap: rep(grain, 4, 4),
      bumpScale: 1,
      sheen: 0.8,
      sheenRoughness: 0.5,
      sheenColor: C(ROOM.seats[1]),
    }),
    wood = mat("#3a2415", { roughness: 0.45 }),
    list = (dy, dz, r) =>
      SEATS.map((s) => ({
        p: [s.x, s.y + dy, s.z + dz],
        r,
        c: C("#ffffff").multiplyScalar(0.85 + 0.3 * rnd()),
      }));
  // people face -z, so the back of a seat is towards +z
  inst(
    slab(0.52, 0.6, 0.11, 0.05, 0.35),
    cloth,
    list(0.66, 0.27, [0.16, 0, 0]),
  );
  inst(slab(0.5, 0.13, 0.5, 0, 0.3), cloth, list(0.4, -0.02, [0.06, 0, 0]));
  inst(box(0.5, 0.56, 0.02, 0.01), wood, list(0.62, 0.335, [0.16, 0, 0]));
  const arm = [];
  for (let r = 0; r < ROWS; r++)
    for (const s of [-1, 1])
      for (let i = 0; i <= PER; i++)
        arm.push({ p: [s * (1.0 - 0.29 + i * 0.58), rowY(r), rowZ(r)] });
  inst(
    box(0.055, 0.035, 0.36, 0.012),
    wood,
    arm.map((a) => ({ p: [a.p[0], a.p[1] + 0.6, a.p[2] + 0.04] })),
  );
  inst(
    box(0.045, 0.6, 0.3, 0.01),
    mat("#141210", { roughness: 0.6 }),
    arm.map((a) => ({ p: [a.p[0], a.p[1] + 0.3, a.p[2] + 0.08] })),
  );
}
