// Turns a layout into something you can see: ground, grass, water, props, flags, gates, boards.
import { T, U, skin, instanced } from './gfx.js';
import { PROP_GEO, FLAG_GEO, PAGE_GEO } from './models.js';
import { X0, Z0, GS, GW, GH } from './layout.js';
import { SIGNS } from './story.js';
import { clamp, damp, rng } from './math.js';

// The light and colours of each place. fog: [far colour, colour toward the sun, thickness, how fast it thins with height, base height]
export const LOOKS = [
  { sun: [.55, .42, -.62], sunCol: '#ffd9a2', sunI: 3.5, hemi: ['#a8c8ff', '#7a6a3a', .55], fog: ['#a9c6d8', '#ffe0ae', .0058, .05, 0], rim: '#bcd8ff', sky: ['#2f6fc4', '#8fc0ea', '#f2dcc0'], cloud: ['#fff6ea', .56], stars: 0, bloom: .42, ground: ['#5f9238', '#88ab3e', '#b0885a', '#8d7f6e'], grass: ['#4d7d2c', '#a9cf54', 1], sat: 1.12 },
  { sun: [-.75, .26, -.55], sunCol: '#ffb26a', sunI: 3.7, hemi: ['#c8a890', '#7a4a2a', .6], fog: ['#cf9a72', '#ffc880', .0095, .05, 0], rim: '#ffc890', sky: ['#4a5f96', '#d99a78', '#ffcf90'], cloud: ['#ffd9b4', .44], stars: 0, bloom: .45, ground: ['#a8743f', '#bf8a4e', '#d0a066', '#8a5238'], grass: ['#8a6a32', '#d9b45e', .38], gain: '#fff6ea' },
  { sun: [-.4, .55, .5], sunCol: '#93b4ff', sunI: 1.55, hemi: ['#5a78c0', '#38405a', .62], fog: ['#26355c', '#5a78b8', .0105, .05, 0], rim: '#8ab0ff', sky: ['#070c24', '#16244e', '#33487c'], cloud: ['#44588c', .42], stars: 1, bloom: .62, exp: 1.3, ground: ['#c3cfe6', '#dbe5f6', '#8d94aa', '#5a6078'], grass: ['#6a7a90', '#c8d8f0', .22], gain: '#eaf0ff', sunK: .28 },
  { sun: [.7, .22, -.5], sunCol: '#ffc27a', sunI: 2.6, hemi: ['#86b8a8', '#4a5a34', .7], fog: ['#6f9a80', '#ffd08a', .013, .07, 0], rim: '#b8ffd8', sky: ['#2a5a6a', '#7aa888', '#ffd49a'], cloud: ['#e8c8a0', .6], stars: 0, bloom: .5, ground: ['#4d6e34', '#6b8438', '#7a6242', '#5f5a48'], grass: ['#3c5c28', '#9ab048', 1.1], water: .28, gain: '#f4fff4' },
  { sun: [-.3, .38, -.8], sunCol: '#ffa0b0', sunI: 2.5, hemi: ['#8a78c8', '#4a3040', .7], fog: ['#5c4a72', '#e08a90', .0095, .045, 0], rim: '#d8a0ff', sky: ['#1a1238', '#5a3a72', '#d8748a'], cloud: ['#9a6a98', .7], stars: .35, bloom: .6, exp: 1.1, ground: ['#5a5444', '#6e6450', '#7d6858', '#4d4454'], grass: ['#4a4a30', '#a0905a', .5], gain: '#fff2fa' },
  { sun: [.2, .62, .5], sunCol: '#b8a0ff', sunI: 1.9, hemi: ['#6a58c8', '#2a1a4a', .8], fog: ['#120a28', '#4a2a88', .0085, .02, 0], rim: '#b08aff', sky: ['#04020c', '#0e0724', '#1c0e40'], cloud: ['#3a2270', .4], stars: 1.6, bloom: .75, exp: 1.25, ground: ['#4a3f7a', '#5d50a0', '#8a7ab8', '#2c2450'], grass: ['#3a4ab0', '#7af0ff', .5], gain: '#f4f0ff', sunK: 0 },
];
const skinOf = {}; const mat = (k, o) => skinOf[k] || (skinOf[k] = skin(o));
const geos = {}; const propGeo = k => geos[k] || (geos[k] = PROP_GEO[k]());

