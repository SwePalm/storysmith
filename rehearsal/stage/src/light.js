// The lamps, the light from the screen, the haze and the camera's film.
// Every frame is the average of many samples: each one moves the lens, the lamps and the piece of screen that shines a little.
import {
  THREE,
  renderer,
  scene,
  cam,
  W,
  H,
  V,
  C,
  clamp,
  rad,
} from "../../../production/kit/kit.js";
import { SCREEN, MIRROR } from "room/look.js";

// ---------- the big screen ----------
const FILM = /* glsl */ `
const float fa=2.51, fb=.03, fc=2.43, fd=.59, fe=.14;
vec3 film(vec3 x){ return clamp((x*(fa*x+fb))/(x*(fc*x+fd)+fe),0.,1.); }
vec3 unfilm(vec3 y){ vec3 q=fb-y*fd, a=fa-y*fc; return (-q+sqrt(q*q+4.*a*y*fe))/(2.*a); }`;
const WHITE = 0.925; // where a white slide lands in the finished picture
const unfilm = (y) => {
  const q = 0.03 - y * 0.59,
    a = 2.51 - y * 2.43;
  return (-q + Math.sqrt(q * q + 4 * a * y * 0.14)) / (2 * a);
};
export const canvas = Object.assign(document.createElement("canvas"), {
  width: 1920,
  height: 1080,
});
export const ctx = canvas.getContext("2d");
const tex = new THREE.CanvasTexture(canvas);
tex.colorSpace = THREE.SRGBColorSpace;
tex.anisotropy = 8;
tex.generateMipmaps = true;
tex.minFilter = THREE.LinearMipmapLinearFilter;
const surface = new THREE.MeshStandardMaterial({
  color: "#101113",
  roughness: 0.62,
});
const uScreen = { value: 1 },
  // an unlit screen is satin black, not a hole: the lit stage floor and the lamps in the house rest on it
  uSheen = { value: { house: C("#000"), pool: C("#000"), x: 0 } };
surface.onBeforeCompile = (s) => {
  s.uniforms.uTex = { value: tex };
  s.uniforms.uScreen = uScreen;
  s.uniforms.uSheen = uSheen;
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vS;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=uv;");
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec2 vS; uniform sampler2D uTex; uniform float uScreen; struct Sheen { vec3 house; vec3 pool; float x; }; uniform Sheen uSheen;" +
        FILM,
    )
    .replace(
      "#include <emissivemap_fragment>",
      `totalEmissiveRadiance += unfilm(texture2D(uTex,vS).rgb*${WHITE.toFixed(3)})*uScreen;
      float sx=(vS.x-.5)*${SCREEN.w.toFixed(2)}-uSheen.x, sy=vS.y*${SCREEN.h.toFixed(2)};
      totalEmissiveRadiance += uSheen.house*(.45+.55*exp(-sy*.9))*(.7+.3*cos((vS.x-.35)*3.)) + uSheen.pool*exp(-sy*.55)/(1.+sx*sx*.35);`,
    );
};
export const screenMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(SCREEN.w, SCREEN.h),
  surface,
);
screenMesh.position.set(SCREEN.x, SCREEN.y + SCREEN.h / 2, SCREEN.z);
screenMesh.receiveShadow = true;
screenMesh.layers.enable(1);
scene.add(screenMesh);

// what the screen shows, as 8 x 4 patches of light
const NX = 8,
  NY = 4,
  small = [
    [480, 270],
    [96, 54],
    [48, 24],
  ].map(([width, height]) => {
    const c = Object.assign(document.createElement("canvas"), {
        width,
        height,
      }),
      g = c.getContext("2d", { willReadFrequently: height === 24 });
    g.imageSmoothingQuality = "high";
    return { c, g, width, height };
  });
export const patches = Array.from({ length: NX * NY }, () => C("#000"));
export const average = C("#000");
const LUT = Array.from({ length: 256 }, (_, i) => {
  const s = i / 255,
    l = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  return unfilm(l * WHITE);
});
export function readScreen(show = true) {
  if (show) tex.needsUpdate = true;
  let src = canvas;
  for (const s of small) {
    s.g.drawImage(src, 0, 0, s.width, s.height);
    src = s.c;
  }
  const d = small[2].g.getImageData(0, 0, 48, 24).data,
    kx = 48 / NX,
    ky = 24 / NY;
  average.setRGB(0, 0, 0);
  patches.forEach((p, i) => {
    const x0 = (i % NX) * kx,
      y0 = Math.floor(i / NX) * ky;
    let r = 0,
      g = 0,
      b = 0;
    for (let y = y0; y < y0 + ky; y++)
      for (let x = x0; x < x0 + kx; x++) {
        const o = (y * 48 + x) * 4;
        r += LUT[d[o]];
        g += LUT[d[o + 1]];
        b += LUT[d[o + 2]];
      }
    p.setRGB(r, g, b).multiplyScalar(1 / (kx * ky));
    average.r += p.r / patches.length;
    average.g += p.g / patches.length;
    average.b += p.b / patches.length;
  });
}

