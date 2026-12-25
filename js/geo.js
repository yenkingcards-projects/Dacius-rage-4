// A little model kit: stick coloured shapes together into one geometry. Everything you see is built with this.
// Attributes: position, normal, color, aEm (glow 0 to 1, plus 4 times what it is made of), aPart (which moving part) and aPiv (what that part turns around).
import { BufferGeometry, BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, Color, Matrix4, Euler, Quaternion, Vector3 } from '../lib/three.min.js';
import { clamp } from './math.js';
import { MAT, guess } from './surface.js';

const m4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), v3 = new Vector3(), s3 = new Vector3(), n3 = new Vector3(), c3 = new Color();
function rounded(w, h, d, b) {
  b = Math.min(b, w / 2, h / 2, d / 2);
  const g = new BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], q = a.map((v, k) => { const f = v / H[k]; return Math.abs(f) > .9 ? Math.sign(f) * H[k] : Math.sign(f) * (H[k] - b); }), r = q.map((v, k) => clamp(v, b - H[k], H[k] - b)), u = q.map((v, k) => v - r[k]), l = Math.hypot(...u) || 1;
    p.setXYZ(i, r[0] + u[0] / l * b, r[1] + u[1] / l * b, r[2] + u[2] / l * b); n.setXYZ(i, u[0] / l, u[1] / l, u[2] / l);
  }
  return g;
}
// turn a gun into gold, but not the hands that hold it (part 9)
export function gild(q) {
  const lum = new Color(), hi = new Color('#fff0a8'), mid = new Color('#ffb81e'), lo = new Color('#8a4a08');
  for (const g of [q.body, q.move]) { const c = g.attributes.color, p = g.attributes.aPart; for (let i = 0; i < c.count; i++) { if (p.getX(i) === 9) continue; lum.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const v = clamp(Math.sqrt(lum.r * .3 + lum.g * .55 + lum.b * .15) * 1.15); lum.copy(lo).lerp(mid, Math.min(1, v * 1.9 + .12)); if (v > .55) lum.lerp(hi, (v - .55) * 1.5); c.setXYZ(i, lum.r, lum.g, lum.b); } }
  return q;
}
export function kit() {
  const P = [], N = [], C = [], E = [], T = [], V = [], I = []; let part = 0, piv = [0, 0, 0], em = 0, mm = null;
  const put = (g, col, x, y, z, o = {}) => {
    q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0)); m4.compose(v3.set(x, y, z), q4, s3.set(o.sx || 1, o.sy || 1, o.sz || 1));
    const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3; c3.set(col); const e = o.em === undefined ? em : o.em; let mt = (o.m ? MAT[o.m] : mm ? MAT[mm] : e > 0 ? 0 : guess(col)) * 4; g.computeBoundingBox(); { const b = g.boundingBox, sx = (b.max.x - b.min.x) * (o.sx || 1), sy = (b.max.y - b.min.y) * (o.sy || 1), sz = (b.max.z - b.min.z) * (o.sz || 1); v3.set(sx >= sy && sx >= sz ? 1 : 0, sy > sx && sy >= sz ? 1 : 0, sz > sx && sz > sy ? 1 : 0).applyQuaternion(q4); mt += 64 * (Math.abs(v3.x) > .7 ? 0 : Math.abs(v3.y) > .7 ? 1 : 2); } const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i); const f = (v3.y - y0) / (y1 - y0 || 1), tp = o.taper ? 1 + (o.taper - 1) * f : 1; v3.x *= tp; v3.z *= tp;
      const shade = e > 0 ? 1 : .8 + .2 * f; // a hint of light from above in every shape
      n3.fromBufferAttribute(n, i); n3.x /= o.sx || 1; n3.y /= o.sy || 1; n3.z /= o.sz || 1; n3.normalize().applyQuaternion(q4); v3.applyMatrix4(m4);
      P.push(v3.x, v3.y, v3.z); N.push(n3.x, n3.y, n3.z); C.push(c3.r * shade, c3.g * shade, c3.b * shade); E.push(e + mt); T.push(part); V.push(...piv);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    g.dispose(); return k;
  };
  const card = (d, r, s, c, x, y, z, i, long) => {
    const f = (i * 137 % 97) / 97, a = f * 6.28, up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let e = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]; const l = Math.hypot(...e); e = e.map(v => v / l); const g = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], cs = long ? 1 : Math.cos(a), sn = long ? 0 : Math.sin(a), base = P.length / 3; c3.set(c).multiplyScalar(.8 + f * .45);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const U = (u * cs - v * sn) * s * (long ? .72 : 1), W = (u * sn + v * cs) * s, t = (f - .5) * .5 * v * s; P.push(x + d[0] * (r + t) + e[0] * U + g[0] * W, y + (d[1] * (r + t) + e[1] * U + g[1] * W) * .92, z + d[2] * (r + t) + e[2] * U + g[2] * W); N.push(...(m => m.map(q => q / Math.hypot(...m)))([d[0] + e[0] * u * .3, d[1] + .25, d[2] + e[2] * u * .3])); C.push(c3.r, c3.g, c3.b); E.push(MAT.leaf * 4); T.push(20); V.push(u, v, f); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const k = {
    part(i, x = 0, y = 0, z = 0) { part = i; piv = [x, y, z]; return k; },
    glow(v) { em = v; return k; },
    made(v) { mm = v; return k; }, // everything after this is made of v (see MAT in surface.js), until made(null)
    box: (w, h, d, c, x = 0, y = 0, z = 0, o = {}) => put(o.b === 0 ? new BoxGeometry(w, h, d) : rounded(w, h, d, o.b || Math.min(w, h, d) * .16), c, x, y, z, o),
    cyl: (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => put(new CylinderGeometry(a, b, h, o.seg || 12, 1, !!o.open), c, x, y, z, o),
    sph: (r, c, x = 0, y = 0, z = 0, o = {}) => put(new SphereGeometry(r, o.seg || 11, o.rows || 8), c, x, y, z, o),
    tor: (R, r, c, x = 0, y = 0, z = 0, o = {}) => put(new TorusGeometry(R, r, o.rows || 6, o.seg || 14, o.arc || Math.PI * 2), c, x, y, z, o),
    raw: put,
    // a clump of leaves: a dark heart with little leafy cards all over it (part 20: aPiv holds each corner's place on its card)
    puff(r, c, x, y, z, n) { put(new SphereGeometry(r * .8, 8, 6), '#' + c3.set(c).multiplyScalar(.55).getHexString(), x, y, z, { sy: .86 }); for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r, q = Math.sqrt(1 - u * u); card([Math.cos(a) * q, u, Math.sin(a) * q], r * .84, r * (.4 + (i * 7 % 5) * .03), c, x, y, z, i); } return k; },
    // a ring of drooping branches
    skirt(r, l, c, y, n) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + y, o = [Math.cos(a) * .75, .66, Math.sin(a) * .75]; card(o, 0, l * .62, c, Math.cos(a) * r * .55, y + l * .42 - r * .08, Math.sin(a) * r * .55, i, 1); } return k; },
    done(o = {}) {
      const g = new BufferGeometry(), n = P.length / 3; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
      const ao = o.ao === undefined ? .45 : o.ao, top = Math.min(y1, y0 + (o.aoH || 1.2));
      if (ao) for (let i = 0; i < n; i++) if (E[i] % 4 === 0) { const f = 1 - ao * Math.pow(1 - clamp((P[i * 3 + 1] - y0) / (top - y0 || 1)), 2); C[i * 3] *= f; C[i * 3 + 1] *= f; C[i * 3 + 2] *= f; }
      g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
      g.setAttribute('aEm', new BufferAttribute(new Float32Array(E), 1)); g.setAttribute('aPart', new BufferAttribute(new Float32Array(T), 1)); g.setAttribute('aPiv', new BufferAttribute(new Float32Array(V), 3));
      g.setIndex(n > 65535 ? new BufferAttribute(new Uint32Array(I), 1) : new BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    },
  };
  return k;
}
