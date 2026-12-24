/* Girişteki canlı çim ve laleler: kitaplıksız WebGL2. Rüzgarda sallanır, imleç ya da parmak değince ayrılır, kaydırınca iki yana açılır.
   kur(tuval, {dar}) -> { ciz(sn, ms), boyut(), ac(0..1), buyut(0..1), dokun(x, y) } */
const V = `#version 300 es
precision highp float;
layout(location=0) in vec2 p;      // x: -1..1, y: 0..1
layout(location=1) in vec4 a;      // x, derinlik, rastgele, rastgele
uniform vec2 uB; uniform float uT, uH, uAc, uBuyu, uOlcek; uniform vec3 uEl; uniform float uTur;
out vec2 v; out float vD, vR, vY; flat out float vRenk;
void main(){
  float d=a.y, r=a.z, q=a.w, H=uH;
  float orta=abs(a.x-.5)*2.;
  float g=clamp(uBuyu*2.2-orta*.55-(1.-d)*.25-r*.4,0.,1.); g=1.-pow(1.-g,3.);
  float taban=mix(.30,-.16,pow(d,.8))*H;
  float boy=mix(.13,.56,d*d*.7+d*.3)*H*(.62+.5*q)*g*(uTur>.5?1.16:1.);
  float en=mix(1.2,8.2,d)*uOlcek*(uTur>.5?.3:1.);
  float x=(a.x*1.16-.08)*uB.x;
  float u=uTur>.5&&p.y>1.?1.:min(p.y,1.);
  float ruz=sin(uT*.9+a.x*7.+d*2.)*.5+sin(uT*1.9+a.x*17.+r*3.)*.22+sin(uT*3.7+r*40.)*.07;
  float egim=((r-.5)*.62+ruz*.2)*boy;
  // imleç: yakındaki yapraklar iki yana yatar
  vec2 tepe=vec2(x+egim*.5,taban+boy*.7); vec2 f=tepe-uEl.xy; float yk=exp(-(f.x*f.x+f.y*f.y*.45)/(H*H*.022))*uEl.z;
  egim+=(f.x>=0.?1.:-1.)*yk*boy*.62;
  vec2 c=vec2(x+egim*u*u, taban+boy*(u-.16*u*u*abs(egim)/max(boy,1.)));
  vec2 dc=normalize(vec2(2.*egim*u,boy)+1e-4); vec2 nn=vec2(dc.y,-dc.x);
  vec2 s;
  if(uTur>.5&&p.y>1.){ float R=mix(5.,25.,d)*uOlcek*(.8+.4*q)*smoothstep(.5,1.,g); s=c+(nn*p.x+dc*((p.y-2.)*2.4-.35))*R; v=vec2(p.x,p.y-2.); vD=2.; }
  else { s=c+nn*p.x*en*(1.-pow(u,2.2)*(uTur>.5?.2:1.)); v=vec2(p.x,u); vD=0.; }
  // kaydırınca: kamera çimin içinden geçer
  float k=uAc*uAc; float buy=1.+k*(1.+d*3.4); vec2 m=vec2(uB.x*.5,-H*.1);
  s=m+(s-m)*buy; float yn=(a.x-.5)/(abs(a.x-.5)+.13); s.x+=yn*k*uB.x*(.34+d*.8); s.y-=k*H*(.42+d*1.05)+smoothstep(.55,1.,uAc)*uB.y*(.5+d*1.5);
  vY=s.y/H; vR=r; vRenk=q; if(uTur<.5) vRenk=d; else vRenk=floor(fract(q*7.7)*5.)+10.;
  gl_Position=vec4(s/uB*2.-1.,0.,1.);
}`;
const F = `#version 300 es
precision highp float;
in vec2 v; in float vD, vR, vY; flat in float vRenk; uniform float uAc; out vec4 o;
void main(){
  float kok0=mix(1.,smoothstep(.0,.42,v.y),min(1.,uAc*5.)); // açılırken kökler yumuşakça kaybolur
  float isik=mix(.16,1.,smoothstep(.02,.33,vY));
  if(vD>1.){
    // lale: üç taç yaprağı
    float x=v.x*1.25, y=v.y; float w=.98*sqrt(max(0.,1.-pow(abs(y*1.75-.72),2.6)));
    float yan=abs(x)-w*.92; float ust=y-(.80+.17*cos(x*7.4)-abs(x)*.05);
    float m=max(yan,ust); float k=fwidth(m); float al=smoothstep(k,-k,m); if(al<.02) discard;
    float t=vRenk-10.; vec3 c=t<1.5?vec3(.84,.11,.16):t<2.5?vec3(.97,.72,.14):t<3.5?vec3(.96,.90,.78):vec3(.93,.38,.50);
    float ic=smoothstep(.34,.30,abs(x)-.1*sin(y*3.)); c*=mix(.70,1.,ic)*(.62+.55*y); c+=.10*smoothstep(.12,.0,abs(x+.12))*ic;
    o=vec4(c*isik,1.)*al; return;
  }
  vec3 kok=vec3(.020,.052,.026), uc=mix(vec3(.27,.46,.09),vec3(.74,.90,.32),fract(vR*5.3));
  float dd=vRenk>9.?.7:vRenk; uc=mix(vec3(.07,.18,.085),uc,.25+.75*dd);
  vec3 c=mix(kok,uc,pow(v.y,1.05)); c*=.84+.22*smoothstep(-1.,1.,v.x); 
  o=vec4(c*isik,1.)*kok0;
}`;
export function kur(tuval, { dar }) {
  const g = tuval.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!g) return null;
  const derle = (t, k) => { const s = g.createShader(t); g.shaderSource(s, k); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
  const P = g.createProgram();
  g.attachShader(P, derle(g.VERTEX_SHADER, V)); g.attachShader(P, derle(g.FRAGMENT_SHADER, F)); g.linkProgram(P);
  if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P));
  g.useProgram(P);
  const U = Object.fromEntries(["uB", "uH", "uT", "uAc", "uBuyu", "uOlcek", "uEl", "uTur"].map((a) => [a, g.getUniformLocation(P, a)]));
  const kurVao = (nokta, veri) => {
    const vao = g.createVertexArray(); g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(nokta), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const tampon = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, tampon); g.bufferData(g.ARRAY_BUFFER, new Float32Array(veri), g.STATIC_DRAW); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(1, 1);
    return { vao, tampon, n: nokta.length / 2, adet: veri.length / 4 };
  };
  // yaprak şeridi: iki üçgenli dilimler
  const serit = (n) => { const l = []; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; l.push(-1, a, 1, a, -1, b, -1, b, 1, a, 1, b); } return l; };
  const KAT = 12; // uzaktan yakına katman; laleler katmanların arasına girer
  const N = dar ? 2800 : 8200, L = dar ? 44 : 120;
  const tohum = (n, bas = 0) => Array.from({ length: n }, (_, i) => [Math.random(), bas + (1 - bas) * ((i + Math.random()) / n), Math.random(), Math.random()]).sort((x, y) => x[1] - y[1]).flat();
  const cim = kurVao(serit(6), tohum(N));
  const lale = kurVao([...serit(6), -1.1, 1.75, 1.1, 1.75, -1.1, 3.1, -1.1, 3.1, 1.1, 1.75, 1.1, 3.1], tohum(L, 0.12));
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  let W = 0, H = 0, boyH = 0, ac = 0, buyu = 0, el = [0, 0, 0], elH = [0, 0, 0];
  const boyut = () => {
    W = tuval.clientWidth; H = tuval.clientHeight; boyH = H * (parseFloat(getComputedStyle(tuval).getPropertyValue("--cim")) || 0.62); // çimin ekrandaki payı CSS'ten gelir
    const k = Math.min(devicePixelRatio || 1, dar ? 2 : 1.5);
    tuval.width = Math.round(W * k); tuval.height = Math.round(H * k); g.viewport(0, 0, tuval.width, tuval.height);
  };
  const kaydir = (v, bas) => { g.bindBuffer(g.ARRAY_BUFFER, v.tampon); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, bas * 16); };
  const ciz = (sn, ms) => {
    const y = 1 - Math.exp(-ms / 110);
    el[0] += (elH[0] - el[0]) * y; el[1] += (elH[1] - el[1]) * y; el[2] += (elH[2] - el[2]) * (1 - Math.exp(-ms / 260));
    elH[2] *= Math.exp(-ms / 1400); // el durunca çim yavaşça doğrulur
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.uniform2f(U.uB, W, H); g.uniform1f(U.uH, boyH); g.uniform1f(U.uT, sn); g.uniform1f(U.uAc, ac); g.uniform1f(U.uBuyu, buyu); g.uniform1f(U.uOlcek, Math.max(0.62, Math.min(1.25, W / 1440)) * (dar ? 1.15 : 1)); g.uniform3f(U.uEl, el[0], el[1], el[2]);
    for (let i = 0; i < KAT; i++) for (const [v, tur] of [[cim, 0], [lale, 1]]) {
      const b = Math.floor((v.adet * i) / KAT), s = Math.floor((v.adet * (i + 1)) / KAT); if (s <= b) continue;
      g.bindVertexArray(v.vao); kaydir(v, b); g.uniform1f(U.uTur, tur); g.drawArraysInstanced(g.TRIANGLES, 0, v.n, s - b);
    }
  };
  boyut();
  return { ciz, boyut, ac: (a) => { ac = a; }, buyut: (b) => { buyu = b; }, dokun: (x, y) => { if (elH[2] < 0.05 && el[2] < 0.05) { el[0] = x; el[1] = H - y; } elH = [x, H - y, 1]; } };
}