// ---------- lamps ----------
const spot = (color, { res = 2048, near = 0.5, far = 24, size = 0.1 } = {}) => {
  const l = new THREE.SpotLight(color, 0, 0, 0.3, 0.6, 2);
  l.castShadow = res > 0;
  if (res) {
    l.shadow.mapSize.set(res, res);
    l.shadow.camera.near = near;
    l.shadow.camera.far = far;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.012;
    l.shadow.radius = 1.6;
  }
  l.layers.enable(1);
  l.userData = { at: V(), to: V(), size, level: 0, beam: 1 };
  scene.add(l, l.target);
  return l;
};
export const lamps = {
  key: spot("#fff", { near: 3, far: 16, size: 0.16 }),
  rim: spot("#fff", { res: 1024, near: 1.5, far: 14, size: 0.12 }),
  glow: spot("#fff", { res: 2048, near: 0.15, far: 18, size: 0 }),
  seats: spot("#fff", { res: 2048, near: 1, far: 20, size: 0.35 }),
  soft: spot("#fff", { res: 0 }),
  low: spot("#fff", { res: 0 }),
  rows: spot("#fff", { res: 0 }), // the seats at the back
};
lamps.key.shadow.normalBias = 0.003; // more than this eats holes in the shadow of the lapel
lamps.glow.angle = 1.4;
lamps.glow.penumbra = 1;
lamps.glow.shadow.bias = -0.002;
lamps.glow.shadow.normalBias = 0.03;
export const aim = (l, at, to, angle, edge, level, color, beam) => {
  Object.assign(l.userData, { level, beam });
  l.userData.at.set(...at);
  l.userData.to.set(...to);
  l.angle = rad(angle);
  l.penumbra = edge;
  l.color.copy(C(color));
};
export const sky = new THREE.HemisphereLight("#8fa6c8", "#3a2a1c", 0);
sky.layers.enable(1);
scene.add(sky);

