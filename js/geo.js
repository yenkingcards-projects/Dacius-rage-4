// A little model kit: stick coloured shapes together into one geometry. Everything you see is built with this.
// Attributes: position, normal, color, aEm (glow 0 to 1), aPart (which moving part) and aPiv (what that part turns around).
import { BufferGeometry, BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, Color, Matrix4, Euler, Quaternion, Vector3 } from '../lib/three.min.js';
import { clamp } from './math.js';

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
  const P = [], N = [], C = [], E = [], T = [], V = [], I = []; let part = 0, piv = [0, 0, 0], em = 0;
  const put = (g, col, x, y, z, o = {}) => {
    q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0)); m4.compose(v3.set(x, y, z), q4, s3.set(o.sx || 1, o.sy || 1, o.sz || 1));
    const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3; c3.set(col); const e = o.em === undefined ? em : o.em; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i); const f = (v3.y - y0) / (y1 - y0 || 1), tp = o.taper ? 1 + (o.taper - 1) * f : 1; v3.x *= tp; v3.z *= tp;
      const shade = e > 0 ? 1 : .8 + .2 * f; // a hint of light from above in every shape
      n3.fromBufferAttribute(n, i); n3.x /= o.sx || 1; n3.y /= o.sy || 1; n3.z /= o.sz || 1; n3.normalize().applyQuaternion(q4); v3.applyMatrix4(m4);
      P.push(v3.x, v3.y, v3.z); N.push(n3.x, n3.y, n3.z); C.push(c3.r * shade, c3.g * shade, c3.b * shade); E.push(e); T.push(part); V.push(...piv);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    g.dispose(); return k;
  };
  const k = {
    part(i, x = 0, y = 0, z = 0) { part = i; piv = [x, y, z]; return k; },
    glow(v) { em = v; return k; },
    box: (w, h, d, c, x = 0, y = 0, z = 0, o = {}) => put(o.b === 0 ? new BoxGeometry(w, h, d) : rounded(w, h, d, o.b || Math.min(w, h, d) * .16), c, x, y, z, o),
    cyl: (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => put(new CylinderGeometry(a, b, h, o.seg || 12, 1, !!o.open), c, x, y, z, o),
    sph: (r, c, x = 0, y = 0, z = 0, o = {}) => put(new SphereGeometry(r, o.seg || 11, o.rows || 8), c, x, y, z, o),
    tor: (R, r, c, x = 0, y = 0, z = 0, o = {}) => put(new TorusGeometry(R, r, o.rows || 6, o.seg || 14, o.arc || Math.PI * 2), c, x, y, z, o),
    raw: put,
    done(o = {}) {
      const g = new BufferGeometry(), n = P.length / 3; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
      const ao = o.ao === undefined ? .45 : o.ao, top = Math.min(y1, y0 + (o.aoH || 1.2));
      if (ao) for (let i = 0; i < n; i++) if (!E[i]) { const f = 1 - ao * Math.pow(1 - clamp((P[i * 3 + 1] - y0) / (top - y0 || 1)), 2); C[i * 3] *= f; C[i * 3 + 1] *= f; C[i * 3 + 2] *= f; }
      g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
      g.setAttribute('aEm', new BufferAttribute(new Float32Array(E), 1)); g.setAttribute('aPart', new BufferAttribute(new Float32Array(T), 1)); g.setAttribute('aPiv', new BufferAttribute(new Float32Array(V), 3));
      g.setIndex(n > 65535 ? new BufferAttribute(new Uint32Array(I), 1) : new BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    },
  };
  return k;
}
