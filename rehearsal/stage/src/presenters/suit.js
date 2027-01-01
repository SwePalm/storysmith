// A presenter of about fifty: short grey hair brushed to one side, a dark blue suit over a silk top.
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
const cutHair = (K) => {
  // short, grey, brushed over to one side, close at the neck
  const line = (az) => {
    const a = Math.abs(az);
    return a < 0.5
      ? 0.6 + 0.05 * Math.sin(az * 3)
      : a < 1.12
        ? lerp(0.6, 0.36, ss(0.5, 1.12, a))
        : a < 1.55
          ? lerp(0.36, -0.12, ss(1.12, 1.28, a))
          : lerp(-0.05, -0.62, ss(1.62, 2.2, a));
  };
  const m = K.mHair;
  K.mHair = m.clone();
  K.mHair.color = C("#77716a");
  cap(K, line, 1.028);
  K.mHair = m.clone();
  K.mHair.color = C("#4b4641");
  comb(K, {
    n: 5200,
    where: (d, az) =>
      d.y > line(az) + 0.015 && d.y < 0.66 && Math.abs(az) > 1.1,
    flow: (d, az) =>
      V(
        -0.1 * d.x,
        -1,
        -0.75 * ss(0.8, 1.3, Math.abs(az)) + 0.5 * ss(2.2, 2.9, Math.abs(az)),
      ),
    len: (d) => 0.2 + 0.1 * clamp(d.y),
    r: 0.0145,
    lift: 0.035,
    messy: 0.18,
    steps: 12,
  });
  K.mHair = m.clone();
  K.mHair.color = C("#8d8780");
  comb(K, {
    n: 6400,
    where: (d, az) => d.y > Math.max(0.5, line(az) - 0.01),
    // from the parting on their left, up at the front and over
    flow: (d, az, u) =>
      d.x > 0.26
        ? V(0.8, -0.5, -0.35)
        : V(-0.9, 0.5 - 1.25 * u, d.z > 0.3 ? 0.18 - 0.75 * u : -0.45),
    len: (d) => (d.x > 0.26 ? 0.3 : 0.46 + 0.14 * d.z),
    r: 0.0165,
    lift: (d) =>
      d.x > 0.26
        ? 0.055
        : 0.065 + 0.12 * ss(0.05, 0.6, d.z) * ss(0.5, 0.0, Math.abs(d.x + 0.1)),
    messy: 0.2,
    steps: 18,
  });
  K.mHair = m;
};
export function build({ ARM }) {
  const S = 0.487;
  const K = person({
    style: cutHair,
    hair: "#4b4641",
    hairSheen: "#b8b2aa",
    skin: "#d9a283",
    pink: "#c4735c",
    lip: "#a04a45",
    iris: ["#14110d", "#4d4a30"],
    lash: "#15100d",
    age: 1,
    jaw: 0.3,
    chin: 0.45,
    cheek: 0.7,
    lips: 0.8,
    noseL: 0.8,
    noseW: 0.98,
    er: 0.072,
    bk: 0.5,
    a: 0.4,
    top: "#cfc7b8",
    trousers: "#10141f",
    shoes: "#0c0b0b",
    w: 1.0,
    head: 0.65,
    hs: 0.9,
    al: ARM,
    ar: 0.104,
    scale: S,
    cheat: 0,
  });
  thinHair(K);
  const suit = cloth("#1e2638", { sheenColor: C("#5d6a88") });
  const { at, skin, wrap } = tailor(K);
  // underneath: a plain silk top
  K.torso.children[0].visible = K.torso.children[1].visible = false;
  const silk = std("#d8cfbf", {
    roughness: 0.62,
    sheen: 0.4,
    sheenRoughness: 0.4,
    side: THREE.DoubleSide,
  });
  wrap(
    -0.012,
    -1.0,
    (y) => -0.004 + 0.012 * ss(-0.09, -0.03, y),
    () => 0,
    silk,
  );
  new Tube(40, 10, silk, K.torso).set(
    Array.from({ length: 41 }, (_, i) =>
      skin((i / 40) * Math.PI * 2, -0.016, 0.0),
    ),
    Array(41).fill(0.013),
  );
  // the jacket: one button at the waist, open in a long V above it and curving away below
  const Y1 = -1.3,
    BUTTON = -0.74,
    gapX = (y) =>
      y > BUTTON
        ? 0.012 + 0.135 * Math.pow((y - BUTTON) / -BUTTON, 0.85)
        : 0.012 + 0.2 * Math.pow((BUTTON - y) / (BUTTON - Y1), 2.2),
    edge = (y) => {
      const [w] = at(y);
      return Math.asin(clamp(gapX(y) / w, 0, 0.9));
    },
    off = (y, a = 0) =>
      0.03 +
      0.03 * ss(-0.8, -1.3, y) +
      0.007 * Math.sin(a * 5 + y * 3) * ss(-0.75, -1.2, y);
  wrap(0.0, Y1, off, edge, suit);
  for (const s of [-1, 1]) {
    const n = 60,
      P = Array.from({ length: n + 1 }, (_, i) => {
        const y = lerp(0.0, Y1, i / n);
        return skin(
          s * edge(y),
          y,
          off(y, s > 0 ? edge(y) : Math.PI * 2 - edge(y)),
        );
      });
    new Tube(n, 8, suit, K.torso, 0.6).set(P, Array(n + 1).fill(0.011));
    // lapel: folded back from the button to the collar, widest at the notch
    const g = new THREE.PlaneGeometry(1, 1, 10, 50),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5,
        v = 0.5 - p.getY(i),
        y = lerp(0.01, BUTTON + 0.05, v),
        wide =
          v < 0.27
            ? lerp(0.12, 0.185, v / 0.27)
            : 0.185 * Math.pow((1 - v) / 0.73, 0.75),
        notch = v < 0.27 && v > 0.21 ? 0.055 : 0,
        [w] = at(y),
        a = Math.asin(
          clamp((gapX(y) - 0.012 + (wide - notch) * u) / (w + 0.05), 0, 0.98),
        ),
        q = skin(
          s * a,
          y - 0.03 * u * (1 - v),
          0.043 + 0.016 * Math.sin(u * 2.8),
        );
      p.setXYZ(i, q.x, q.y, q.z);
    }
    if (s < 0) turnOver(g);
    g.computeVertexNormals();
    add(K.torso, g, suit);
    // a pocket flap, a little lower towards the back
    const f = new THREE.PlaneGeometry(1, 1, 12, 4),
      fp = f.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const u = fp.getX(i) + 0.5,
        v = 0.5 - fp.getY(i),
        q = skin(
          s * lerp(0.62, 1.12, u),
          -0.99 - 0.02 * u - 0.075 * v,
          0.058 + 0.01 * v,
        );
      fp.setXYZ(i, q.x, q.y, q.z);
    }
    if (s < 0) turnOver(f);
    f.computeVertexNormals();
    add(K.torso, f, suit);
  }
  // the collar stands behind the neck
  const C2 = Array.from({ length: 41 }, (_, i) => {
    const a = lerp(0.95, Math.PI * 2 - 0.95, i / 40),
      back = ss(0.95, 2.2, Math.min(a, Math.PI * 2 - a));
    return V(
      Math.sin(a) * 0.178,
      -0.035 + 0.07 * back,
      Math.cos(a) * 0.168 - 0.012,
    );
  });
  new Tube(40, 14, suit, K.torso, 0.45).set(
    C2,
    C2.map((_, i) => 0.046 * Math.min(1, 0.15 + Math.min(i, 40 - i) / 13)),
  );
  add(
    K.torso,
    new THREE.CylinderGeometry(0.02, 0.02, 0.012, 24),
    std("#0d0f16", { roughness: 0.35 }),
    skin(0.02, BUTTON - 0.01, 0.05).toArray(),
    [Math.PI / 2, 0, 0],
  );
  K.arms.forEach((A) => {
    A.sl.mesh.material = A.ball.material = suit;
    A.cuff.mesh.material = silk;
  });
  K.tailored = true;
  Object.assign(K.legs.o, { w: 0.92, wide: 0.142 });
  K.legs.hips.material.sheen = 0;
  K.legs.hips.material.bumpScale = 0.5;
  microphone(K);
  return { K, S, wide: 1 };
}