// lamps that wash the walls: they cost nothing for anybody else in the room
const WASH = 40;
export const wash = {
  n: 0,
  uP: { value: Array.from({ length: WASH }, () => new THREE.Vector4()) },
  uD: { value: Array.from({ length: WASH }, () => new THREE.Vector4()) },
  uC: { value: Array.from({ length: WASH }, () => V()) },
  uN: { value: 0 },
  list: [],
};
export const addWash = (group, p, d, color, level, cone = 0.55) => {
  const i = wash.list.length;
  wash.uP.value[i].set(...p, 0);
  wash.uD.value[i].set(
    ...V(...d)
      .normalize()
      .toArray(),
    Math.cos(cone),
  );
  wash.list.push({ group, color, level });
  wash.uN.value = i + 1;
};
export const washed = (m) => {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r);
    Object.assign(s.uniforms, {
      wP: wash.uP,
      wD: wash.uD,
      wC: wash.uC,
      wN: wash.uN,
    });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vW; varying vec3 vWN;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 nn=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; nn=mat3(instanceMatrix)*nn;
        #endif
        vW=(modelMatrix*q).xyz; vWN=mat3(modelMatrix)*nn; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform vec4 wP[${WASH}], wD[${WASH}]; uniform vec3 wC[${WASH}]; uniform int wN;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        { vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.), E=vec3(0.);
          for(int i=0;i<wN;i++){ vec3 L=wP[i].xyz-vW; float d2=dot(L,L); L/=sqrt(d2);
            float a=dot(-L,wD[i].xyz); E+=wC[i]*(.15+.85*max(dot(wn,L),0.))*smoothstep(wD[i].w,mix(wD[i].w,1.,.75),a)/(d2+.03); }
          totalEmissiveRadiance+=diffuseColor.rgb*E; }`,
      );
  };
  return m;
};

// ---------- the mirror in the stage floor, or in a table ----------
const mirror = new THREE.WebGLRenderTarget(W >> 1, H >> 1, {
    type: THREE.HalfFloatType,
    samples: 0,
  }),
  mCam = new THREE.PerspectiveCamera(),
  uMir = { value: new THREE.Matrix4() },
  uSeed = { value: 0 };
export const inMirror = 1; // things on this layer are seen in the floor
mCam.layers.set(inMirror);
export const glossy = (m, k = 0.5) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mT: { value: mirror.texture },
      mM: uMir,
      mS: uSeed,
      mK: { value: k },
    });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec4 vM; varying vec3 vMW; uniform mat4 mM;",
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n{ vec4 q=modelMatrix*vec4(transformed,1.); vMW=q.xyz; vM=mM*q; }",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec4 vM; varying vec3 vMW; uniform sampler2D mT; uniform float mS,mK;
        float mh(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        { vec2 q=vM.xy/vM.w; vec3 v=normalize(cameraPosition-vMW), rf=vec3(0.);
          float a0=mh(gl_FragCoord.xy), r0=mh(gl_FragCoord.yx+31.);
          for(int i=0;i<6;i++){ float k=mS*6.+float(i), a=(a0+k*.618034)*6.2832, r=sqrt(fract(r0+k*.754878));
           rf+=min(texture2D(mT,q+vec2(cos(a)*.010,sin(a)*.034)*r*(.75+.5*roughnessFactor)).rgb,vec3(6.)); }
          float fr=.045+.955*pow(1.-max(v.y,0.),5.);
          totalEmissiveRadiance+=rf/6.*fr*mK*(1.25-roughnessFactor); }`,
      );
  };
  return m;
};
function drawMirror() {
  // the same view from under the surface, cut off at the surface
  mCam.position.set(
    cam.position.x,
    2 * MIRROR - cam.position.y,
    cam.position.z,
  );
  const f = V(0, 0, -1).applyQuaternion(cam.quaternion),
    u = V(0, 1, 0).applyQuaternion(cam.quaternion);
  mCam.up.set(-u.x, u.y, -u.z);
  mCam.lookAt(mCam.position.clone().add(V(f.x, -f.y, f.z)));
  mCam.updateMatrixWorld(true);
  mCam.matrixWorldInverse.copy(mCam.matrixWorld).invert();
  mCam.projectionMatrix.copy(cam.projectionMatrix);
  uMir.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(mCam.projectionMatrix)
    .multiply(mCam.matrixWorldInverse);
  const p = new THREE.Plane(V(0, 1, 0), -MIRROR).applyMatrix4(
      mCam.matrixWorldInverse,
    ),
    c = new THREE.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant),
    e = mCam.projectionMatrix.elements,
    q = new THREE.Vector4(
      (Math.sign(c.x) + e[8]) / e[0],
      (Math.sign(c.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    );
  c.multiplyScalar(2 / c.dot(q));
  e[2] = c.x;
  e[6] = c.y;
  e[10] = c.z + 1;
  e[14] = c.w;
  mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();
  renderer.setRenderTarget(mirror);
  renderer.render(scene, mCam);
}

// ---------- passes ----------
const HF = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  },
  view = new THREE.WebGLRenderTarget(W, H, {
    ...HF,
    depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType),
  }),
  sum = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.FloatType,
    depthBuffer: false,
  }),
  flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
  qs = new THREE.Scene();
quad.frustumCulled = false;
qs.add(quad);
const pass = (fragmentShader, uniforms, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    fragmentShader,
    vertexShader:
      "varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }",
    depthTest: false,
    depthWrite: false,
    ...o,
  });
const run = (m, target) => {
  quad.material = m;
  renderer.setRenderTarget(target);
  renderer.autoClear = false; // samples add up
  renderer.render(qs, flat);
  renderer.autoClear = true;
};
const BEAMS = 2,
  SH = 2;
