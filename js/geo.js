// A little model kit: stick coloured shapes together into one geometry. Everything you see is built with this.
// Attributes: position, normal, color, aEm (glow 0 to 1), aPart (which moving part), aPiv (what that part turns around)
// and aTx (where on its texture, which texture, how close to a worn edge). What a shape is made of comes from its colour (MADE),
// or from the kit's own default, or from o.m on one shape.
import { BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry, TorusGeometry, PlaneGeometry, Color, Matrix4, Euler, Quaternion, Vector3 } from '../lib/three.min.js';
import { clamp, rng } from './math.js';
import { TEX, TILE } from './tex.js';

const m4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), v3 = new Vector3(), s3 = new Vector3(), n3 = new Vector3(), c3 = new Color(), lum = new Color();
function rounded(w, h, d, b) {
  b = Math.min(b, w / 2, h / 2, d / 2);
  const g = new BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], q = a.map((v, k) => { const f = v / H[k]; return Math.abs(f) > .9 ? Math.sign(f) * H[k] : Math.sign(f) * (H[k] - b); }), r = q.map((v, k) => clamp(v, b - H[k], H[k] - b)), u = q.map((v, k) => v - r[k]), l = Math.hypot(...u) || 1;
    p.setXYZ(i, r[0] + u[0] / l * b, r[1] + u[1] / l * b, r[2] + u[2] / l * b); n.setXYZ(i, u[0] / l, u[1] / l, u[2] / l);
  }
  return g;
}
// a ball made from a cube: even triangles, and no pinch at the poles for a texture to swirl round
function ball(r, n) {
  const g = new BoxGeometry(2, 2, 2, n, n, n), p = g.attributes.position, q = g.attributes.normal, t = v => Math.tan(v * Math.PI / 4);
  for (let i = 0; i < p.count; i++) { v3.set(t(p.getX(i)), t(p.getY(i)), t(p.getZ(i))).normalize(); q.setXYZ(i, v3.x, v3.y, v3.z); p.setXYZ(i, v3.x * r, v3.y * r, v3.z * r); }
  g.sized = r * 1.57; return g;
}
// a real rock: a ball cut by random flat faces, then roughed up
function boulder(r, n, seed) {
  const g = ball(1, n), p = g.attributes.position, q = g.attributes.normal, R = rng(seed), cut = []; for (let i = 0; i < 15; i++) { const a = R.r(0, 7), y = R.r(-.75, 1), c = Math.sqrt(1 - y * y); cut.push([Math.cos(a) * c, y, Math.sin(a) * c, R.r(.62, .95)]); }
  const f = [0, 1, 2, 3].map(i => [R.r(2, 5), R.r(2, 5), R.r(2, 5), R.r(0, 7), .035 / (1 + i * .3)]), at = (x, y, z) => { let d = 1.08; for (const c of cut) { const k = x * c[0] + y * c[1] + z * c[2]; if (k > .1) { const e = c[3] / k, h = clamp(.5 + (d - e) * 6); d = d + (e - d) * h - .04 * h * (1 - h); } } for (const w of f) d += w[4] * Math.sin(x * w[0] * 2 + w[3]) * Math.sin(y * w[1] * 2 + w[3] * 2) * Math.cos(z * w[2] * 2); return d; };
  const u = new Vector3(), w = new Vector3(), A = new Vector3(), B = new Vector3(), O = new Vector3();
  for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); u.set(-v3.z, 0, v3.x); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); w.crossVectors(v3, u); const e = .05, P = (o, k, l) => { o.copy(v3).addScaledVector(u, k).addScaledVector(w, l).normalize(); return o.multiplyScalar(at(o.x, o.y, o.z)); }; P(O, 0, 0); P(A, e, 0).sub(O); P(B, 0, e).sub(O); A.cross(B).normalize(); q.setXYZ(i, A.x, A.y, A.z); p.setXYZ(i, O.x * r, O.y * r, O.z * r); }
  g.sized = r * 1.57; return g;
}
export const MADE = {}; // colour -> what it is made of; models.js fills it
export const KIT = { def: 'paint', tex: 1 };
const LONG = { wood: 1, bark: 1, straw: 1 }, GRAIN = { metal: 1, steel: 1, brass: 1 };
// turn a gun into gold, but not the hands that hold it (part 9)
export function gild(q) {
  const hi = new Color('#fff0a8'), mid = new Color('#ffb81e'), lo = new Color('#8a4a08');
  for (const g of [q.body, q.move]) { const c = g.attributes.color, p = g.attributes.aPart; for (let i = 0; i < c.count; i++) { if (p.getX(i) === 9) continue; lum.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const v = clamp(Math.sqrt(lum.r * .3 + lum.g * .55 + lum.b * .15) * 1.15); lum.copy(lo).lerp(mid, Math.min(1, v * 1.9 + .12)); if (v > .55) lum.lerp(hi, (v - .55) * 1.5); c.setXYZ(i, lum.r, lum.g, lum.b); } }
  return q;
}
export function kit() {
  const P = [], N = [], C = [], E = [], T = [], V = [], X = [], I = [], def = KIT.def, tx = KIT.tex; let made = 0, part = 0, piv = [0, 0, 0], em = 0;
  const put = (g, col, x, y, z, o = {}) => {
    q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order ? 'YXZ' : 'XYZ')); m4.compose(v3.set(x, y, z), q4, s3.set(o.sx || 1, o.sy || 1, o.sz || 1));
    const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3; c3.set(col); const e = o.em === undefined ? em : o.em; const mk = o.m || MADE[col] || (e > .3 ? 'gloss' : def), ml = TEX[mk], uv = g.attributes.uv, D = g.dims, sd = (Math.sin(++made * 12.9898 + (def.charCodeAt(0) || 0)) * 43758.5453 % 1 + 1) % 1, off = sd * 7.31, ts = tx / TILE[ml] * (o.tex || 1); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i); const f = (v3.y - y0) / (y1 - y0 || 1), tp = o.taper ? 1 + (o.taper - 1) * f : 1; v3.x *= tp; v3.z *= tp;
      const shade = e > 0 ? 1 : .8 + .2 * f; // a hint of light from above in every shape
      n3.fromBufferAttribute(n, i); n3.x /= o.sx || 1; n3.y /= o.sy || 1; n3.z /= o.sz || 1; n3.normalize().applyQuaternion(q4); v3.applyMatrix4(m4);
      P.push(v3.x, v3.y, v3.z); N.push(n3.x, n3.y, n3.z); C.push(c3.r * shade, c3.g * shade, c3.b * shade); E.push(e); T.push(part); V.push(...piv);
      // texture place in metres, grain along the longest side
      let a = uv.getX(i), b = uv.getY(i), w = 0; if (D) { const F = i / (p.count / 6) | 0, H = F < 2 ? D[2] : D[0], K = F < 2 || F > 3 ? D[1] : D[2]; w = o.b === 0 ? 0 : Math.max(Math.abs(a - .5), Math.abs(b - .5)) > .49 ? 1 : 0; a *= H; b *= K; if (H > K ? LONG[mk] : H < K && GRAIN[mk]) { const t = a; a = b; b = t; } } else if (g.sized) { a *= g.sized * (o.sz || 1); b *= g.sized * (o.sy || 1); } else if (g.round) { a *= g.round[0]; b *= g.round[1]; } if (mk === 'leaf' || mk === 'needle') X.push(a, b, ml + .1 + sd * .8, 0); else X.push(a * ts + off, b * ts + off * 1.7, ml + .1 + sd * .8, w);
      if (o.mix) { const f = clamp((n3.x * o.mix[1] + n3.y * o.mix[2] + n3.z * o.mix[3] - o.mix[4]) / o.mix[5]), l = C.length; lum.set(o.mix[0]); C[l - 3] += (lum.r * shade - C[l - 3]) * f; C[l - 2] += (lum.g * shade - C[l - 2]) * f; C[l - 1] += (lum.b * shade - C[l - 1]) * f; }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    g.dispose(); return k;
  };
  const k = {
    part(i, x = 0, y = 0, z = 0) { part = i; piv = [x, y, z]; return k; },
    glow(v) { em = v; return k; },
    box: (w, h, d, c, x = 0, y = 0, z = 0, o = {}) => { const g = o.b === 0 ? new BoxGeometry(w, h, d) : rounded(w, h, d, o.b || Math.min(w, h, d) * .16); g.dims = [w, h, d]; return put(g, c, x, y, z, o); },
    cyl: (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => { const g = new CylinderGeometry(a, b, h, o.seg || 12, 1, !!o.open); g.round = [Math.max(a, b) * 6.2832, h]; return put(g, c, x, y, z, o); },
    sph: (r, c, x = 0, y = 0, z = 0, o = {}) => put(ball(r, Math.max(2, Math.round(Math.sqrt((o.seg || 11) * (o.rows || 8) / 6)))), c, x, y, z, o),
    tor: (R, r, c, x = 0, y = 0, z = 0, o = {}) => { const g = new TorusGeometry(R, r, o.rows || 6, o.seg || 14, o.arc || Math.PI * 2); g.round = [R * 6.2832, r * 6.2832]; return put(g, c, x, y, z, o); },
    rock: (r, c, x = 0, y = 0, z = 0, o = {}) => put(boulder(r, o.n || 9, o.seed || 1), c, x, y, z, o),
    // a flat picture of leaves or needles. nor: which way it takes the light
    card: (w, h, c, x, y, z, o, nor) => { const g = new PlaneGeometry(w, h), N0 = N.length; put(g, c, x, y, z, o); for (let i = N0; i < N.length; i += 3) { N[i] = nor[0]; N[i + 1] = nor[1]; N[i + 2] = nor[2]; } return k; },
    raw: put,
    done(o = {}) {
      const g = new BufferGeometry(), n = P.length / 3; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
      const ao = o.ao === undefined ? .45 : o.ao, top = Math.min(y1, y0 + (o.aoH || 1.2));
      if (ao) for (let i = 0; i < n; i++) if (!E[i]) { const f = 1 - ao * Math.pow(1 - clamp((P[i * 3 + 1] - y0) / (top - y0 || 1)), 2); C[i * 3] *= f; C[i * 3 + 1] *= f; C[i * 3 + 2] *= f; }
      g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
      g.setAttribute('aTx', new BufferAttribute(new Float32Array(X), 4)); g.setAttribute('aEm', new BufferAttribute(new Float32Array(E), 1)); g.setAttribute('aPart', new BufferAttribute(new Float32Array(T), 1)); g.setAttribute('aPiv', new BufferAttribute(new Float32Array(V), 3));
      g.setIndex(n > 65535 ? new BufferAttribute(new Uint32Array(I), 1) : new BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    },
  };
  return k;
}
