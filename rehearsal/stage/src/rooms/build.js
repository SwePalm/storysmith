// What every room is built with.
import {
  THREE,
  C,
  scene,
  box,
  canvasTex,
  blobs,
} from "../../../../production/kit/kit.js";
import { inMirror } from "../light.js";

export const room = new THREE.Group();
scene.add(room);
export const mat = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color: C(color), roughness: 0.8, ...o });
export const grain = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, w, h);
  blobs(g, w, h, 200, 20, 80, 0.1);
  blobs(g, w, h, 9000, 0.6, 1.8, 0.25);
});
export const rep = (t, x, y) => {
  const q = t.clone();
  q.repeat.set(x, y);
  q.needsUpdate = true;
  return q;
};
export const mirrored = (m) => (m.layers.enable(inMirror), m);
export const inst = (geo, m, list, cast = true) => {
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

// the back of a chair: a soft slab that curves round the sitter, thicker in the middle
export const slab = (w, h, d, curve, puff) => {
  const g = box(w, h, d, 0.045);
  const q = new THREE.BoxGeometry(w, h, d, 14, 16, 4),
    p = q.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / (w / 2),
      y = p.getY(i) / (h / 2),
      z = p.getZ(i) / (d / 2);
    const e = Math.max(Math.abs(x), Math.abs(y)),
      round = Math.sqrt(1 - Math.pow(Math.max(0, (e - 0.72) / 0.28), 2) * 0.75);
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