const hz = pass(
  /* glsl */ `
#include <packing>
varying vec2 vU; uniform sampler2D tC,tD; uniform mat4 iVP; uniform vec3 eye; uniform float seed,time,dens,share;
uniform int nB; uniform vec3 bP[${BEAMS}],bD[${BEAMS}],bC[${BEAMS}]; uniform vec2 bA[${BEAMS}]; uniform int bS[${BEAMS}];
uniform sampler2D s0,s1; uniform mat4 sM[${SH}]; uniform vec3 fog, gP,gC; uniform float air;
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float smoke(vec3 p){ vec3 q=p*vec3(.8,1.1,.8)+vec3(time*.05,-time*.03,time*.02); return .45+.8*n3(q)+.35*n3(q*2.7+7.); }
float lit(int k,vec3 p){ if(k<0) return 1.; vec4 q=sM[k]*vec4(p,1.); vec3 c=q.xyz/q.w; if(q.w<=0.||c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.;
 vec4 v=k==0?texture2D(s0,c.xy):texture2D(s1,c.xy); return step(c.z-.001,unpackRGBAToDepth(v)); }
float hg(float c,float g){ return .0796*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
void main(){
 vec3 col=texture2D(tC,vU).rgb; float z=texture2D(tD,vU).r;
 vec4 w=iVP*vec4(vU*2.-1.,z*2.-1.,1.); vec3 P=w.xyz/w.w, d=P-eye; float T=min(length(d),40.); d=normalize(d);
 float e=exp(-dens*.35*T); vec3 add=vec3(0.);
 // the lit air is soft: every second sample looks at it, and counts twice
 if(air>0.){
 // every pixel starts somewhere else, and somewhere new in the next frame, so what's left over looks like film grain
 vec2 g0=gl_FragCoord.xy+vec2(fract(time*7.31)*977.,fract(time*3.77)*613.);
 float j=fract(h2(g0)+seed*.618034), j2=fract(h2(g0.yx+71.)+seed*.754878);
 for(int i=0;i<nB;i++){
  // where the line of sight passes through this cone of light
  vec3 o=eye-bP[i]; float a=dot(d,bD[i]),b=dot(o,bD[i]),c2=bA[i].x*bA[i].x;
  float A=a*a-c2,B=2.*(a*b-dot(d,o)*c2),Q=b*b-dot(o,o)*c2,D=B*B-4.*A*Q; if(D<0.) continue;
  D=sqrt(D); float t0=(-B-D)/(2.*A),t1=(-B+D)/(2.*A); if(t0>t1){float s=t0;t0=t1;t1=s;}
  if(A<0.){ if(b+.5*(t0+t1)*a<0.) continue; } else if(a>0.){ t0=t1; t1=T; } else { t1=t0; t0=0.; }
  t0=max(t0,0.); t1=min(t1,T); if(t1<=t0) continue;
  const int N=5; float dt=(t1-t0)/float(N);
  for(int s=0;s<N;s++){ vec3 p=eye+d*(t0+(float(s)+fract(j+float(s)*.381966+float(i)*.27))*dt), L=p-bP[i]; float r2=dot(L,L); L/=sqrt(r2);
   float at=smoothstep(bA[i].x,bA[i].y,dot(L,bD[i])); if(at<=0.) continue;
   add+=bC[i]*at/(r2+.05)*(hg(dot(L,-d),.55)*.8+.016)*smoke(p)*dt*lit(bS[i],p); } }
 // the air in front of the screen glows with it
 { vec3 o=gP-eye; float m=dot(o,d), D=sqrt(max(dot(o,o)-m*m,.12)), a0=atan(-m,D), a1=atan(T-m,D);
   for(int s=0;s<3;s++){ float a=mix(a0,a1,(float(s)+j2)/3.); vec3 p=eye+d*(m+D*tan(a)), L=p-gP; float r=length(L);
    add+=gC*max(L.z/r,0.)*.0265*smoke(p)*(a1-a0)/D; } }
 }
 gl_FragColor=vec4((col*e+add*dens*air+fog*(1.-e))*share,1.); }`,
  {
    tC: { value: view.texture },
    tD: { value: view.depthTexture },
    iVP: { value: new THREE.Matrix4() },
    eye: { value: V() },
    seed: { value: 0 },
    time: { value: 0 },
    dens: { value: 0.03 },
    share: { value: 1 },
    air: { value: 1 },
    nB: { value: 0 },
    bP: { value: Array.from({ length: BEAMS }, () => V()) },
    bD: { value: Array.from({ length: BEAMS }, () => V()) },
    bC: { value: Array.from({ length: BEAMS }, () => V()) },
    bA: { value: Array.from({ length: BEAMS }, () => new THREE.Vector2()) },
    bS: { value: Array(BEAMS).fill(-1) },
    s0: { value: null },
    s1: { value: null },
    sM: { value: Array.from({ length: SH }, () => new THREE.Matrix4()) },
    fog: { value: V() },
    gP: { value: V() },
    gC: { value: V() },
  },
  {
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendEquation: THREE.AddEquation,
  },
);
renderer.extensions.get("EXT_color_buffer_float");
renderer.extensions.get("EXT_float_blend");
renderer.extensions.get("OES_texture_float_linear");

