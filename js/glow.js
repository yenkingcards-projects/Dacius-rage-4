// Light that things give off: lamps, windows, crystals, fires, shots, gems, blasts. Everything near one takes its colour.
// What never moves is worked out once into the ground's shade map, shadows and all; the strongest few go to every other surface as uniforms.
import { T, U } from './gfx.js';
import { X0, Z0 } from './layout.js';
import { clamp } from './math.js';
export const NG = 6, BAKE = 4;
// what a prop gives off: colour, strength, reach, where it sits on the prop (up, forward), size of the haze round it
const LIT = { lamp: ['#ffa648', 3.4, 12, 3.1, 0, 1.5], window: ['#ffc070', 2.6, 13, 2.5, 0, 0], crystal: ['#8a5cff', 2.6, 9, 2.7, 0, 1.5], smoker: ['#ff6a22', 2.6, 6.5, .9, 1.2, .8], tent: ['#b45aff', 1.8, 5.5, .8, 2.1, .7], amp: ['#c04aff', 1.8, 6, 1.4, 1.6, 0], gear: ['#ffc860', 1.2, 5, 1.6, 0, 0], drum: ['#ff7a2a', 3.2, 10, 2.5, 0, 1.3] };
const cache = {}, C = c => cache[c] || (cache[c] = new T.Color(c));
const HAZE = `attribute vec4 iP; attribute vec4 iC; varying vec2 v; varying vec3 k; uniform vec3 uFogK; void main(){ v=position.xy; vec4 q=viewMatrix*vec4(iP.xyz,1.); float l=length(q.xyz); q.xy+=v*iP.w; q.z+=min(.6,l*.2); gl_Position=projectionMatrix*q; k=iC.rgb*iC.a*smoothstep(.8,3.,l)*exp(-l*uFogK.x*1.5); }`;
export class Glow {
  constructor(gfx, L, look) {
    this.gfx = gfx; this.L = L; this.k = look.lit === undefined ? 1 : look.lit; this.t = 0; this.st = []; this.boom = []; this.own = []; let q = 0, dr = 0;
    for (const p of L.props) { let o = LIT[p.k]; if (!o) continue; if (p.k === 'drum' && !(p.fire = dr++ % 2 === 0)) continue; let c = o[0]; if (p.k === 'crystal') c = q++ % 3 === 1 ? '#3ac8ff' : c; const s = p.s || 1, f = o[4] * s; this.st.push({ x: p.x + Math.sin(p.r) * f, y: p.y + o[3] * s, z: p.z + Math.cos(p.r) * f, c: C(c), k: o[1] * this.k, r: o[2] * (.6 + .4 * s), h: o[5] * s, fl: p.k === 'drum' || p.k === 'smoker' ? 1 : 0, p }); }
    U.uGP.value.forEach(v => v.set(0, -999, 0, 1)); U.uGN.value = 0; this.haze();
  }
  // the colour that reaches the ground, kept as square roots in the last three channels of the shade map d (w by h, two to a metre)
  bake(d, w, h) {
    const F = new Float32Array(w * h * 3), L = this.L;
    for (const s of this.st) {
      const r = s.r * 1.25, a = Math.max(0, Math.floor((s.x - r - X0) * 2)), b = Math.min(w - 1, Math.ceil((s.x + r - X0) * 2)), e = Math.max(0, Math.floor((s.z - r - Z0) * 2)), f = Math.min(h - 1, Math.ceil((s.z + r - Z0) * 2)), own = L.boxes.find(q => Math.abs(q.x - s.p.x) < .3 && Math.abs(q.z - s.p.z) < .3);
      const near = L.boxes.filter(q => q !== own && q.k !== 'lamp' && Math.abs(q.x - s.x) < r + 3 && Math.abs(q.z - s.z) < r + 3);
      for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) {
        const x = X0 + (i + .5) / 2, z = Z0 + (j + .5) / 2, y = L.height(x, z), dx = x - s.x, dy = y - s.y, dz = z - s.z, D = dx * dx + dy * dy + dz * dz, q = D / (r * r); if (q >= 1) continue;
        let hit = 1; for (const o of near) if (cut(s.x, s.y, s.z, dx, dy + .15, dz, o)) { hit = .12; break; }
        const n = clamp(-dy / Math.sqrt(D)) * .85 + .15, A = (1 - q) * (1 - q) / (1 + q * 12) * n * s.k * hit, k = (j * w + i) * 3; F[k] += s.c.r * A; F[k + 1] += s.c.g * A; F[k + 2] += s.c.b * A;
      }
    }
    for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) d[i * 4 + 1 + c] = Math.min(255, Math.sqrt(F[i * 3 + c] / BAKE) * 255);
  }
  // the soft haze in the air round each lamp, crystal and fire. One draw
  haze() {
    const l = this.hz = this.st.filter(s => s.h); if (!l.length) return; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); const P = new Float32Array(l.length * 4), K = this.hk = new Float32Array(l.length * 4);
    l.forEach((s, i) => { P.set([s.x, s.y, s.z, s.h * 1.5], i * 4); K.set([s.c.r, s.c.g, s.c.b, .34 * Math.min(1.2, this.k)], i * 4); }); g.setAttribute('iP', new T.InstancedBufferAttribute(P, 4)); this.hA = new T.InstancedBufferAttribute(K, 4); g.setAttribute('iC', this.hA); g.instanceCount = l.length;
    const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: 201, blendDst: 201, blendSrcAlpha: 200, blendDstAlpha: 201, vertexShader: HAZE, fragmentShader: `varying vec2 v; varying vec3 k; void main(){ float l=length(v); if(l>1.) discard; float a=(1.-l)*(1.-l); gl_FragColor=vec4(k*(a*.7+a*a*a*1.6),0.); }` });
    this.hm = new T.Mesh(g, m); this.hm.frustumCulled = false; this.hm.renderOrder = 4; this.gfx.scene.add(this.hm); this.own.push(g, m);
  }
  // a flash that lights the place up for a moment
  flash(x, y, z, r, c, k = 5, life = .5) { if (this.boom.length > 5) this.boom.shift(); this.boom.push({ x, y, z, r, c: C(c), k, t: life, life }); }
  update(dt, cam, G) {
    this.t += dt; const l = [], X = cam.x, Z = cam.z, t = this.t;
    const add = (x, y, z, r, c, k, w = 1, fix = 0) => { const d = Math.hypot(x - X, z - Z); if (d > 46 || k <= .01) return; l.push({ x, y, z, r, c, k: k * clamp((46 - d) / 10), s: k * w * r / (4 + d + (d > r ? (d - r) * .6 : 0)), fix }); };
    for (const s of this.st) add(s.x, s.y, s.z, s.r, s.c, s.k * (s.fl ? .82 + .18 * Math.sin(t * 11 + s.x) * Math.sin(t * 7.3 + s.z) : 1), 1, 1);
    for (let i = this.boom.length; i--;) { const b = this.boom[i]; b.t -= dt; if (b.t <= 0) { this.boom.splice(i, 1); continue; } const f = b.t / b.life; add(b.x, b.y, b.z, b.r, b.c, b.k * f * f, 3); }
    if (G) {
      for (const e of G.fx.e) if (e.hot && e.t < 1e6) add(e.x, e.y + e.r * .6, e.z, 5 + e.r * 3.4, C('#ff7a2a'), 3 * Math.min(1, e.t * .3) * (.8 + .2 * Math.sin(t * 12 + e.x) * Math.sin(t * 7.7)), 1.2);
      for (const s of G.shots.l) { const big = s.k === 'rocket' || s.k === 'balloon' || s.k === 'loaf'; add(s.x, s.y, s.z, big ? 7 : 3.6, C(s.k === 'rocket' ? '#ff9a3a' : s.k === 'balloon' ? '#4ad0ff' : s.c || '#ffd9a0'), big ? 2.6 : 1.1, big ? 1.4 : .8); }
      for (const r of G.turrets.l) if (r.hp > 0 && r.glow > .05) add(r.x, r.y + r.d.h + .2, r.z, 6.5, C(r.side ? '#3aff8a' : '#ff2a5a'), r.glow * 2.4, 1.1);
      for (const g of G.loot.l) add(g.x, g.y + .2, g.z, 2.2, C(g.v > 6 ? '#ff5ad0' : g.v > 3.5 ? '#7dff6a' : '#5ad8ff'), 1.3, .5);
    }
    l.sort((a, b) => b.s - a.s); const n = Math.min(l.length, this.gfx.ease > 1 || !this.gfx.q ? 3 : NG), cut = l.length > n ? l[n].s : 0, P = U.uGP.value, K = U.uGC.value;
    for (let i = 0; i < NG; i++) { const s = l[i]; if (i >= n) { P[i].set(0, -999, 0, 1); K[i].setRGB(0, 0, 0); continue; } const f = s.k * clamp((s.s - cut) / (s.s * .35)); P[i].set(s.x, s.y, s.z, (s.fix ? -1 : 1) / (s.r * s.r)); K[i].copy(s.c).multiplyScalar(f); } // the last one in fades up from nothing, so lights never pop
    U.uGN.value = n;
    if (this.hm) { let any = 0; this.hz.forEach((s, i) => { if (s.fl) { any = 1; this.hk[i * 4 + 3] = .34 * this.k * (.8 + .2 * Math.sin(t * 11 + s.x) * Math.sin(t * 7.3 + s.z)); } }); if (any) this.hA.needsUpdate = true; }
  }
  dispose() { if (this.hm) this.gfx.scene.remove(this.hm); this.own.forEach(x => x.dispose()); U.uGN.value = 0; }
}
// does the line from p along d (whole length) pass through box o
function cut(px, py, pz, dx, dy, dz, o) {
  let a = 0, b = 1; const f = (p, d, lo, hi) => { if (Math.abs(d) < 1e-6) return p > lo && p < hi; let s = (lo - p) / d, e = (hi - p) / d; if (s > e) [s, e] = [e, s]; if (s > a) a = s; if (e < b) b = e; return a < b; };
  return f(px, dx, o.x - o.hx, o.x + o.hx) && f(pz, dz, o.z - o.hz, o.z + o.hz) && f(py, dy, o.y0, o.y1);
}
