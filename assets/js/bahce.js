/* Kaydırdıkça kurulan bahçe: toprak -> sulama -> rulo çim -> taş ve pergola -> bitki -> akşam ışığı.
   three.js (assets/js/vendor/three.min.js, MIT). site.js yalnızca bölüm yaklaşınca yükler.
   kur(kutu, {dar}) -> { ilerle(p), ciz(saniye, ms), boyut(), cevir(aci) } */
import * as T from "./vendor/three.min.js";

const EN = 26, BOY = 17, KALIN = 2.3; // arsa, metre
const SERIT = 6; // rulo çim şeridi
const { PI, sin, cos, min, max, abs, sqrt, floor, hypot } = Math;
const kis = (x, a = 0, b = 1) => min(b, max(a, x));
const aralik = (p, a, b) => kis((p - a) / (b - a));
const yum = (t) => t * t * (3 - 2 * t);
const cikis = (t) => 1 - (1 - t) ** 3;
const yayli = (t) => { const c = 1.25; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const zipla = (t) => (t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.1 * sin(((t - 0.62) / 0.38) * PI) * (1 - (t - 0.62) / 0.38));
let tohum = 7;
const r = () => { tohum = (tohum + 0x6d2b79f5) | 0; let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ra = (a, b) => a + r() * (b - a);
const karma = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
const gurultu = (x, y) => { const i = floor(x), j = floor(y), u = yum(x - i), v = yum(y - j); return (karma(i, j) * (1 - u) + karma(i + 1, j) * u) * (1 - v) + (karma(i, j + 1) * (1 - u) + karma(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => gurultu(x, y) * 0.55 + gurultu(x * 2.1, y * 2.1) * 0.28 + gurultu(x * 4.3, y * 4.3) * 0.17;

// ---------- yerleşim planı ----------
const AVLU = { x: 6.6, z: -2.4, w: 7, d: 5.4 };
const ATES = { x: 9, z: 4.7, r: 1.95 };
const yol = new T.CatmullRomCurve3([[-3.4, 8.6], [-3.1, 6.2], [-1.6, 3.4], [0.6, 0.6], [3.2, -1.4]].map(([x, z]) => new T.Vector3(x, 0, z)));
const yol2 = new T.CatmullRomCurve3([[7.3, 0.2], [7.7, 1.6], [8.4, 3]].map(([x, z]) => new T.Vector3(x, 0, z)));
const TARH = [{ x: -7.6, z: 4.7, a: 3.5, b: 1.75 }, { x: 1.9, z: 6.5, a: 2.9, b: 1.15 }, { x: 4.9, z: 1.15, a: 1.9, b: 0.62 }];
const AGAC = [
  { x: -9.3, z: -4.9, h: 5.6, r: 2.25, t: 0 }, { x: -4.9, z: -5.9, h: 4.3, r: 1.7, t: 1 }, { x: 0.2, z: -5.7, h: 5.9, r: 2.2, t: 0 },
  { x: 11.6, z: -6.6, h: 3.9, r: 1.35, t: 1 }, { x: -11.4, z: 0.6, h: 3.6, r: 1.4, t: 2 }, { x: 11.9, z: 7.3, h: 3.1, r: 1.1, t: 2 },
];
const FISKIYE = [[-9.2, 1.6], [-4.6, -2.4], [2.9, 3.9], [-5.6, 7.5], [1.2, -3.1], [11.6, 1.2]];
const yolNokta = [...yol.getSpacedPoints(60).map((v) => [v.x, v.z, 0.78]), ...yol2.getSpacedPoints(14).map((v) => [v.x, v.z, 0.55])];
const tasMi = (x, z) => {
  const ax = abs(x - AVLU.x) - AVLU.w / 2, az = abs(z - AVLU.z) - AVLU.d / 2;
  let d = max(ax, az);
  d = min(d, hypot(x - ATES.x, z - ATES.z) - ATES.r);
  for (const [px, pz, w] of yolNokta) d = min(d, hypot(x - px, z - pz) - w);
  return d; // negatif: taş alanı
};
const tarhMi = (x, z) => { let d = 9; for (const t of TARH) d = min(d, (hypot((x - t.x) / t.a, (z - t.z) / t.b) - 1) * t.b); for (const a of AGAC) d = min(d, hypot(x - a.x, z - a.z) - 0.55); return max(d, -9); };

// ---------- dokular ----------
const tuval = (w, h, ciz) => { const c = document.createElement("canvas"); c.width = w; c.height = h; ciz(c.getContext("2d"), w, h); return c; };
const doku = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const toprakDoku = () => doku(tuval(1024, 670, (g, w, h) => {
  const im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbm(x / 60, y / 60), k = karma(x * 0.7, y * 1.3), i = (y * w + x) * 4;
    const v = 0.62 + n * 0.62 + (k - 0.5) * 0.24;
    d[i] = 108 * v; d[i + 1] = 78 * v; d[i + 2] = 53 * v; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.6 ? `rgba(48,28,16,${ra(0.2, 0.6)})` : `rgba(190,160,124,${ra(0.15, 0.5)})`; g.beginPath(); g.arc(r() * w, r() * h, ra(0.6, 2.6), 0, 7); g.fill(); }
}));
const kesitDoku = (oran) => doku(tuval(oran > 1.2 ? 2048 : 1340, 180, (g, w, h) => {
  const kat = [[0, "#4b2f1c"], [0.2, "#7a5233"], [0.52, "#a67b4f"], [0.8, "#8c8371"]];
  kat.forEach(([y, renk], i) => {
    g.fillStyle = renk; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) g.lineTo(x, i ? h * y + (fbm(x / 90 + i * 9, i) - 0.5) * 26 : 0);
    g.lineTo(w, h); g.fill();
  });
  for (let i = 0; i < 2600; i++) { const y = r() * h; g.fillStyle = r() < 0.5 ? `rgba(30,18,10,${ra(0.1, 0.35)})` : `rgba(226,200,164,${ra(0.08, 0.3)})`; g.beginPath(); g.ellipse(r() * w, y, ra(1, 4), ra(0.8, 2.4), 0, 0, 7); g.fill(); }
  for (let i = 0; i < 420; i++) { const s = ra(4, 13); g.fillStyle = `hsl(${ra(32, 44)} ${ra(8, 18)}% ${ra(48, 74)}%)`; g.beginPath(); g.ellipse(r() * w, ra(h * 0.84, h), s, s * 0.68, ra(-0.4, 0.4), 0, 7); g.fill(); }
}));
// R: taş alanı, G: tarh
const maskeDoku = () => doku(tuval(520, 340, (g, w, h) => {
  const im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x / w - 0.5) * EN, Z = (y / h - 0.5) * BOY, i = (y * w + x) * 4, n = (gurultu(X * 3, Z * 3) - 0.5) * 0.12;
    d[i] = 255 * kis(0.5 - (tasMi(X, Z) + n) * 5); d[i + 1] = 255 * kis(0.5 - (tarhMi(X, Z) + n) * 5); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}), false);
const parilti = () => doku(tuval(64, 64, (g) => { const a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, "rgba(255,255,255,1)"); a.addColorStop(0.25, "rgba(255,255,255,.5)"); a.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = a; g.fillRect(0, 0, 64, 64); }), false);

export function kur(kutu, { dar }) {
  const cizer = new T.WebGLRenderer({ canvas: kutu.querySelector("canvas"), antialias: true, alpha: true, powerPreference: "high-performance" });
  cizer.setPixelRatio(min(devicePixelRatio || 1, dar ? 1.75 : 1.6));
  cizer.setClearColor(0, 0);
  cizer.toneMapping = T.ACESFilmicToneMapping;
  cizer.shadowMap.enabled = true;
  cizer.shadowMap.type = T.PCFShadowMap;
  cizer.shadowMap.autoUpdate = false;
  const sahne = new T.Scene();
  const kamera = new T.PerspectiveCamera(28, 1, 2, 500);

  // ---------- ışık ----------
  const gok = new T.HemisphereLight(0xffffff, 0x9a7d52, 1.5);
  const gunes = new T.DirectionalLight(0xfff0d2, 3.4);
  gunes.position.set(-15, 25, 11);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(dar ? 1024 : 2048, dar ? 1024 : 2048);
  Object.assign(gunes.shadow.camera, { left: -18, right: 18, top: 15, bottom: -15, near: 5, far: 60 });
  gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.05; gunes.shadow.radius = 3;
  const avluIsik = new T.PointLight(0xffb35c, 0, 13, 1.6); avluIsik.position.set(AVLU.x, 2.5, AVLU.z);
  const atesIsik = new T.PointLight(0xff7a2a, 0, 11, 1.6); atesIsik.position.set(ATES.x, 0.9, ATES.z);
  sahne.add(gok, gunes, avluIsik, atesIsik);

  // ---------- ortak gölgelendirici eklemeleri ----------
  const lamba = [];
  yol.getSpacedPoints(5).slice(0, 5).forEach((p, i) => { const t = yol.getTangentAt(i / 5); const s = i % 2 ? 1 : -1; lamba.push([p.x - t.z * 1.12 * s, min(p.z, 8) + t.x * 1.12 * s]); });
  lamba.push([10.8, 0.9], [-9.3, -3.4], [0.6, -4.3]);
  const U = {
    uZaman: { value: 0 }, uGece: { value: 0 }, uSerit: { value: new Array(SERIT).fill(0) }, uTas: { value: 0 }, uBuyu: { value: new Array(16).fill(0) }, uCicek: { value: 0 },
    uLamba: { value: lamba.map(([x, z]) => new T.Vector2(x, z)) }, uMaske: { value: maskeDoku() },
  };
  const F_ISIK = `uniform float uGece; uniform vec2 uLamba[${lamba.length}]; varying vec3 vDunya;
    float lambaIsik(){ float t=0.; for(int i=0;i<${lamba.length};i++){ vec2 d=vDunya.xz-uLamba[i]; t+=exp(-dot(d,d)*.62); }
      vec2 a=vDunya.xz-vec2(${ATES.x.toFixed(1)},${ATES.z.toFixed(1)}); t+=.9*exp(-dot(a,a)*.16);
      vec2 b=(vDunya.xz-vec2(${AVLU.x.toFixed(1)},${AVLU.z.toFixed(1)}))/vec2(1.5,1.2); t+=.75*exp(-dot(b,b)*.17);
      return t*uGece*exp(-max(-vDunya.y*4.,vDunya.y*.24)); }`;
  const F_SON = `#include <opaque_fragment>
    gl_FragColor.rgb += diffuseColor.rgb*vec3(1.,.62,.26)*lambaIsik()*1.7;`;
  const yama = (m, ad, { vBas = "", vGovde = "", vNormal = "", fBas = "", fRenk = "" }) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vDunya; uniform float uZaman;\n${vBas}`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${vNormal}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vGovde}\nvDunya = (modelMatrix*vec4(transformed,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${F_ISIK}\n${fBas}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${fRenk}`)
        .replace("#include <opaque_fragment>", F_SON);
    };
    m.customProgramCacheKey = () => ad;
    return m;
  };
  const tekYon = (m) => { const e = m.onBeforeCompile; m.onBeforeCompile = (s) => { e(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;"); }; return m; };
  const golge = (vBas, vGovde) => {
    const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform float uZaman;\n${vBas}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${vGovde}`); };
    m.customProgramCacheKey = () => "golge" + vBas.length + "_" + vGovde.length;
    return m;
  };

  // ---------- toprak ----------
  const zemin = new T.PlaneGeometry(EN, BOY, 156, 102).rotateX(-PI / 2);
  const zp = zemin.attributes.position;
  const tepe = new Float32Array(zp.count);
  for (let i = 0; i < zp.count; i++) {
    const x = zp.getX(i), z = zp.getZ(i);
    const kenar = yum(kis(min(EN / 2 - abs(x), BOY / 2 - abs(z)) / 1.6));
    const yigin = 1.5 * Math.exp(-((x + 6.5) ** 2 / 9 + (z + 2) ** 2 / 5)) + 1.15 * Math.exp(-((x - 7) ** 2 / 6 + (z - 2.6) ** 2 / 4)) + 0.7 * Math.exp(-((x - 1) ** 2 / 4 + (z + 4.5) ** 2 / 3));
    tepe[i] = 1.55 * kenar * (yigin + (fbm(x * 0.55 + 9, z * 0.55) - 0.36) * 1.25 + (fbm(x * 2.2, z * 2.2) - 0.5) * 0.3);
  }
  const zeminMalz = yama(new T.MeshStandardMaterial({ map: toprakDoku(), roughness: 1 }), "zemin", {
    fBas: `uniform float uSerit[${SERIT}]; uniform float uTas; uniform sampler2D uMaske;`,
    fRenk: `{ vec2 k=vec2(vDunya.x/${EN.toFixed(1)}+.5, vDunya.z/${BOY.toFixed(1)}+.5); vec3 ms=texture2D(uMaske,vec2(k.x,1.-k.y)).rgb;
      float s=clamp(floor(k.y*${SERIT.toFixed(1)}),0.,${(SERIT - 1).toFixed(1)}); float f=mod(s,2.)<.5?k.x:1.-k.x; float o=0.;
      for(int i=0;i<${SERIT};i++){ if(float(i)==s) o=uSerit[i]; }
      float ton=dot(diffuseColor.rgb,vec3(.6,.9,.6)); float acik=step(f,o)*(1.-max(ms.r,ms.g));
      vec3 cim=mix(vec3(.07,.13,.025),vec3(.13,.21,.04),clamp(ton*3.2,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,cim,acik);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.44,.32)*(.55+ton*1.9),ms.r*uTas);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.42,.38),ms.g*step(f,o)); }`,
  });
  const toprak = new T.Mesh(zemin, zeminMalz);
  toprak.receiveShadow = true;
  const yanMalz = (o) => yama(new T.MeshStandardMaterial({ map: kesitDoku(o), roughness: 1 }), "yan", {});
  const [y1, y2] = [yanMalz(1.5), yanMalz(1)];
  const alt = new T.MeshBasicMaterial({ color: 0x4a3a28 });
  const bos = new T.MeshBasicMaterial({ visible: false });
  const blok = new T.Mesh(new T.BoxGeometry(EN, KALIN, BOY), [y2, y2, bos, alt, y1, y1]);
  blok.position.y = -KALIN / 2;
  sahne.add(toprak, blok);
  // maketin altındaki yumuşak gölge
  const yerGolge = new T.Mesh(new T.PlaneGeometry(EN * 1.75, BOY * 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uGece: U.uGece }, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec2 v; uniform float uGece; void main(){ vec2 q=max(abs(v*vec2(1.75,2.))-vec2(.86,.8),0.); float a=exp(-dot(q,q)*9.)*.42; gl_FragColor=vec4(.06,.05,.02,a*(1.-uGece*.3)); }` }));
  yerGolge.rotation.x = -PI / 2; yerGolge.position.set(0.6, -KALIN - 0.02, 0.5);
  sahne.add(yerGolge);

  // kesekler
  const kesekN = dar ? 260 : 520;
  const kesek = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), yama(new T.MeshStandardMaterial({ color: 0x7a5233, roughness: 1, flatShading: true }), "kesek", {}), kesekN);
  const kesekler = Array.from({ length: kesekN }, () => { const x = ra(-EN / 2 + 0.3, EN / 2 - 0.3), z = ra(-BOY / 2 + 0.3, BOY / 2 - 0.3); return { x, z, s: 0.04 + r() ** 3 * 0.24, a: r() * 6, b: r() * 6, c: new T.Color().setHSL(0.07, ra(0.2, 0.42), ra(0.18, 0.4)) }; });
  kesekler.forEach((k, i) => kesek.setColorAt(i, k.c));
  kesek.castShadow = kesek.receiveShadow = true;
  sahne.add(kesek);

  // ---------- sulama ----------
  const boruMalz = new T.MeshStandardMaterial({ color: 0x1d8fa3, roughness: 0.38 });
  const hatlar = [[[-12.9, -0.4], [-6, -0.4], [-1, -0.4], [5, -0.4], [11.6, -0.4], [11.6, 1.2]], [[-9.2, -0.4], [-9.2, 1.6]], [[-4.6, -0.4], [-4.6, -2.4]], [[1.2, -0.4], [1.2, -3.1]], [[-5.6, -0.4], [-5.6, 7.5]], [[2.9, -0.4], [2.9, 3.9]]];
  const borular = hatlar.map((n, i) => {
    const yolu = new T.CatmullRomCurve3(n.map(([x, z]) => new T.Vector3(x, 0, z)), false, "catmullrom", 0.001);
    const m = new T.Mesh(new T.TubeGeometry(yolu, 80, i ? 0.075 : 0.12, 8), boruMalz);
    m.castShadow = true; m.userData = { ad: m.geometry.index.count, bas: i ? 0.3 + i * 0.06 : 0, son: i ? 0.62 + i * 0.06 : 0.55 };
    sahne.add(m); return m;
  });
  const basliklar = FISKIYE.map(([x, z], i) => {
    const g = new T.Group(); g.position.set(x, 0, z);
    const a = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.42, 12), new T.MeshStandardMaterial({ color: 0x1b211d, roughness: 0.5 })); a.position.y = 0.2;
    const b = new T.Mesh(new T.CylinderGeometry(0.11, 0.09, 0.1, 12), new T.MeshStandardMaterial({ color: 0xcde86c, roughness: 0.5 })); b.position.y = 0.45;
    a.castShadow = true; g.add(a, b); sahne.add(g); g.userData.i = i; return g;
  });
  const suN = dar ? 420 : 900;
  const suG = new T.BufferGeometry();
  { const o = [], a = [];
    FISKIYE.forEach(([x, z], i) => { for (let k = 0; k < suN; k++) { o.push(x, 0.5, z); a.push(r(), ra(-1, 1), r(), i * 1.7); } });
    suG.setAttribute("position", new T.Float32BufferAttribute(o, 3)); suG.setAttribute("a", new T.Float32BufferAttribute(a, 4)); }
  const suMalz = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uZaman: U.uZaman, uGuc: { value: 0 }, uOlcek: { value: 1 }, uGece: U.uGece },
    vertexShader: `attribute vec4 a; uniform float uZaman,uGuc,uOlcek; varying float vA;
      void main(){ float t=fract(a.x+uZaman*.85); float yon=a.w+sin(uZaman*.55+a.w)*1.7+a.y*a.y*a.y*.5+(a.z>.5?3.14159:0.);
        float hiz=(2.4+3.*fract(a.z*7.13))*sqrt(uGuc); float y=4.6*sqrt(uGuc)*(.8+.2*fract(a.z*3.7));
        vec3 p=position+vec3(cos(yon)*hiz*t, y*t-4.9*t*t, sin(yon)*hiz*t);
        vA=uGuc*(1.-t*.55)*step(.02,p.y)*step(abs(p.x),13.0)*step(abs(p.z),8.5); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uOlcek*(.05+.07*t)/-m.z; }`,
    fragmentShader: `varying float vA; uniform float uGece; void main(){ float d=length(gl_PointCoord-.5); float s=smoothstep(.5,.1,d); gl_FragColor=vec4(mix(vec3(.93,.98,1.),vec3(.5,.62,.7),uGece),s*vA*.8); }` });
  const su = new T.Points(suG, suMalz); su.frustumCulled = false; sahne.add(su);

  // ---------- rulo çim ----------
  const ruloKapak = doku(tuval(128, 128, (g) => { g.fillStyle = "#5b3b22"; g.fillRect(0, 0, 128, 128); g.lineWidth = 6; g.strokeStyle = "#7fae35"; g.beginPath(); for (let a = 0; a < 38; a += 0.1) g.lineTo(64 + cos(a) * a * 1.65, 64 + sin(a) * a * 1.65); g.stroke(); }));
  const ruloYan = doku(tuval(256, 128, (g) => { g.fillStyle = "#5f4027"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "rgba(35,20,10,.5)" : "rgba(180,140,95,.4)"; g.fillRect(r() * 256, r() * 128, ra(1, 7), 1.4); } }));
  const kapakM = new T.MeshStandardMaterial({ map: ruloKapak, roughness: 1 });
  const rulolar = Array.from({ length: SERIT }, (_, i) => {
    const m = new T.Mesh(new T.CylinderGeometry(1, 1, BOY / SERIT - 0.08, 28).rotateX(PI / 2), [new T.MeshStandardMaterial({ map: ruloYan, roughness: 1 }), kapakM, kapakM]);
    m.castShadow = m.receiveShadow = true; m.position.z = -BOY / 2 + (i + 0.5) * (BOY / SERIT); sahne.add(m); return m;
  });
  const cimN = dar ? 26000 : 64000;
  const cg = new T.InstancedBufferGeometry();
  { const w = dar ? 0.062 : 0.045;
    cg.setAttribute("position", new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.72, 0.5, 0, w * 0.72, 0.5, 0, 0, 1, 0], 3));
    cg.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    cg.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const a = new Float32Array(cimN * 4), b = new Float32Array(cimN * 2); let n = 0;
    while (n < cimN) {
      const x = ra(-EN / 2, EN / 2), z = ra(-BOY / 2, BOY / 2);
      if (tasMi(x, z) < 0.03 || tarhMi(x, z) < 0.02) continue;
      const s = min(SERIT - 1, floor((z / BOY + 0.5) * SERIT)), f = x / EN + 0.5;
      a.set([x, z, r() * PI * 2, ra(0.2, 0.36) + gurultu(x * 0.7, z * 0.7) * 0.1], n * 4); b.set([s, s % 2 ? 1 - f : f], n * 2); n++;
    }
    cg.setAttribute("aYer", new T.InstancedBufferAttribute(a, 4)); cg.setAttribute("aSerit", new T.InstancedBufferAttribute(b, 2)); cg.instanceCount = cimN; }
  const cimMalz = tekYon(yama(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), "cim", {
    vBas: `attribute vec4 aYer; attribute vec2 aSerit; uniform float uSerit[${SERIT}]; varying float vUc; varying float vTon;`,
    vNormal: "objectNormal=normalize(vec3(sin(aYer.z)*.35,1.,cos(aYer.z)*.35));",
    vGovde: `{ float o=0.; for(int i=0;i<${SERIT};i++){ if(float(i)==aSerit.x) o=uSerit[i]; }
      float g=smoothstep(0.,.035,o-aSerit.y); float h=aYer.w*g; float u=position.y;
      float ruz=sin(uZaman*1.5+aYer.x*.55+aYer.y*.35)*.5+sin(uZaman*2.7+aYer.x*1.7-aYer.y)*.25;
      vec2 e=vec2(sin(aYer.z*3.),cos(aYer.z*3.))*.5+vec2(ruz*.55,ruz*.25);
      transformed=vec3(aYer.x+position.x*cos(aYer.z)*step(.001,g)+e.x*u*u*h, u*h, aYer.y+position.x*sin(aYer.z)*step(.001,g)+e.y*u*u*h);
      vUc=u; vTon=fract(aYer.z*5.31)*.6+.4*(sin(aYer.x*.9)*sin(aYer.y*1.1)*.5+.5); }`,
    fBas: "varying float vUc; varying float vTon;",
    fRenk: "diffuseColor.rgb=mix(vec3(.055,.11,.02),mix(vec3(.20,.34,.055),vec3(.42,.54,.12),vTon),vUc*vUc*.55+vUc*.45);",
  }));
  const cim = new T.Mesh(cg, cimMalz); cim.frustumCulled = false; cim.receiveShadow = true; sahne.add(cim);

  // ---------- parçalar: havadan inip yerine oturan taş ve ahşap ----------
  const setler = [];
  const mt = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();
  const parcaSeti = (geo, malz, liste) => {
    const m = new T.InstancedMesh(geo, malz, liste.length);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    liste.forEach((p, i) => m.setColorAt(i, new T.Color(p.c)));
    sahne.add(m); setler.push({ m, liste }); return m;
  };
  const parcaCiz = ({ m, liste }, q) => {
    liste.forEach((p, i) => {
      const t = kis((q - p.g) / (p.sure || 0.16));
      const k = t <= 0 ? 0 : min(1, t * 5);
      v3.set(p.p[0], p.p[1] + (1 - (p.yavas ? cikis(t) : zipla(t))) * (p.y ?? 4.5), p.p[2]);
      q4.setFromEuler(eu.set(p.r?.[0] || 0, (p.r?.[1] || 0) + (1 - t) * (p.don || 0), p.r?.[2] || 0));
      m.setMatrixAt(i, mt.compose(v3, q4, s3.set(p.s[0] * k, p.s[1] * k, p.s[2] * k)));
    });
    m.instanceMatrix.needsUpdate = true;
  };
  const tasMalz = yama(new T.MeshStandardMaterial({ roughness: 0.92 }), "tas", {});
  const sekil = new T.Shape();
  for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2, q = 0.44 * (0.9 + 0.2 * karma(i, 3)); sekil[i ? "lineTo" : "moveTo"](cos(a) * q, sin(a) * q); }
  const tasGeo = new T.ExtrudeGeometry(sekil, { depth: 0.07, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 1 }).rotateX(-PI / 2);
  const tasRenk = ["#cfc3ab", "#bfb297", "#d8cdb8", "#b0a48c", "#c6baa3"];
  const secR = (a) => a[floor(r() * a.length)];
  const adim = [];
  yol.getSpacedPoints(13).forEach((p, i) => adim.push({ p: [p.x + ra(-0.1, 0.1), 0.03, p.z], s: [ra(1.15, 1.45), 1, ra(0.95, 1.2)], r: [0, r() * 6, 0], c: secR(tasRenk), g: i * 0.022, don: 1.5 }));
  yol2.getSpacedPoints(3).forEach((p, i) => adim.push({ p: [p.x, 0.03, p.z], s: [0.95, 1, 0.85], r: [0, r() * 6, 0], c: secR(tasRenk), g: 0.42 + i * 0.03, don: 1.5 }));
  parcaSeti(tasGeo, tasMalz, adim);
  const kutuG = new T.BoxGeometry(1, 1, 1);
  const karo = [];
  { const nx = 10, nz = 8, kx = AVLU.w / nx, kz = AVLU.d / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) karo.push({ p: [AVLU.x - AVLU.w / 2 + (i + 0.5) * kx, 0.06, AVLU.z - AVLU.d / 2 + (j + 0.5) * kz], s: [kx - 0.035, 0.12, kz - 0.035], c: secR(tasRenk), g: 0.12 + (i + j) * 0.016, y: 2.6 }); }
  parcaSeti(kutuG, tasMalz, karo);
  const ahsap = [], A = ["#a8713f", "#b57c47", "#9b6636", "#ad7743"];
  { const w = 5.4, d = 3.9, h = 2.75, X = AVLU.x, Z = AVLU.z;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => ahsap.push({ p: [X + a * w / 2, h / 2 + 0.1, Z + b * d / 2], s: [0.2, h, 0.2], c: A[i], g: 0.42 + i * 0.03, y: 6 }));
    [-1, 1].forEach((b, i) => ahsap.push({ p: [X, h + 0.2, Z + b * d / 2], s: [w + 1, 0.24, 0.13], c: A[i], g: 0.56 + i * 0.03, y: 5 }));
    for (let i = 0; i < 9; i++) ahsap.push({ p: [X - w / 2 - 0.2 + (i / 8) * (w + 0.4), h + 0.4, Z], s: [0.1, 0.2, d + 1], c: secR(A), g: 0.62 + i * 0.012, y: 4 });
    for (let i = 0; i < 17; i++) ahsap.push({ p: [X, h + 0.53, Z - d / 2 - 0.35 + (i / 16) * (d + 0.7)], s: [w + 0.9, 0.05, 0.09], c: secR(A), g: 0.7 + i * 0.007, y: 3 });
    // masa ve oturma
    ahsap.push({ p: [X, 0.86, Z], s: [2.5, 0.09, 1], c: A[1], g: 0.8, y: 3 }, { p: [X - 0.95, 0.47, Z], s: [0.12, 0.72, 0.75], c: A[2], g: 0.78, y: 3 }, { p: [X + 0.95, 0.47, Z], s: [0.12, 0.72, 0.75], c: A[2], g: 0.78, y: 3 });
    [-1, 1].forEach((b) => ahsap.push({ p: [X, 0.54, Z + b * 0.98], s: [2.3, 0.08, 0.38], c: A[0], g: 0.83, y: 3 }, { p: [X - 0.9, 0.31, Z + b * 0.98], s: [0.1, 0.4, 0.32], c: A[2], g: 0.82, y: 3 }, { p: [X + 0.9, 0.31, Z + b * 0.98], s: [0.1, 0.4, 0.32], c: A[2], g: 0.82, y: 3 }));
    // ateş çukuru çevresi
    [0.75, 2.5, 4.1].forEach((a, i) => { const R = 1.42; ahsap.push({ p: [ATES.x + cos(a) * R, 0.36, ATES.z + sin(a) * R], s: [0.42, 0.13, 1.5], r: [0, -a, 0], c: A[i], g: 0.84 + i * 0.02, y: 3 }, { p: [ATES.x + cos(a) * R, 0.16, ATES.z + sin(a) * R], s: [0.3, 0.32, 1.1], r: [0, -a, 0], c: "#8b8372", g: 0.83 + i * 0.02, y: 3 }); }); }
  parcaSeti(kutuG, yama(new T.MeshStandardMaterial({ roughness: 0.72 }), "ahsap", {}), ahsap);
  const halka = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; halka.push({ p: [ATES.x + cos(a) * 0.62, 0.14, ATES.z + sin(a) * 0.62], s: [0.2, 0.17, 0.17], r: [r(), -a, r()], c: secR(["#8f8779", "#a39a8a", "#7c7466"]), g: 0.78 + i * 0.006, y: 2.5 }); }
  for (let i = 0; i < 4; i++) halka.push({ p: [ATES.x, 0.17, ATES.z], s: [0.07, 0.07, 0.4], r: [0.35, i * 1.6, 0], c: "#3a2415", g: 0.86, y: 2 });
  parcaSeti(new T.IcosahedronGeometry(1, 1), tasMalz, halka);

  // ---------- ağaç, çalı ve çit: yapraklar tek çizimde ----------
  const Y = { yer: [], n: [], v: [], renk: [], taban: [] };
  const YESIL = [["#2f5a1e", "#7da53a"], ["#3f6b22", "#a7c04a"], ["#264d25", "#5f9140"]];
  const c1 = new T.Color(), c2 = new T.Color();
  const yaprakKat = dar ? 0.6 : 1.7;
  const obek = (cx, cy, cz, R, basik, n, boy, renk, taban, grup, alt = 0.3) => {
    c1.set(renk[0]); c2.set(renk[1]);
    for (let i = 0; i < n * yaprakKat; i++) {
      const u = ra(-1, 1), a = r() * PI * 2, s = sqrt(1 - u * u), q = R * (0.7 + 0.32 * sqrt(r()));
      const nx = s * cos(a), ny = u, nz = s * sin(a);
      Y.yer.push(cx + nx * q, max(0.04, cy + ny * q * basik), cz + nz * q); Y.n.push(nx, ny, nz);
      const golgeli = kis(alt + (ny * 0.5 + 0.5) * 0.75 + ra(-0.15, 0.15));
      Y.v.push(r() * 6.28, boy * ra(0.75, 1.3) * (dar ? 1.25 : 0.8), grup, golgeli); Y.taban.push(taban[0], taban[1]);
      const k = kis(golgeli * 0.7 + ra(0, 0.3)); Y.renk.push(c1.r + (c2.r - c1.r) * k, c1.g + (c2.g - c1.g) * k, c1.b + (c2.b - c1.b) * k);
    }
  };
  const govdeMalz = yama(new T.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 }), "govde", {});
  const govdeler = AGAC.map((a, gi) => {
    const g = new T.Group(); g.position.set(a.x, 0, a.z);
    const dal = (x0, y0, z0, x1, y1, z1, k0, k1) => {
      const yolu = new T.CatmullRomCurve3([new T.Vector3(x0, y0, z0), new T.Vector3((x0 + x1) / 2 + ra(-0.12, 0.12), (y0 + y1) / 2, (z0 + z1) / 2 + ra(-0.12, 0.12)), new T.Vector3(x1, y1, z1)]);
      const tg = new T.TubeGeometry(yolu, 8, 1, 8), p = tg.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = floor(i / 9) / 8, m = yolu.getPointAt(t), k = k0 + (k1 - k0) * t; p.setXYZ(i, m.x + (p.getX(i) - m.x) * k, m.y + (p.getY(i) - m.y) * k, m.z + (p.getZ(i) - m.z) * k); }
      tg.computeVertexNormals(); const m = new T.Mesh(tg, govdeMalz); m.castShadow = m.receiveShadow = true; g.add(m);
    };
    const govdeH = a.h - a.r * 1.25, k = a.r * 0.085;
    dal(0, -0.05, 0, ra(-0.15, 0.15), govdeH, ra(-0.15, 0.15), k * 1.5, k);
    const n = a.t === 1 ? 5 : 8;
    obek(a.x, a.h - a.r * 0.62, a.z, a.r * 0.72, 0.9, 420, 0.2, YESIL[a.t], [a.x, a.z], gi, 0.05);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * PI * 2 + ra(-0.3, 0.3), q = a.r * ra(0.5, 0.68), y = a.h - a.r * 0.75 + (i % 3 - 1) * a.r * 0.42 + ra(-0.1, 0.1);
      const x = cos(an) * q, z = sin(an) * q;
      if (i % 2 === 0) dal(0, govdeH * 0.8, 0, x * 0.8, y, z * 0.8, k * 0.75, k * 0.25);
      obek(a.x + x, y, a.z + z, a.r * ra(0.42, 0.56), 0.82, 300, 0.19, YESIL[a.t], [a.x, a.z], gi);
    }
    obek(a.x, a.h - a.r * 0.1, a.z, a.r * 0.55, 0.8, 320, 0.19, YESIL[a.t], [a.x, a.z], gi, 0.42);
    sahne.add(g); return g;
  });
  for (let i = 0; i < 24; i++) { const x = -12.3 + i * 1.07, R = ra(0.44, 0.56); if (AGAC.some((a) => hypot(a.x - x, a.z + 8) < 0.9)) continue; obek(x, R * 0.85, -7.95, R, 0.95, 190, 0.12, YESIL[2], [x, -7.95], 6 + (i % 4)); }
  [[-10.2, 3.7, 0.62], [-4.9, 5.4, 0.5], [-7.6, 6, 0.42], [10.7, -3.9, 0.55], [10.7, -2.6, 0.45], [10.7, -1.3, 0.6], [4.2, 6.9, 0.42], [-10.7, 5.2, 0.4], [12.2, 5.4, 0.5], [2.5, -4.8, 0.55], [-2.6, -6.6, 0.6], [-7, -6.8, 0.65]].forEach(([x, z, R], i) => obek(x, R * 0.8, z, R, 0.92, 230, 0.12, YESIL[i % 3], [x, z], 10 + (i % 4)));
  const yg = new T.InstancedBufferGeometry();
  yg.setAttribute("position", new T.Float32BufferAttribute([0, -0.5, 0, 0.34, 0.02, 0.1, 0, 0.62, 0, -0.34, 0.02, 0.1], 3));
  yg.setAttribute("normal", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  yg.setIndex([0, 1, 2, 0, 2, 3]);
  [["aYer", "yer", 3], ["aN", "n", 3], ["aV", "v", 4], ["aRenk", "renk", 3], ["aTaban", "taban", 2]].forEach(([ad, k, n]) => yg.setAttribute(ad, new T.InstancedBufferAttribute(new Float32Array(Y[k]), n)));
  yg.instanceCount = Y.yer.length / 3;
  const yBas = "attribute vec3 aYer; attribute vec3 aN; attribute vec4 aV; attribute vec2 aTaban; uniform float uBuyu[16];";
  const yGovde = `{ float g=0.; for(int i=0;i<16;i++){ if(float(i)==aV.z) g=uBuyu[i]; }
    vec3 kok=vec3(aTaban.x,0.,aTaban.y); vec3 t=normalize(cross(aN,vec3(sin(aV.x),.35,cos(aV.x)))); vec3 b=cross(aN,t); vec3 n2=normalize(aN+t*sin(aV.x*7.)*.5+b*cos(aV.x*5.)*.5); t=normalize(cross(b,n2)); b=cross(n2,t);
    float s=aV.y*smoothstep(.25,1.,g);
    transformed=kok+(aYer-kok)*g+(t*position.x+b*position.y+n2*position.z)*s*2.;
    float w=sin(uZaman*1.3+aYer.x*.8+aYer.z*.6)*.5+sin(uZaman*3.1+aV.x)*.16; transformed.xz+=vec2(w,w*.5)*.028*aYer.y; }`;
  const yaprakMalz = tekYon(yama(new T.MeshLambertMaterial({ side: T.DoubleSide }), "yaprak", {
    vBas: `${yBas} attribute vec3 aRenk; varying vec3 vR;`, vNormal: "objectNormal=normalize(aN+vec3(0.,.35,0.));", vGovde: `${yGovde} vR=aRenk*(.42+.85*aV.w);`,
    fBas: "varying vec3 vR;", fRenk: "diffuseColor.rgb=vR;",
  }));
  const yaprak = new T.Mesh(yg, yaprakMalz); yaprak.frustumCulled = false; yaprak.castShadow = yaprak.receiveShadow = true; yaprak.customDepthMaterial = golge(yBas, yGovde);
  sahne.add(yaprak);

  // ---------- çiçek tarhları: duvardaki dalga deseni gibi renk şeritleri ----------
  const cicekN = dar ? 520 : 1050;
  const cig = new T.InstancedBufferGeometry();
  { const p = [], n = [], u = [], ek = (g, tip) => { const h = g.toNonIndexed(), P = h.attributes.position, N = h.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.push(tip); } };
    ek(new T.CylinderGeometry(0.012, 0.016, 0.5, 4, 1, true).translate(0, 0.25, 0), 0);
    ek(new T.SphereGeometry(0.105, 7, 5, 0, PI * 2, 0.5, PI - 0.5).scale(1, 1.35, 1).translate(0, 0.56, 0), 1);
    [0, 2.4].forEach((a) => ek(new T.PlaneGeometry(0.07, 0.36).translate(0, 0.18, 0).rotateX(0.35).rotateY(a), 0));
    cig.setAttribute("position", new T.Float32BufferAttribute(p, 3)); cig.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); cig.setAttribute("aTip", new T.Float32BufferAttribute(u, 1));
    const a = [], c = [], renkler = ["#d3222f", "#f4b52a", "#f7ead0", "#d3222f", "#e86a8d"].map((x) => new T.Color(x)); let k = 0;
    while (k < cicekN) {
      const t = TARH[r() < 0.56 ? 0 : r() < 0.7 ? 1 : 2], an = r() * PI * 2, q = sqrt(r()) * 0.95, X = cos(an) * q, Z = sin(an) * q;
      a.push(t.x + X * t.a, t.z + Z * t.b, r() * 6.28, ra(0.85, 1.25)); k++;
      const b = renkler[floor(kis((Z + sin(X * 4.2) * 0.32) * 0.36 + 0.5, 0, 0.999) * 5)]; c.push(b.r, b.g, b.b, kis((X + 1) / 2) * 0.55 + r() * 0.12);
    }
    cig.setAttribute("aYer", new T.InstancedBufferAttribute(new Float32Array(a), 4)); cig.setAttribute("aRenk", new T.InstancedBufferAttribute(new Float32Array(c), 4)); cig.instanceCount = cicekN; }
  const cBas = "attribute vec4 aYer; attribute vec4 aRenk; uniform float uCicek;";
  const cGovde = `{ float g=smoothstep(0.,.32,uCicek-aRenk.w)*aYer.w; float k=sin(uZaman*1.7+aYer.x*1.2+aYer.y)*.07; vec3 o=position*g; float cs=cos(aYer.z),sn=sin(aYer.z); o.xz=mat2(cs,sn,-sn,cs)*o.xz; o.x+=k*o.y; transformed=vec3(aYer.x,0.,aYer.y)+o; }`;
  const cicek = new T.Mesh(cig, tekYon(yama(new T.MeshLambertMaterial({ side: T.DoubleSide }), "cicek", {
    vBas: `${cBas} attribute float aTip; varying vec3 vR;`, vNormal: "objectNormal=normalize(objectNormal+vec3(0.,.6,0.));", vGovde: `${cGovde} vR=mix(vec3(.12,.26,.05),aRenk.rgb*(.7+position.y*.55),aTip);`,
    fBas: "varying vec3 vR;", fRenk: "diffuseColor.rgb=vR;",
  })));
  cicek.frustumCulled = false; cicek.castShadow = cicek.receiveShadow = true; cicek.customDepthMaterial = golge(cBas, cGovde);
  sahne.add(cicek);

  // ---------- akşam ----------
  const direkM = new T.MeshStandardMaterial({ color: 0x1c241f, roughness: 0.5 });
  const camM = new T.MeshBasicMaterial({ color: 0xffd79a });
  const direkler = lamba.map(([x, z]) => { const g = new T.Group(); g.position.set(x, 0, z); const a = new T.Mesh(new T.CylinderGeometry(0.055, 0.065, 0.72, 10), direkM); a.position.y = 0.36; const b = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.14, 10), camM); b.position.y = 0.76; const c = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.03, 14), direkM); c.position.y = 0.85; a.castShadow = true; g.add(a, b, c); sahne.add(g); return g; });
  const isikli = [...lamba.map(([x, z]) => [x, 0.77, z, 1.5])];
  for (let s = 0; s < 3; s++) for (let i = 0; i <= 8; i++) { const t = i / 8; isikli.push([AVLU.x - 2.6 + t * 5.2, 2.72 - sin(t * PI) * 0.32, AVLU.z - 1.7 + s * 1.7, 0.62]); }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(isikli.flatMap((a) => a.slice(0, 3)), 3)); pg.setAttribute("b", new T.Float32BufferAttribute(isikli.map((a) => a[3]), 1));
  const pt = parilti();
  const noktaMalz = (vs, fs, ek = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uZaman: U.uZaman, uGece: U.uGece, uOlcek: suMalz.uniforms.uOlcek, uD: { value: pt }, ...ek }, vertexShader: vs, fragmentShader: fs });
  const isiklar = new T.Points(pg, noktaMalz(
    "attribute float b; uniform float uGece,uOlcek; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); m.z+=.2; gl_Position=projectionMatrix*m; gl_PointSize=uOlcek*b*uGece/-m.z; }",
    "uniform sampler2D uD; uniform float uGece; void main(){ float a=texture2D(uD,gl_PointCoord).a; gl_FragColor=vec4(mix(vec3(1.,.55,.18),vec3(1.,.9,.7),a*a),a*uGece); }"));
  const bg = new T.BufferGeometry();
  { const p = [], a = []; for (let i = 0; i < (dar ? 45 : 80); i++) { p.push(ra(-12.5, 12.5), ra(0.4, 3.6), ra(-8, 8)); a.push(r() * 6.28); } bg.setAttribute("position", new T.Float32BufferAttribute(p, 3)); bg.setAttribute("a", new T.Float32BufferAttribute(a, 1)); }
  const bocek = new T.Points(bg, noktaMalz(
    "attribute float a; uniform float uZaman,uGece,uOlcek; varying float v; void main(){ vec3 p=position+vec3(sin(uZaman*.4+a*3.),sin(uZaman*.6+a*5.)*.4,cos(uZaman*.33+a*4.))*.7; v=uGece*pow(.5+.5*sin(uZaman*1.8+a*9.),3.); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uOlcek*.3/-m.z; }",
    "uniform sampler2D uD; varying float v; void main(){ float a=texture2D(uD,gl_PointCoord).a; gl_FragColor=vec4(vec3(.8,.95,.4),a*v); }"));
  const ag = new T.BufferGeometry();
  { const p = [], a = []; for (let i = 0; i < 60; i++) { p.push(ATES.x + ra(-0.22, 0.22), 0.2, ATES.z + ra(-0.22, 0.22)); a.push(r()); } ag.setAttribute("position", new T.Float32BufferAttribute(p, 3)); ag.setAttribute("a", new T.Float32BufferAttribute(a, 1)); }
  const ates = new T.Points(ag, noktaMalz(
    "attribute float a; uniform float uZaman,uGece,uOlcek; varying float v; void main(){ float t=fract(a+uZaman*(.7+a*.5)); vec3 p=position; p.xz=mix(p.xz,vec2(" + ATES.x.toFixed(1) + "," + ATES.z.toFixed(1) + "),t*.8)+vec2(sin(uZaman*3.+a*20.),0.)*.06*t; p.y+=t*1.15; v=t; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uOlcek*.62*(1.-t*.75)*uGece/-m.z; }",
    "uniform sampler2D uD; uniform float uGece; varying float v; void main(){ float a=texture2D(uD,gl_PointCoord).a; gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.,.18,.03),v),a*(1.-v)*.55*uGece); }"));
  [isiklar, bocek, ates].forEach((n) => { n.frustumCulled = false; sahne.add(n); });

  // ---------- kamera yolu: [ilerleme, yön, yükseklik açısı, uzaklık, hedef x, y, z] ----------
  const K = [
    [0, -0.72, 0.6, 50, 0, -0.6, 0], [0.13, -0.6, 0.5, 45, 0, -0.4, 0], [0.24, -0.34, 0.36, 33, -1.5, 0.2, 0.6], [0.36, 0.06, 0.52, 42, 0, 0, 0],
    [0.5, 0.3, 0.42, 42, 1, 0.4, 0], [0.62, 0.5, 0.32, 35, 3, 0.9, -0.4], [0.76, 0.2, 0.32, 40, -1.4, 1.9, 0], [0.88, -0.16, 0.24, 41, -1.6, 2.1, 0], [1, -0.42, 0.29, 44, -0.8, 1.3, 0],
  ];
  const kam = (p) => {
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[max(0, i - 1)], b = K[i], c = K[i + 1], d = K[min(K.length - 1, i + 2)], t = kis((p - b[0]) / (c[0] - b[0]));
    return b.slice(1).map((_, j) => { const [A0, B, C, D] = [a[j + 1], b[j + 1], c[j + 1], d[j + 1]]; return B + 0.5 * t * (C - A0 + t * (2 * A0 - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A0))); });
  };

  let W = 1, H = 1, uzak = 1, seviyeSon = -1, hedefP = 0, simP = -1, cevirH = 0, cevirS = 0;
  const boyut = () => {
    W = cizer.domElement.clientWidth; H = cizer.domElement.clientHeight; if (!W || !H) return;
    cizer.setSize(W, H, false);
    const oran = W / H; kamera.aspect = oran;
    uzak = 1.2 * (oran < 1.45 ? (1.45 / oran) ** 0.72 : 1);
    kamera.setViewOffset(W, H, oran > 1.15 ? -W * 0.06 : 0, oran > 1.15 ? H * 0.045 : H * 0.03, W, H);
    suMalz.uniforms.uOlcek.value = (H * cizer.getPixelRatio()) / (2 * Math.tan((14 * PI) / 180)); // ~ 1 m'nin piksel karşılığı
    kamera.updateProjectionMatrix(); simP = simP < 0 ? -1 : simP; tazele = true;
  };
  let tazele = true;
  const gunR = new T.Color(0xfff0d2), aksamR = new T.Color(0xff9a52), geceR = new T.Color(0xaec2dc), gokG = new T.Color(0xffffff), gokN = new T.Color(0x5a7683), yerG = new T.Color(0x9a7d52), yerN = new T.Color(0x16291d);

  const durum = (p) => {
    // toprak
    const sv = yum(aralik(p, 0.015, 0.12));
    if (abs(sv - seviyeSon) > 0.0005) { for (let i = 0; i < zp.count; i++) zp.setY(i, tepe[i] * (1 - sv)); zp.needsUpdate = true; zemin.computeVertexNormals(); seviyeSon = sv; }
    const cq = aralik(p, 0.31, 0.47), kz = (1 - sv * 0.45) * (1 - aralik(p, 0.29, 0.34));
    kesek.visible = kz > 0.01;
    if (kesek.visible) { kesekler.forEach((k, i) => { const j = kis(floor((k.x / EN + 0.5) * 157), 0, 156) + kis(floor((k.z / BOY + 0.5) * 103), 0, 102) * 157; v3.set(k.x, tepe[j] * (1 - sv) + k.s * 0.2, k.z); q4.setFromEuler(eu.set(k.a, k.b, 0)); kesek.setMatrixAt(i, mt.compose(v3, q4, s3.setScalar(k.s * kz))); }); kesek.instanceMatrix.needsUpdate = true; }
    // sulama
    const bq = aralik(p, 0.135, 0.225), gomul = aralik(p, 0.28, 0.33);
    borular.forEach((m) => { const t = yum(aralik(bq, m.userData.bas, m.userData.son)); m.visible = t > 0 && gomul < 1; m.geometry.setDrawRange(0, floor((m.userData.ad / 6) * t) * 6); m.position.y = 0.07 - gomul * 0.3; });
    basliklar.forEach((g, i) => { const t = yayli(aralik(p, 0.195 + i * 0.005, 0.225 + i * 0.005)); g.scale.setScalar(max(0.0001, t)); g.position.y = -0.03 - 0.28 * aralik(p, 0.33, 0.36) * (1 - aralik(p, 0.66, 0.69)) - 0.3 * aralik(p, 0.82, 0.85); });
    const guc = max(yum(aralik(p, 0.215, 0.25)) * (1 - aralik(p, 0.3, 0.33)), yum(aralik(p, 0.68, 0.72)) * (1 - aralik(p, 0.79, 0.83)));
    suMalz.uniforms.uGuc.value = guc; su.visible = guc > 0.01;
    // rulo çim
    rulolar.forEach((m, i) => {
      const t = aralik(cq, i * 0.09, i * 0.09 + 0.55), f = yum(t) * 0.35 + t * 0.65, yon = i % 2 ? -1 : 1;
      U.uSerit.value[i] = t >= 1 ? 1.1 : f;
      const R = sqrt(0.012 + (1 - f) * 0.36), k = aralik(p, 0.285 + i * 0.004, 0.31 + i * 0.004) * (1 - aralik(t, 0.985, 1));
      m.visible = k > 0.01 && t < 1; m.scale.set(R * k, R * k, 1); m.position.x = yon * (-EN / 2 + 0.3 + f * (EN - 0.6)); m.position.y = R * k + 0.02; m.rotation.z = -yon * 2.2 * (0.6 - R) * 26;
    });
    cim.visible = p > 0.3;
    // taş, pergola
    const tq = aralik(p, 0.47, 0.67); U.uTas.value = yum(aralik(p, 0.46, 0.52));
    setler.forEach((s) => { s.m.visible = tq > 0; if (tq > 0) parcaCiz(s, tq * 1.02); });
    // bitki
    AGAC.forEach((_, i) => { const t = aralik(p, 0.645 + i * 0.014, 0.745 + i * 0.014), g = t <= 0 ? 0 : yayli(t); U.uBuyu.value[i] = g; govdeler[i].visible = t > 0; govdeler[i].scale.setScalar(max(0.0001, g)); });
    for (let i = 6; i < 16; i++) { const t = aralik(p, 0.66 + (i - 6) * 0.01, 0.73 + (i - 6) * 0.01); U.uBuyu.value[i] = t <= 0 ? 0 : yayli(t); }
    yaprak.visible = p > 0.64;
    U.uCicek.value = aralik(p, 0.7, 0.81); cicek.visible = p > 0.695;
    // akşam
    const n = yum(aralik(p, 0.835, 0.94)), ak = yum(aralik(p, 0.8, 0.87));
    U.uGece.value = yum(aralik(p, 0.86, 0.95));
    direkler.forEach((g, i) => { const t = aralik(p, 0.77 + i * 0.006, 0.8 + i * 0.006); g.visible = t > 0; g.scale.setScalar(max(0.0001, yayli(t))); });
    camM.color.set(0xf4e6c8).lerp(c1.set(0xffe2ad), U.uGece.value);
    gunes.color.copy(gunR).lerp(aksamR, ak * (1 - n)).lerp(geceR, n); gunes.intensity = 3.4 - 2.3 * n;
    gok.color.copy(gokG).lerp(gokN, n); gok.groundColor.copy(yerG).lerp(yerN, n); gok.intensity = 1.5 - 0.6 * n;
    isiklar.visible = bocek.visible = ates.visible = U.uGece.value > 0.01;
    cizer.shadowMap.needsUpdate = true;
  };

  const ciz = (sn, ms) => {
    const once = simP;
    simP = simP < 0 ? hedefP : simP + (hedefP - simP) * (1 - Math.exp(-ms / 130));
    if (abs(hedefP - simP) < 0.00004) simP = hedefP;
    if (simP !== once || tazele) { durum(simP); tazele = false; }
    cevirS += (cevirH - cevirS) * (1 - Math.exp(-ms / 220));
    U.uZaman.value = sn;
    const g = U.uGece.value, tit = 0.82 + 0.18 * sin(sn * 11) * sin(sn * 7.3 + 1);
    avluIsik.intensity = 34 * g; atesIsik.intensity = 26 * g * tit;
    const [az, el, d, txG, ty, tz] = kam(simP), tx = W / H > 1.15 ? txG : max(txG, 0), a = az + cevirS + sin(sn * 0.18) * 0.025, D = d * uzak;
    kamera.position.set(tx + D * sin(a) * cos(el), ty + D * sin(el), tz + D * cos(a) * cos(el));
    kamera.lookAt(tx, ty, tz);
    cizer.render(sahne, kamera);
  };
  boyut();
  return { ilerle: (p) => { hedefP = kis(p); }, aninda: (p) => { hedefP = simP = kis(p); tazele = true; }, ciz, boyut, cevir: (a) => { cevirH = a; }, bilgi: () => ({ ...cizer.info.render }), hazirla: () => cizer.compileAsync?.(sahne, kamera) };
}