// bloom: five sizes of blur
const LV = [2, 4, 8, 16, 32].map((k) =>
    [0, 1].map(
      () =>
        new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(W / k)),
          Math.max(1, Math.floor(H / k)),
          { ...HF, depthBuffer: false },
        ),
    ),
  ),
  down = pass(
    `varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float cut;
  void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-.5:.5,i<2?-.5:.5)*px; vec3 q=min(texture2D(t,vU+o).rgb,vec3(12.)); c+=q; } c*=.25;
  if(cut>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(cut*.4,cut*2.,l); } gl_FragColor=vec4(c,1.); }`,
    {
      t: { value: null },
      px: { value: new THREE.Vector2() },
      cut: { value: 0 },
    },
  ),
  blur = pass(
    `varying vec2 vU; uniform sampler2D t; uniform vec2 d;
  void main(){ vec3 c=vec3(0.); float s=0.; for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/13.); c+=texture2D(t,vU+d*float(i)).rgb*w; s+=w; } gl_FragColor=vec4(c/s,1.); }`,
    { t: { value: null }, d: { value: new THREE.Vector2() } },
  ),
  print = pass(
    `varying vec2 vU; uniform sampler2D t,b0,b1,b2,b3,b4; uniform float n,bl,asp; ${FILM}
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){ vec3 c=texture2D(t,vU).rgb;
   vec3 g=texture2D(b0,vU).rgb*.30+texture2D(b1,vU).rgb*.26+texture2D(b2,vU).rgb*.2+texture2D(b3,vU).rgb*.14+texture2D(b4,vU).rgb*.1;
   c+=g*bl; vec2 q=(vU-.5)*vec2(asp,1.); c*=1.-.34*smoothstep(.45,1.15,length(q));
   c=film(c); c=mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
   float gr=h(gl_FragCoord.xy+vec2(n*17.3,n*5.1))+h(gl_FragCoord.xy+vec2(n*3.7,n*11.9)+99.)-1.;
   gl_FragColor=vec4(c+gr*.011*(1.2-c)+(h(gl_FragCoord.yx+n)-.5)/255.,1.); }`,
    {
      t: { value: sum.texture },
      ...Object.fromEntries(
        LV.map((l, i) => ["b" + i, { value: l[0].texture }]),
      ),
      n: { value: 0 },
      bl: { value: 0.12 },
      asp: { value: W / H },
    },
  );
const finish = (n) => {
  let src = sum.texture,
    w = W,
    h = H;
  LV.forEach(([a, b], i) => {
    down.uniforms.t.value = src;
    down.uniforms.px.value.set(1 / w, 1 / h);
    down.uniforms.cut.value = i ? 0 : 0.35;
    run(down, a);
    blur.uniforms.t.value = a.texture;
    blur.uniforms.d.value.set(1 / a.width, 0);
    run(blur, b);
    blur.uniforms.t.value = b.texture;
    blur.uniforms.d.value.set(0, 1 / a.height);
    run(blur, a);
    src = a.texture;
    w = a.width;
    h = a.height;
  });
  print.uniforms.n.value = n % 997;
  // a full white screen must not fog its own letters: the lens glows less the more there is to glow
  print.uniforms.bl.value =
    0.12 /
    (1 + 2.5 * uScreen.value * Math.max(average.r, average.g, average.b));
  run(print, null);
};

// ---------- one frame ----------
const R2 = (i, k) =>
  (i * (k ? 0.5698402909980532 : 0.7548776662466927) + 0.5) % 1;