export class World {
  constructor(gfx, L, look) {
    this.g = new T.Group(); this.gfx = gfx; this.L = L; this.look = look; this.own = []; gfx.scene.add(this.g); this.t = 0;
    this.ground(); this.grass(gfx.q); if (look.water !== undefined) this.water(look.water); this.props(); this.boards(); this.gates(); this.flags(); this.pages();
  }
  keep(...x) { this.own.push(...x); return x[0]; }
  ground() {
    const L = this.L, n = GW * GH, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3).fill(1), G = new Float32Array(n * 2), F = new Float32Array(n * 4), I = [];
    const seg = (x, z) => { let d = 9; for (let i = 0; i < 3; i++) { const a = L.path[i], b = L.path[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) / 5.5); } for (const p of L.points) d = Math.min(d, Math.hypot(x - p.x, z - p.z) / p.r * 1.15); return d; };
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const k = j * GW + i, x = X0 + i * GS, z = Z0 + j * GS, y = L.H[k]; P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
      const hx = L.H[k + (i < GW - 1 ? 1 : 0)] - L.H[k - (i ? 1 : 0)], hz = L.H[k + (j < GH - 1 ? GW : 0)] - L.H[k - (j ? GW : 0)], l = Math.hypot(hx, GS * 2, hz); N[k * 3] = -hx / l; N[k * 3 + 1] = GS * 2 / l; N[k * 3 + 2] = -hz / l;
      const d = L.outside(x, z), p = seg(x, z); G[k * 2] = d; G[k * 2 + 1] = p; F[k * 4] = y; F[k * 4 + 1] = d; F[k * 4 + 2] = p;
      if (i < GW - 1 && j < GH - 1) I.push(k, k + GW, k + 1, k + 1, k + GW, k + GW + 1);
    }
    const g = this.keep(new T.BufferGeometry()); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aGr', G, 2], ['aEm', new Float32Array(n), 1]]) g.setAttribute(k, new T.BufferAttribute(a, s)); g.setIndex(I);
    this.cap = { uCap: { value: L.points.map(p => new T.Vector4(p.x, p.z, p.zone, 0)) }, uCapC: { value: L.points.map(() => new T.Color('#b03cff')) } };
    const c = this.look.ground, m = this.keep(skin({ ground: 1, rough: .92, env: .5, uniforms: { ...this.cap, gA: { value: new T.Color(c[0]) }, gB: { value: new T.Color(c[1]) }, gC: { value: new T.Color(c[2]) }, gD: { value: new T.Color(c[3]) }, gLay: { value: new T.Vector3(...(this.look.lay || [9, 7, 10])) }, gWet: { value: this.look.wet || 0 } } }));
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; this.g.add(mesh);
    this.hTex = this.keep(new T.DataTexture(F, GW, GH, T.RGBAFormat, T.FloatType)); this.hTex.minFilter = this.hTex.magFilter = T.NearestFilter; this.hTex.needsUpdate = true;
  }
  // grass lives in a square that follows you, so it costs the same everywhere
  grass(q) {
    const [lo, hi, dens] = this.look.grass, n = [56, 92, 136][q], span = [26, 34, 44][q], g = this.keep(new T.InstancedBufferGeometry()), P = [], K = [], R = rng(5);
    for (let b = 0; b < 4; b++) { const a = R() * 7, w = .028 + R() * .018, h = .42 + R() * .42, ox = (R() - .5) * .4, oz = (R() - .5) * .4, c = Math.cos(a), s = Math.sin(a), ln = .12 + R() * .25; const v = (t, side) => { P.push(ox + c * w * side * (1 - t) - s * ln * t * t, h * t, oz + s * w * side * (1 - t) + c * ln * t * t); K.push(t); }; v(0, -1); v(0, 1); v(.5, -1); v(.5, -1); v(0, 1); v(.5, 1); v(.5, -1); v(.5, 1); v(1, 0); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(K), 1));
    const O = new Float32Array(n * n * 4); for (let i = 0; i < n * n; i++) { O[i * 4] = ((i % n) + R()) / n * span; O[i * 4 + 1] = ((i / n | 0) + R()) / n * span; O[i * 4 + 2] = R(); O[i * 4 + 3] = R(); } g.setAttribute('iO', new T.InstancedBufferAttribute(O, 4)); g.instanceCount = n * n;
    const c = this.look.ground, m = this.keep(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uH: { value: this.hTex }, uC: this.gfx.camPos || (this.gfx.camPos = { value: new T.Vector3() }), uLo: { value: new T.Color(lo) }, uHi: { value: new T.Color(hi) }, gA: { value: new T.Color(c[0]) }, uD: { value: dens }, uSp: { value: span }, uLit: { value: new T.Color(this.look.sunCol).multiplyScalar(this.look.sunI * .22).add(new T.Color(this.look.hemi[0]).multiplyScalar(this.look.hemi[2] * .55)) } },
      vertexShader: `attribute vec4 iO; attribute float aT; uniform sampler2D uH,uNoise; uniform vec3 uC; uniform float uD,uSp,uTime; uniform vec4 uHole; varying float vT; varying vec3 vW; varying float vV; varying float vN;
        vec3 warp(vec3 p){ if(uHole.w<=0.) return p; vec3 d=uHole.xyz-p; float l=length(d.xz); float k=uHole.w*exp(-l*.028); float s=sin(p.x*.35+uTime*1.3)*cos(p.z*.31-uTime); p.y+=k*(9.*k+s*1.1); float a=k*.22; vec2 q=p.xz-uHole.xz; p.xz=uHole.xz+mat2(cos(a),-sin(a),sin(a),cos(a))*q*(1.-k*.12); return p; }
        vec4 hz(vec2 w){ vec2 f=(w-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${GS.toFixed(1)}; ivec2 i=ivec2(floor(f)); f=fract(f); vec4 a=texelFetch(uH,i,0),b=texelFetch(uH,i+ivec2(1,0),0),c=texelFetch(uH,i+ivec2(0,1),0),d=texelFetch(uH,i+ivec2(1,1),0); return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
        void main(){ vec2 w=uC.xz+mod(iO.xy-uC.xz,uSp)-uSp*.5; vec4 h=hz(w); float n=texture2D(uNoise,w*.05).r, n2=texture2D(uNoise,w*.14).g; float dist=length(w-uC.xz);
          float k=smoothstep(.55,1.05,h.z+(n2-.5)*.9)*smoothstep(${this.L.isVoid ? '.2,-.8' : '12.,6.'},h.y)*step(iO.z,uD*(.35+n)); float s=k*smoothstep(uSp*.5,uSp*.36,dist)*(.45+iO.w*.55); vV=s;
          float a=iO.w*6.28; vec3 p=position; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; p*=s*1.0; float wd=sin(uTime*1.7+w.x*.4+w.y*.3)*.5+sin(uTime*3.7+w.x*1.3)*.2; p.xz+=wd*aT*aT*.16*s; vec2 pu=w-uC.xz; p.xz+=normalize(pu+.001)*smoothstep(1.3,.2,dist)*aT*.35;
          vT=aT; vN=n; vec3 q=vec3(w.x,h.x-.03,w.y)+p; q=warp(q); vW=q; gl_Position=s<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: `varying float vT,vN; varying vec3 vW; uniform vec3 uLo,uHi,gA,uLit,uSun,uFog,uFogSun,uFogK,uSunCol; void main(){ vec3 c=mix(mix(gA,uLo,.6)*.62,uHi,vT*(.55+.6*vN)); vec3 v=normalize(vW-cameraPosition); float s=max(0.,dot(v,uSun)); c*=uLit; c+=uHi*uSunCol*pow(s,4.)*vT*.5; float l=length(vW-cameraPosition); float h=exp(-max(0.,(vW.y+cameraPosition.y)*.5-uFogK.z)*uFogK.y); c=mix(c,mix(uFog,uFogSun,pow(s,6.)),clamp(1.-exp(-max(0.,l-9.)*uFogK.x*(.3+h)),0.,1.)); gl_FragColor=vec4(c,1.); }` }));
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; this.g.add(mesh); this.grassMesh = mesh;
  }
  water(y) {
    const g = this.keep(new T.PlaneGeometry(220, 250)); g.rotateX(-Math.PI / 2); const s = this.look;
    const m = this.keep(new T.ShaderMaterial({ transparent: true, uniforms: { ...U, a: { value: new T.Color('#1c3a34') }, b: { value: new T.Color(s.sky[1]) }, c: { value: new T.Color(s.sky[2]) } }, vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `varying vec3 vW; uniform sampler2D uNoise; uniform float uTime; uniform vec3 a,b,c,uSun,uSunCol,uFog,uFogSun,uFogK; void main(){ vec2 u=vW.xz*.11; vec2 n=vec2(texture2D(uNoise,u+uTime*.013).r-texture2D(uNoise,u+.03-uTime*.011).r,texture2D(uNoise,u.yx-uTime*.012).g-.5)*.5; vec3 N=normalize(vec3(n.x,1.,n.y)); vec3 V=normalize(cameraPosition-vW); float f=.05+.95*pow(1.-max(0.,dot(N,V)),4.); vec3 R=reflect(-V,N); vec3 s=mix(c,b,smoothstep(0.,.45,R.y)); vec3 k=mix(a,s,f)+uSunCol*pow(max(0.,dot(R,uSun)),180.)*5.; float l=length(vW-cameraPosition); k=mix(k,mix(uFog,uFogSun,pow(max(0.,dot(-V,uSun)),6.)),clamp(1.-exp(-l*uFogK.x*1.3),0.,1.)); gl_FragColor=vec4(k,.72+f*.28); }` }));
    const w = new T.Mesh(g, m); w.position.y = y; this.g.add(w); this.waterY = y;
  }
  props() {
    const by = {}; for (const p of this.L.props) (by[p.k] = by[p.k] || []).push(p); const o = new T.Object3D();
    for (const k in by) { const l = by[k], metal = /car|sedan|container|pipe|drum|smoker|gear/.test(k), m = instanced(propGeo(k), k === 'tree' || k === 'pine' ? mat('wind', { wind: 1, leaf: 1 }) : k === 'sedan' ? mat('sedan', { rough: .25, metal: .6, env: 1.3 }) : metal ? mat('metal', { rough: .5, metal: .35, env: 1 }) : mat('prop', { rough: .78 }), l.length); l.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.r, 0); o.scale.setScalar(p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = l.length; m.instanceMatrix.needsUpdate = true; this.pm = this.pm || {}; this.pm[k] = { m, l }; this.g.add(m); this.own.push({ dispose: () => m.dispose() }); }
    // real light from a few lamps, the nearest ones only
    this.lamps = this.L.props.filter(p => p.k === 'lamp' || p.k === 'window').map(p => new T.Vector3(p.x, p.y + 3, p.z)); this.lampL = [0, 1].map(() => { const l = new T.PointLight('#ffb45a', 0, 17, 1.6); this.g.add(l); return l; });
  }
  // a barrel that went off is not there any more
  hide(b) { const q = this.pm[b.k]; if (!q) return; const i = q.l.findIndex(p => Math.hypot(p.x - b.x, p.z - b.z) < .05); if (i < 0) return; q.m.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); q.m.instanceMatrix.needsUpdate = true; }
  boards() {
    const list = this.L.props.filter(p => p.k === 'sign'); if (!list.length) return; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
    SIGNS.forEach((s, i) => { const X = i % 4 * 256, Y = (i >> 2) * 256; x.fillStyle = i % 2 ? '#e8dcc0' : '#e0cfa8'; x.fillRect(X, Y, 256, 256); x.strokeStyle = '#5a2a7a'; x.lineWidth = 12; x.strokeRect(X + 14, Y + 14, 228, 228); x.fillStyle = '#4a1f6a'; x.textAlign = 'center'; x.textBaseline = 'middle'; const l = s.split('\n'), z = Math.min(66, 330 / Math.max(...l.map(t => t.length))); x.font = `900 ${z}px Bungee, Impact, sans-serif`; l.forEach((t, j) => x.fillText(t, X + 128, Y + 128 + (j - (l.length - 1) / 2) * z * 1.05)); });
    const t = this.keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const P = [], V = [], N = [], I = [];
    list.forEach((p, n) => { for (const s of [1, -1]) { const i = (n * 3 + (s < 0 ? 1 : 0) + this.L.n) % SIGNS.length, u = i % 4 / 4, v = 1 - (i >> 2) / 2, b = P.length / 3, cs = Math.cos(p.r), sn = Math.sin(p.r); for (const [a, h] of [[-.74, 1.08], [.74, 1.08], [.74, 2.02], [-.74, 2.02]]) { const lx = a * s, lz = .062 * s; P.push(p.x + lx * cs + lz * sn, p.y + h, p.z - lx * sn + lz * cs); N.push(sn * s, 0, cs * s); V.push(u + (a > 0 ? .248 : .002), v - (h > 1.5 ? .004 : .496)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
    const g = this.keep(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); const m = new T.Mesh(g, this.keep(new T.MeshStandardMaterial({ map: t, roughness: .8 }))); m.receiveShadow = true; this.g.add(m);
  }
  gates() {
    this.gm = this.L.gates.map(q => { const g = this.keep(new T.PlaneGeometry(q.hx * 2, 13)), m = this.keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { ...U, k: { value: 1 } }, vertexShader: `varying vec2 v; varying vec3 vW; void main(){ v=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, fragmentShader: `varying vec2 v; varying vec3 vW; uniform float uTime,k; uniform sampler2D uNoise; float hx(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.866)),p.x);} void main(){ vec2 u=vW.xy*.75; vec2 r=vec2(1.,1.732),h=r*.5,a=mod(u,r)-h,b=mod(u-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; float e=smoothstep(.4,.5,hx(g)); float n=texture2D(uNoise,v*vec2(1.,.4)+vec2(0.,-uTime*.05)).r; float fade=pow(clamp(1.-v.y,0.,1.),1.4); float d=length(vW-cameraPosition); float near=smoothstep(14.,2.,d); vec3 c=vec3(.55,.16,1.)*(e*(.35+near)+n*n*.5+smoothstep(.06,.0,v.y)*1.5)*fade; gl_FragColor=vec4(c*k*k*1.3,1.); }` })); const w = new T.Mesh(g, m); w.position.set(q.x, q.y + 5.6, q.z); this.g.add(w); return w; });
  }
  openGate(i) { const q = this.L.gates[i]; if (!q || !q.shut) return; q.shut = 0; this.L.remove(q.box); }
  flags() {
    const pole = this.keep(FLAG_GEO()), pic = (bg, f) => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 256, 160); f(x); const t = this.keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; };
    const bad = pic('#4a1a78', x => { x.strokeStyle = '#c88aff'; x.lineWidth = 10; x.strokeRect(10, 10, 236, 140); x.fillStyle = '#f4d35e'; x.beginPath(); x.ellipse(124, 98, 44, 32, 0, 0, 7); x.fill(); x.beginPath(); x.arc(154, 58, 25, 0, 7); x.fill(); x.fillStyle = '#ff8a24'; x.fillRect(172, 54, 32, 12); x.fillStyle = '#4a1a78'; x.fillRect(156, 48, 8, 10); }), good = pic('#b8241a', x => { x.strokeStyle = '#ffd04a'; x.lineWidth = 10; x.strokeRect(10, 10, 236, 140); x.fillStyle = '#ffd04a'; x.beginPath(); x.moveTo(128, 22); x.bezierCurveTo(186, 72, 176, 140, 128, 140); x.bezierCurveTo(80, 140, 74, 88, 108, 62); x.bezierCurveTo(106, 84, 124, 86, 128, 22); x.fill(); x.fillStyle = '#ff6a2a'; x.beginPath(); x.ellipse(130, 118, 18, 20, 0, 0, 7); x.fill(); });
    this.fl = this.L.points.map(p => { const g = new T.Group(); g.position.set(p.x, p.y, p.z); const m = new T.Mesh(pole, mat('prop')); m.castShadow = true; g.add(m); const cg = this.keep(new T.PlaneGeometry(2.9, 1.8, 14, 5)); cg.translate(1.5, 0, 0);
      const cm = this.keep(new T.MeshStandardMaterial({ map: bad, side: T.DoubleSide, roughness: .8, emissive: '#ffffff', emissiveMap: bad, emissiveIntensity: .25 })); cm.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed=position; float w=position.x*.34; transformed.z+=sin(position.x*2.3-uTime*5.)*.26*w; transformed.y+=sin(position.x*1.7-uTime*4.)*.1*w-w*w*.08;'); }; const c = new T.Mesh(cg, cm); c.castShadow = true; c.position.y = 6.4; g.add(c); this.g.add(g); return { c, cm, bad, good, y: 6.4, to: 6.4 }; });
    this.setCap = (i, k, mine) => { this.cap.uCap.value[i].w = k; this.cap.uCapC.value[i].set(mine ? '#2aff7a' : k > 0 ? '#ffb02a' : '#b03cff'); const f = this.fl[i]; if (mine) { if (f.cm.map !== f.good) { f.cm.map = f.cm.emissiveMap = f.good; } f.to = 6.4; } else f.to = 6.4 - k * 4.6; };
  }
  pages() { const g = this.keep(PAGE_GEO()); this.pg = this.L.pages.map(p => { const m = new T.Mesh(g, mat('page', { rough: .6 })); m.position.set(p.x, p.y, p.z); this.g.add(m); return m; }); }
  update(dt, cam) {
    this.t += dt; if (this.gfx.camPos) this.gfx.camPos.value.copy(cam);
    this.gm.forEach((m, i) => { const k = m.material.uniforms.k; if (!this.L.gates[i].shut) k.value = Math.max(0, k.value - dt * 1.2); m.visible = k.value > 0; });
    for (const f of this.fl) { f.y = damp(f.y, f.to, 4, dt); f.c.position.y = f.y; }
    this.pg.forEach((m, i) => { m.rotation.y += dt * 1.6; m.position.y = this.L.pages[i].y + Math.sin(this.t * 2 + i) * .12; });
    if (this.lamps.length) { this.lamps.sort((a, b) => a.distanceToSquared(cam) - b.distanceToSquared(cam)); this.lampL.forEach((l, i) => { const p = this.lamps[i]; if (!p) return; const d = p.distanceTo(cam); l.position.copy(p); l.intensity = clamp(1.4 - d / 26) * 26 * (this.L.n === 2 || this.L.n === 5 ? 1 : .35); }); }
  }
  dispose() { this.gfx.scene.remove(this.g); this.own.forEach(x => x.dispose()); }
}
