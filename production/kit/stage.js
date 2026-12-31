// The finish that makes a frame look photographed: many samples per frame, spread over the lens (depth of field), the shutter
// (motion blur), the sun's disc (soft shadows) and the sky or window (ambient light with contact shadows). Then bloom, a filmic curve and a grade.
//
//   film({ frames, shots, act, light, grade })
//   shots  [{ to: seconds, cam: t => ({ p:[x,y,z], l:[look at], f: fov, fo: focus, ap: aperture, sh: shake }), ex: exposure, ...anything act/light needs }]
//   act    (t, shot) => poses everything. Must be a pure function of t.
//   light  (t, shot) => ({ sun: { dir, color, i, size, at, ext }, softs: [{ w, color, i, at, ext, from: (a, b) => position } ...], env })
//          `from` samples a window (return a point on it) ; leave it out for an open sky dome. `w` is its share of
//          the samples. `haze`: air you can see light in, { k: density, d: how deep }. `dist` is how far off its shadow camera stands: keep it inside a room and the walls and ceiling will not block it.
import {
  THREE,
  W,
  H,
  FPS,
  V,
  C,
  M,
  renderer,
  scene,
  cam,
  lagFrom,
} from "./kit.js";
export const K = (t, a, ...m) => M(t, a, m); // K(t, v0, [start, dur, to, ease], ...)
export const rack = (t, a, ...m) => ({ t, a, m }); // focus pull: rack(t, pointFn, [start, dur, pointFn])
export const at =
  (...a) =>
  () =>
    V(...a);
export const face = (k) => () => k.head.localToWorld(V(0, 0.02, 0.5)); // focus on a puppet's face
export const vdc = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
const TAU = Math.PI * 2,
  Y = V(0, 1, 0);

const dirLight = () => {
  const l = new THREE.DirectionalLight("#fff", 1);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.camera.near = 0.3;
  l.shadow.camera.far = 90;
  l.shadow.normalBias = 0.022;
  l.shadow.bias = -0.0005;
  scene.add(l, l.target);
  return l;
};
const sun = dirLight(),
  soft = dirLight();
const frame = (l, e) => {
  const c = l.shadow.camera;
  if (c.right !== e) {
    c.left = c.bottom = -e;
    c.right = c.top = e;
    c.updateProjectionMatrix();
  }
};
export const point = (c, i, p, d = 0, decay = 1.7, parent = scene) => {
  const l = new THREE.PointLight(c, i, d, decay);
  l.position.set(...p);
  parent.add(l);
  return l;
};

const rtO = {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
};
const rt = new THREE.WebGLRenderTarget(W, H, { ...rtO }),
  acc = new THREE.WebGLRenderTarget(W, H, {
    ...rtO,
    type: THREE.FloatType,
    depthBuffer: false,
  }),
  b1 = new THREE.WebGLRenderTarget(W / 4, H / 4, rtO),
  b2 = new THREE.WebGLRenderTarget(W / 4, H / 4, rtO);
const qs = new THREE.Scene(),
  qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
qm.frustumCulled = false;
qs.add(qm);
const VS =
  "varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}";
const mk = (fs, un, o = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: "varying vec2 u;" + fs,
    uniforms: un,
    depthTest: false,
    depthWrite: false,
    ...o,
  });
