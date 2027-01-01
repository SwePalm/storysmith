// Fewer triangles: corners closer together than `cell` become one, unless they face different ways.
// Nothing smaller than a pixel is worth drawing a hundred times per frame.
import { THREE } from "../../../production/kit/kit.js";
export function thin(g, cell) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    n = P.count,
    names = Object.keys(g.attributes).filter((k) => k !== "tangent"),
    size = names.map((k) => g.attributes[k].itemSize),
    seen = new Map(),
    to = new Uint32Array(n),
    sums = names.map(() => []),
    count = [];
  for (let i = 0; i < n; i++) {
    const side =
        (N.getX(i) > 0 ? 1 : 0) +
        (N.getY(i) > 0 ? 2 : 0) +
        (N.getZ(i) > 0 ? 4 : 0),
      key = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)},${side}`;
    let j = seen.get(key);
    if (j === undefined) {
      seen.set(key, (j = count.length));
      count.push(0);
      names.forEach((_, a) => {
        for (let c = 0; c < size[a]; c++) sums[a].push(0);
      });
    }
    to[i] = j;
    count[j]++;
    names.forEach((k, a) => {
      const A = g.attributes[k];
      for (let c = 0; c < size[a]; c++)
        sums[a][j * size[a] + c] += A.getComponent(i, c);
    });
  }
  const I = g.index,
    m = I ? I.count : n,
    index = [];
  for (let i = 0; i < m; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => to[I ? I.getX(i + k) : i + k]);
    if (a !== b && b !== c && a !== c) index.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  names.forEach((k, a) => {
    const v = new Float32Array(sums[a]);
    for (let j = 0; j < count.length; j++) {
      const o = j * size[a];
      let d = count[j];
      if (k === "normal") d = Math.hypot(v[o], v[o + 1], v[o + 2]) || 1;
      for (let c = 0; c < size[a]; c++) v[o + c] /= d;
    }
    out.setAttribute(k, new THREE.BufferAttribute(v, size[a]));
  });
  out.setIndex(index);
  return out;
}