const disk = (i, r) => {
  const a = R2(i, 0) * 6.2832,
    q = Math.sqrt(R2(i, 1)) * r;
  return [Math.cos(a) * q, Math.sin(a) * q];
};
const bias = new THREE.Matrix4().set(
  0.5,
  0,
  0,
  0.5,
  0,
  0.5,
  0,
  0.5,
  0,
  0,
  0.5,
  0.5,
  0,
  0,
  0,
  1,
);
// shot: { at, to, fov, focus, lens }. room: what the lamps do. move(k): poses everybody for piece k of the open shutter
export function render({ shot, room, t, spp, pieces, move, frame }) {
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0, 0);
  renderer.clear();
  const eye = V(...shot.at),
    { key, rim, glow, seats, soft, low, rows } = lamps;
  let last = -1;
  renderer.shadowMap.autoUpdate = false;
  uScreen.value = room.screen;
  Object.assign(uSheen.value, room.sheen);
  for (let s = 0; s < spp; s++) {
    const piece = Math.floor((s * pieces) / spp);
    if (piece !== last) move(piece);
    // the lens: a point on its glass, and a point within the pixel
    cam.fov = shot.fov;
    cam.near = 0.3;
    cam.far = 60;
    cam.position.copy(eye);
    cam.lookAt(...shot.to);
    cam.updateProjectionMatrix();
    const [lx, ly] = disk(s + 3, shot.lens || 0),
      e = cam.projectionMatrix.elements,
      f = shot.focus;
    cam.translateX(lx);
    cam.translateY(ly);
    e[8] = -(lx * e[0]) / f + ((R2(s, 0) - 0.5) * 2.2) / W;
    e[9] = -(ly * e[5]) / f + ((R2(s, 1) - 0.5) * 2.2) / H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld(true);
    // lamps have a size, so shadows have soft edges
    for (const l of [key, rim, seats, soft, low, rows]) {
      const u = l.userData,
        [a, b] = disk(s + 11, u.size);
      // a window or a ceiling is a lamp as wide as the wall: every sample shines from another part of it
      const over = (k) =>
        (u.spread || []).reduce(
          (m, d, i) => m + d[k] * (2 * R2(s + 11, i) - 1),
          0,
        );
      l.visible = u.level > 0;
      l.intensity = u.level;
      l.position.set(
        u.at.x + a + over(0),
        u.at.y + b * 0.6 + over(1),
        u.at.z + b * 0.6 + over(2),
      );
      l.target.position.copy(u.to);
    }
    // one patch of the screen shines for all of it. Across the samples every patch gets its turn
    const N = patches.length,
      i = Math.floor(((s * 0.618034 + 0.31) % 1) * N),
      px = (i % NX) + R2(s, 0),
      py = Math.floor(i / NX) + R2(s, 1);
    let m = 0;
    for (let q = 0; q < N; q++)
      m += Math.max(patches[q].r, patches[q].g, patches[q].b);
    glow.visible = m > 0.02;
    const area = SCREEN.w * SCREEN.h * room.screen * room.spill;
    glow.position.set(
      SCREEN.x + (px / NX - 0.5) * SCREEN.w,
      SCREEN.y + SCREEN.h * (1 - py / NY),
      SCREEN.z + 0.03,
    );
    glow.target.position.copy(glow.position).add(V(0, -0.02, 1));
    glow.color.copy(patches[i]);
    glow.intensity = area;
    const h = hz.uniforms;
    h.gP.value.copy(glow.position);
    h.gC.value
      .set(glow.color.r, glow.color.g, glow.color.b)
      .multiplyScalar(area * 0.14);

    scene.updateMatrixWorld();
    // forty people make this shadow slow to draw, and nobody sees how soft it is
    seats.shadow.autoUpdate = false;
    seats.shadow.needsUpdate =
      s % 4 === 0 || piece !== last || !!seats.userData.spread;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(view);
    uSeed.value = s;
    if (piece !== last) {
      drawMirror(); // the first render also makes the shadows
      renderer.shadowMap.needsUpdate = true;
    }
    last = piece;
    renderer.setRenderTarget(view);
    renderer.render(scene, cam);
    // haze
    h.iVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    h.eye.value.copy(cam.position);
    h.seed.value = s;
    h.time.value = t;
    h.dens.value = room.haze * 0.05;
    h.share.value = 1 / spp;
    h.air.value = spp < 8 ? 1 : s % 2 ? 0 : spp / Math.ceil(spp / 2);
    let n = 0;
    [key, rim].forEach((l, k) => {
      const u = l.userData;
      h.bP.value[n].copy(l.position);
      h.bD.value[n].copy(l.target.position).sub(l.position).normalize();
      h.bC.value[n]
        .set(l.color.r, l.color.g, l.color.b)
        .multiplyScalar(u.level * u.beam);
      h.bA.value[n].set(
        Math.cos(l.angle),
        Math.cos(l.angle * (1 - l.penumbra)),
      );
      h.bS.value[n] = -1;
      if (l.shadow.map) {
        h.bS.value[n] = k;
        h["s" + k].value = l.shadow.map.texture;
        h.sM.value[k].copy(l.shadow.matrix);
      }
      n++;
    });
    h.nB.value = n;
    h.fog.value.set(...room.fog);
    run(hz, sum);
  }
  finish(frame);
}
export const pixels = () => {
  const gl = renderer.getContext(),
    b = new Uint8Array(W * H * 4);
  renderer.setRenderTarget(null);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
  return b;
};