const mAdd = mk(
  "uniform sampler2D a; uniform float w; void main(){ gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(2.6))*w,1.);}",
  { a: { value: rt.texture }, w: { value: 1 } },
  {
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendEquation: THREE.AddEquation,
  },
);
const mBlur = mk(
  "uniform sampler2D a; uniform vec2 d; uniform float th; void main(){ vec3 c=vec3(0.); float s=0.; for(int i=-10;i<=10;i++){ float w=exp(-float(i*i)/42.); vec3 q=texture2D(a,u+d*float(i)).rgb; q=max(q-th,0.); c+=q*w; s+=w;} gl_FragColor=vec4(c/s,1.);}",
  { a: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } },
);
const mOut = mk(
  `uniform sampler2D a,b; uniform float ex,seed,fade,bloom,sat,vig,grain; uniform vec3 hi,lo;
  vec3 tm(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
  void main(){ vec3 c=texture2D(a,u).rgb + texture2D(b,u).rgb*bloom; vec2 q=(u-.5)*vec2(1.25,1.); float v=1.-vig*smoothstep(.25,.95,length(q)); c*=ex*v*.88;
   c=tm(c); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=mix(c,c*hi,smoothstep(.4,1.,l)); c+=lo*(1.-smoothstep(0.,.4,l)); c+=(h(gl_FragCoord.xy)-.5)*grain; gl_FragColor=vec4(c*fade,1.); }`,
  {
    a: { value: acc.texture },
    b: { value: b1.texture },
    ex: { value: 1 },
    seed: { value: 0 },
    fade: { value: 1 },
    bloom: { value: 0.34 },
    sat: { value: 1.06 },
    vig: { value: 0.5 },
    grain: { value: 0.014 },
    hi: { value: V(1.03, 1, 0.96) },
    lo: { value: V(-0.004, 0.002, 0.014) },
  },
);
// Air that catches light: one additive sheet per sample, at a random depth, lit and shadowed like anything else. Averaged, it becomes real shafts.
const hz = new THREE.Mesh(
  new THREE.PlaneGeometry((W / H) * 2.3, 2.3),
  new THREE.MeshLambertMaterial({
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    depthWrite: false,
  }),
);
hz.receiveShadow = true;
hz.frustumCulled = false;
hz.renderOrder = 99;
hz.visible = false;
scene.add(hz);
const haze = (k) => {
  const h = L_.haze;
  hz.visible = !!h && h.k > 0;
  if (!hz.visible) return;
  const d = 0.4 + vdc(k, 19) * h.d;
  hz.material.opacity = Math.min(1, (h.k * h.d) / 10);
  hz.material.color.set(h.color || "#fff");
  hz.quaternion.copy(cam.quaternion);
  hz.position.copy(cam.position).addScaledVector(cam.getWorldDirection(V()), d);
  hz.scale.setScalar(d * Math.tan((cam.fov * Math.PI) / 360));
  const n = V(...L_.sun.dir)
      .normalize()
      .applyQuaternion(cam.quaternion.clone().invert()),
    N = hz.geometry.attributes.normal;
  for (let i = 0; i < 4; i++) N.setXYZ(i, n.x, n.y, n.z);
  N.needsUpdate = true;
  hz.updateMatrixWorld(true);
};
let L_ = {};
const quad = (m, t) => {
  qm.material = m;
  renderer.setRenderTarget(t);
  renderer.render(qs, qc);
};

const stamp = (px, s) => {
  const c = document.createElement("canvas");
  c.width = 230;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 230, 64);
  g.fillStyle = "#fff";
  g.font = "48px Menlo";
  g.fillText(s, 12, 48);
  const d = g.getImageData(0, 0, 230, 64).data;
  for (let y = 0; y < 64; y++)
    px.set(d.subarray(y * 920, y * 920 + 920), (H - 1 - y) * W * 4);
};

export function film({
  frames,
  shots,
  act,
  light,
  grade = {},
  fadeIn = 10,
  fadeOut = 16,
}) {
  let focusD = 5,
    aper = 0.02,
    L = null,
    shot = shots[0];
  const inv = new THREE.Matrix4();
  for (const k of ["bloom", "sat", "vig", "grain"])
    if (grade[k] !== undefined) mOut.uniforms[k].value = grade[k];
  for (const k of ["hi", "lo"])
    if (grade[k]) mOut.uniforms[k].value.set(...grade[k]);
  const setCam = (t) => {
    const c = { ap: 0.02, ...shot.cam(t), ...(window.DBG || {}) };
    const h = c.sh || 0;
    cam.position.set(...c.p);
    cam.position.x += Math.sin(t * 0.9) * 0.006 + h * Math.sin(t * 60);
    cam.position.y += Math.sin(t * 1.3 + 1) * 0.005 + h * Math.sin(t * 73);
    cam.fov = c.f;
    cam.up.set(0, 1, 0);
    cam.lookAt(V(...c.l));
    if (c.roll) cam.rotateZ(c.roll);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    aper = c.ap;
    return c.fo;
  };
  const setFocus = (fo) => {
    inv.copy(cam.matrixWorld).invert();
    const D = (f) => 1 / Math.max(0.25, -f().applyMatrix4(inv).z);
    focusD =
      1 /
      (fo.a
        ? M(
            fo.t,
            D(fo.a),
            fo.m.map((m) => [m[0], m[1], D(m[2]), m[3]]),
          )
        : D(fo));
  };
  function lights(k, i, spp) {
    const S = L.sun;
    sun.visible = !!S && S.i > 0;
    if (sun.visible) {
      const z = S.size ?? 0.05,
        d = V(...S.dir).normalize();
      const r = Math.sqrt(vdc(k, 11)) * z,
        a = vdc(k, 13) * TAU,
        sx = V().crossVectors(d, Y).normalize(),
        sy = V().crossVectors(sx, d);
      d.addScaledVector(sx, Math.cos(a) * r)
        .addScaledVector(sy, Math.sin(a) * r)
        .normalize();
      frame(sun, S.ext || 6);
      const o = V(...(S.at || [0, 1, 0]));
      sun.target.position.copy(o);
      sun.position.copy(d).multiplyScalar(30).add(o);
      sun.color.set(S.color || "#ffd9a0");
      sun.intensity = S.i;
      sun.target.updateMatrixWorld();
    }
    const T = L.softs || [];
    soft.visible = T.length > 0;
    if (!T.length) return;
    let u = vdc(k, 17),
      n = 0;
    const tw = T.reduce((a, s) => a + (s.w || 1), 0);
    while (n < T.length - 1 && u >= (T[n].w || 1) / tw) {
      u -= (T[n].w || 1) / tw;
      n++;
    }
    const s = T[n],
      e1 = vdc(k, 2),
      e2 = vdc(k, 3),
      o = V(...(s.at || [0, 1, 0]));
    frame(soft, s.ext || 6);
    soft.target.position.copy(o);
    if (s.from) {
      const p = s.from(e1, e2);
      soft.position
        .copy(p.isVector3 ? p : V(...p))
        .sub(o)
        .normalize()
        .multiplyScalar(s.dist || 26)
        .add(o);
    } else {
      const y = Math.sqrt(0.06 + 0.94 * e1),
        h = Math.sqrt(1 - y * y),
        a = e2 * TAU;
      soft.position
        .set(Math.sin(a) * h, y, Math.cos(a) * h)
        .multiplyScalar(s.dist || 26)
        .add(o);
    }
    soft.color.set(s.color || "#bcd2ff");
    soft.intensity = (s.i * tw) / (s.w || 1);
    soft.target.updateMatrixWorld();
  }
  window.renderFrame = (n, spp = 48) => {
    const t0 = n / FPS;
    renderer.autoClear = true;
    renderer.setRenderTarget(acc);
    renderer.setClearColor(0, 1);
    renderer.clear();
    const steps = Math.min(12, spp),
      per = spp / steps;
    let si = shots.findIndex((s) => t0 < s.to - 1e-6);
    if (si < 0) si = shots.length - 1;
    const end = shots[si].to - 1e-5,
      from = si ? shots[si - 1].to + 0.0101 : 0;
    shot = shots[si]; // poses may snap in the first 10 ms after a cut: never expose that
    for (let i = 0; i < spp; i++) {
      if (i % per === 0) {
        const t = Math.max(
          from,
          Math.min(t0 + ((i / per + 0.5) / steps) * (0.5 / FPS), end),
        );
        setCam(t);
        lagFrom.t = from;
        act(t, shot);
        scene.updateMatrixWorld(true);
        setFocus(setCam(t));
        L = light(t, shot);
        scene.environmentIntensity = L.env ?? 0.14;
      }
      const k = i + 1,
        r = Math.sqrt(vdc(k, 2)),
        a = vdc(k, 3) * TAU,
        pos = cam.position.clone(),
        dx = Math.cos(a) * r * aper,
        dy = Math.sin(a) * r * aper;
      cam.updateProjectionMatrix();
      cam.translateX(dx);
      cam.translateY(dy);
      cam.updateMatrixWorld(true);
      const pe = cam.projectionMatrix.elements;
      pe[8] = (-pe[0] * dx) / focusD + ((vdc(k, 5) - 0.5) * 2) / W;
      pe[9] = (-pe[5] * dy) / focusD + ((vdc(k, 7) - 0.5) * 2) / H;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      L_ = L;
      lights(k, i, spp);
      haze(k);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0, 1);
      renderer.render(scene, cam);
      renderer.autoClear = false;
      mAdd.uniforms.w.value = 1 / spp;
      quad(mAdd, acc);
      renderer.autoClear = true;
      cam.position.copy(pos);
      cam.updateMatrixWorld(true);
    }
    mBlur.uniforms.a.value = acc.texture;
    mBlur.uniforms.th.value = grade.threshold ?? 0.9;
    mBlur.uniforms.d.value.set(5 / W, 0);
    quad(mBlur, b2);
    mBlur.uniforms.a.value = b2.texture;
    mBlur.uniforms.th.value = 0;
    mBlur.uniforms.d.value.set(0, 5 / H);
    quad(mBlur, b1);
    mOut.uniforms.ex.value =
      typeof shot.ex === "function" ? shot.ex(t0) : shot.ex || 1;
    mOut.uniforms.seed.value = n % 97;
    mOut.uniforms.fade.value = Math.min(
      1,
      fadeIn ? (n + 1) / fadeIn : 1,
      fadeOut ? (frames - n) / fadeOut : 1,
    );
    quad(mOut, null);
  };
  window.grab = async (n, spp, url, label) => {
    window.renderFrame(n, spp);
    const gl = renderer.getContext(),
      px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (label) stamp(px, label);
    await fetch(url, { method: "POST", body: new Blob([px]) }); // a bare array takes Chrome ten times as long
  };
  // a limb that is in one place now and another place an instant later: sampled between the frames, then halved until only a true jump is left
  window.jumps = (lim = 0.03) => {
    const h = 1 / 192,
      out = [],
      p = V(),
      at = (t) => {
        const si = Math.max(
          0,
          shots.findIndex((s) => t < s.to - 1e-6),
        );
        shot = shots[si];
        lagFrom.t = si ? shots[si - 1].to + 0.0101 : 0;
        setCam(t); // before the poses: the eyes look for the camera
        act(t, shot);
        scene.updateMatrixWorld(true);
        const P = new Map();
        scene.traverseVisible((o) => {
          if (!o.isMesh || o.isInstancedMesh) return;
          const a = o.geometry.attributes.position,
            n =
              a.usage === THREE.DynamicDrawUsage || !o.frustumCulled
                ? [0.02, 0.5, 0.98]
                : null;
          (n || [0]).forEach((u, i) => {
            n
              ? p.fromBufferAttribute(a, Math.floor(u * (a.count - 1)))
              : p.set(0, 0, 0);
            p.applyMatrix4(o.matrixWorld);
            const q = p.clone().project(cam);
            if (Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 && q.z < 1)
              P.set(o.id + "." + i, Object.assign(p.clone(), { o }));
          });
        });
        return P;
      };
    const tag = (o) => {
      const L = [];
      for (let q = o; q && q !== scene; q = q.parent)
        L.unshift(q.name || (q.parent ? q.parent.children.indexOf(q) : ""));
      return (
        L.join("/") +
        ":" +
        (o.material.color ? o.material.color.getHexString() : "")
      );
    };
    const far = (A, B) => {
      let n = 0,
        m = 0,
        w;
      A.forEach((a, k) => {
        const b = B.get(k),
          d = b ? a.distanceTo(b) : 0;
        if (d > lim) n++;
        if (d > m) {
          m = d;
          w = a;
        }
      });
      return { n, m, w };
    };
    let last = 0;
    for (const { to } of shots) {
      const end = Math.min(to, frames / FPS) - 0.002;
      let t = last + 0.0102;
      last = to;
      if (t >= end) break;
      let A = at(t);
      for (; t + h < end; t += h) {
        let B = at(t + h),
          d = far(A, B);
        if (d.m > lim) {
          let a = t,
            b = t + h,
            PA = A,
            PB = B;
          for (let i = 0; i < 5; i++) {
            const m = (a + b) / 2,
              PM = at(m),
              x = far(PA, PM),
              y = far(PM, PB);
            if (x.m > y.m) {
              b = m;
              PB = PM;
              d = x;
            } else {
              a = m;
              PA = PM;
              d = y;
            }
          }
          if (d.m > lim * 0.8)
            out.push([
              +t.toFixed(3),
              Math.round(t * FPS),
              +d.m.toFixed(2),
              d.n,
              d.w
                .toArray()
                .map((x) => +x.toFixed(1))
                .join(" ") +
                "  " +
                tag(d.w.o),
            ]);
        }
        A = B;
      }
    }
    return out;
  };
  window.frames_ = frames;
  window.cuts = shots.map((s) => Math.min(s.to, frames / FPS));
  window.ready = true;
}
