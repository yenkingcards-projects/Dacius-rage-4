// A little model kit: stick coloured shapes together into one geometry. Everything you see is built with this.
// Attributes: position, normal, color, aEm (glow 0 to 1, plus 4 times what it is made of), aPart (which moving part) and aPiv (what that part turns around).
import { BufferGeometry, BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, Color, Matrix4, Euler, Quaternion, Vector3 } from '../lib/three.min.js';
import { clamp } from './math.js';
import { MAT, guess } from './surface.js';

const F4 = new Matrix4(), w3 = new Vector3(), m4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), v3 = new Vector3(), s3 = new Vector3(), n3 = new Vector3(), c3 = new Color();
function rounded(w, h, d, b) {
  b = Math.min(b, w / 2, h / 2, d / 2);
  const g = new BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], q = a.map((v, k) => { const f = v / H[k]; return Math.abs(f) > .9 ? Math.sign(f) * H[k] : Math.sign(f) * (H[k] - b); }), r = q.map((v, k) => clamp(v, b - H[k], H[k] - b)), u = q.map((v, k) => v - r[k]), l = Math.hypot(...u) || 1;
    p.setXYZ(i, r[0] + u[0] / l * b, r[1] + u[1] / l * b, r[2] + u[2] / l * b); n.setXYZ(i, u[0] / l, u[1] / l, u[2] / l);
  }
  return g;
}
// ---- smooth shapes for characters. A skin is a list of rings from bottom to top: [y, half width, half depth, x, z, how square (2 round, 4 boxy)]
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const ringAt = (R, i, t) => { const q = j => R[clamp(j, 0, R.length - 1)], g = (j, k) => { const v = q(j)[k]; return v === undefined ? (k === 5 ? 2.2 : 0) : v; }, o = [g(i, 0) + (g(i + 1, 0) - g(i, 0)) * t]; for (let k = 1; k < 6; k++) o.push(k < 3 ? Math.max(.001, cr(g(i - 1, k), g(i, k), g(i + 1, k), g(i + 2, k), t)) : cr(g(i - 1, k), g(i, k), g(i + 1, k), g(i + 2, k), t)); return o; };
const ringPt = (r, a) => { const e = 2 / r[5], s = Math.sin(a), c = Math.cos(a); return [r[3] + r[1] * Math.sign(s) * Math.abs(s) ** e, r[0], r[4] - r[2] * Math.sign(c) * Math.abs(c) ** e]; };
// the point on a skin at angle a (0 is the front, right is plus) and height y
export const on = (R, a, y, off = 0) => { const f = (a, y) => { let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++; return ringPt(ringAt(R, i, clamp((y - R[i][0]) / (R[i + 1][0] - R[i][0] || 1))), a); }, p = f(a, y); if (!off) return p; const n = cross(sub(f(a + .04, y), f(a - .04, y)), sub(f(a, y + .012), f(a, y - .012))), l = Math.hypot(...n); return l < 1e-7 ? [p[0], p[1] + off, p[2]] : p.map((v, k) => v - n[k] / l * off); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// a sheet of points, rows of n, into a shape with soft light across it. round: the rows close on themselves
function sheet(G, n, round, caps) {
  const P = [], N = [], I = [], m = G.length, at = (i, j) => G[clamp(i, 0, m - 1)][round ? (j + n) % n : clamp(j, 0, n - 1)];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { let v = cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j))), l = Math.hypot(...v); if (l < 1e-9) { v = [0, i > m / 2 ? 1 : -1, 0]; l = 1; } P.push(...at(i, j)); N.push(v[0] / l, v[1] / l, v[2] / l); }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < (round ? n : n - 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, b, d, a, d, c); }
  if (caps) for (const e of [0, m - 1]) { const c = [0, 0, 0], q = P.length / 3; for (const p of G[e]) for (let k = 0; k < 3; k++) c[k] += p[k] / n; const o = [0, 0, 0]; for (const p of G[e ? m - 2 : 1]) for (let k = 0; k < 3; k++) o[k] += p[k] / n; const d = sub(c, o), l = Math.hypot(...d) || 1; P.push(...c); N.push(d[0] / l, d[1] / l, d[2] / l); for (let j = 0; j < n; j++) { const a = e * n + j, b = e * n + (j + 1) % n; e ? I.push(a, b, q) : I.push(b, a, q); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); return g;
}
const loftGeo = (R, o) => { const n = o.seg || 14, s = o.sub || 2, G = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < s; j++) { const r = ringAt(R, i, j / s); G.push(Array.from({ length: n }, (_, q) => ringPt(r, q / n * 6.28319))); } const l = ringAt(R, R.length - 2, 1); G.push(Array.from({ length: n }, (_, q) => ringPt(l, q / n * 6.28319))); return sheet(G.reverse(), n, 1, !o.open); };
// clothes, hair, armour: a piece laid over a skin between two heights (numbers or functions of the angle), off away from it
const wrapGeo = (R, lo, hi, off, o) => {
  const fn = f => typeof f === 'function' ? f : () => f, L = fn(lo), H = fn(hi), D = fn(off), a0 = o.a0 === undefined ? -Math.PI : o.a0, a1 = o.a1 === undefined ? Math.PI : o.a1, round = a1 - a0 > 6.28, n = o.seg || 18, m = o.rows || 4, G = [], T = [[0, -.006]]; for (let i = 0; i <= m; i++) T.push([o.dome ? Math.sin(i / m * 1.5708) : i / m, 1]); T.push([1, o.dome ? 1 : -.006]);
  for (const [t, q] of T) G.push(Array.from({ length: n + (round ? 0 : 3) }, (_, i) => { const e = !round && (i === 0 || i === n + 2), j = round ? i : clamp(i - 1, 0, n), a = a0 + (a1 - a0) * j / n, l = L(a), y = l + (H(a) - l) * t; return on(R, a, y, e || q < 1 ? -.006 : D(a, t)); }));
  return sheet(G.reverse(), n + (round ? 0 : 3), round, 0);
};
// a pipe along some points: arms, hair locks, straps, tails, cables. r: one size or one for each point, fl: flatten, ref: which way is flat, axis: lie flat round the body
const tubeGeo = (pts, r, o) => {
  const n = o.seg || 8, s = o.sub || 3, C = [], rr = i => typeof r === 'number' ? r : r[clamp(i, 0, r.length - 1)], q = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < s + (i === pts.length - 2 ? 1 : 0); j++) { const t = j / s; C.push([0, 1, 2].map(k => cr(q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k], t)).concat(Math.max(.0005, cr(rr(i - 1), rr(i), rr(i + 1), rr(i + 2), t)))); }
  const G = [], ref = o.ref || [0, 0, 1], M = C.length, ring = (c, d, r, back) => { let b = cross(d, o.axis ? [c[0] - (o.ax || 0), 0, c[2] - (o.az || 0)] : ref), l = Math.hypot(...b); if (l < .05) { b = cross(d, [1, .1, 0]); l = Math.hypot(...b); } b = b.map(v => v / l); const u = cross(b, d); return Array.from({ length: n }, (_, j) => { const a = -j / n * 6.28319, x = Math.cos(a) * r, y = Math.sin(a) * r * (o.fl || 1); return [0, 1, 2].map(k => c[k] + d[k] * back + b[k] * x + u[k] * y); }); };
  for (let i = 0; i < M; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(M - 1, i + 1)], d = sub(b, a), l = Math.hypot(...d) || 1, e = d.map(v => v / l); if (i === 0) G.push(ring(C[0], e, C[0][3] * .6, -C[0][3] * .5)); G.push(ring(C[i], e, C[i][3], 0)); if (i === M - 1) G.push(ring(C[i], e, C[i][3] * .6, C[i][3] * .5)); }
  return sheet(G, n, 1, 1);
};
// turn a gun into gold, but not the hands that hold it (part 9)
export function gild(q) {
  const lum = new Color(), hi = new Color('#fff0a8'), mid = new Color('#ffb81e'), lo = new Color('#8a4a08');
  for (const g of [q.body, q.move]) { const c = g.attributes.color, p = g.attributes.aPart; for (let i = 0; i < c.count; i++) { if (p.getX(i) === 9) continue; lum.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const v = clamp(Math.sqrt(lum.r * .3 + lum.g * .55 + lum.b * .15) * 1.15); lum.copy(lo).lerp(mid, Math.min(1, v * 1.9 + .12)); if (v > .55) lum.lerp(hi, (v - .55) * 1.5); c.setXYZ(i, lum.r, lum.g, lum.b); } }
  return q;
}
// lean: small pieces get fewer triangles, sized by how big they are
export function kit({ lean } = {}) {
  const P = [], N = [], C = [], E = [], T = [], V = [], I = []; let part = 0, piv = [0, 0, 0], em = 0, mm = null, F = null;
  const put = (g, col, x, y, z, o = {}) => {
    q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0)); m4.compose(v3.set(x, y, z), q4, s3.set(o.sx || 1, o.sy || 1, o.sz || 1));
    const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3; c3.set(col); const e = o.em === undefined ? em : o.em; let mt = (o.m ? MAT[o.m] : mm ? MAT[mm] : e > 0 ? 0 : guess(col)) * 4; g.computeBoundingBox(); { const b = g.boundingBox, sx = (b.max.x - b.min.x) * (o.sx || 1), sy = (b.max.y - b.min.y) * (o.sy || 1), sz = (b.max.z - b.min.z) * (o.sz || 1); v3.set(sx >= sy && sx >= sz ? 1 : 0, sy > sx && sy >= sz ? 1 : 0, sz > sx && sz > sy ? 1 : 0).applyQuaternion(q4); mt += 64 * (Math.abs(v3.x) > .7 ? 0 : Math.abs(v3.y) > .7 ? 1 : 2); } const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i); const f = (v3.y - y0) / (y1 - y0 || 1), tp = o.taper ? 1 + (o.taper - 1) * f : 1; v3.x *= tp; v3.z *= tp;
      const shade = e > 0 ? 1 : .8 + .2 * f; // a hint of light from above in every shape
      n3.fromBufferAttribute(n, i); n3.x /= o.sx || 1; n3.y /= o.sy || 1; n3.z /= o.sz || 1; n3.normalize().applyQuaternion(q4); v3.applyMatrix4(m4); if (F) { v3.applyMatrix4(F4); n3.transformDirection(F4); }
      P.push(v3.x, v3.y, v3.z); N.push(n3.x, n3.y, n3.z); C.push(c3.r * shade, c3.g * shade, c3.b * shade); E.push(e + mt); T.push(part); V.push(...piv);
    }
    if (g.index && F < 0) for (let i = 0; i < g.index.count; i += 3) I.push(base + g.index.getX(i), base + g.index.getX(i + 2), base + g.index.getX(i + 1)); else if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    g.dispose(); return k;
  };
  const card = (d, r, s, c, x, y, z, i, long) => {
    const f = (i * 137 % 97) / 97, a = f * 6.28, up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let e = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]; const l = Math.hypot(...e); e = e.map(v => v / l); const g = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], cs = long ? 1 : Math.cos(a), sn = long ? 0 : Math.sin(a), base = P.length / 3; c3.set(c).multiplyScalar(.8 + f * .45);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const U = (u * cs - v * sn) * s * (long ? .72 : 1), W = (u * sn + v * cs) * s, t = (f - .5) * .5 * v * s; P.push(x + d[0] * (r + t) + e[0] * U + g[0] * W, y + (d[1] * (r + t) + e[1] * U + g[1] * W) * .92, z + d[2] * (r + t) + e[2] * U + g[2] * W); N.push(...(m => m.map(q => q / Math.hypot(...m)))([d[0] + e[0] * u * .3, d[1] + .25, d[2] + e[2] * u * .3])); C.push(c3.r, c3.g, c3.b); E.push(MAT.leaf * 4); T.push(20); V.push(u, v, f); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const cut = lean ? (o, s, r) => ({ ...o, seg: Math.min(o.seg || 99, s), rows: r === undefined ? o.rows : Math.min(o.rows || 99, r) }) : o => o;
  const k = {
    part(i, x = 0, y = 0, z = 0) { part = i; w3.set(x, y, z); if (F) w3.applyMatrix4(F4); piv = [w3.x, w3.y, w3.z]; return k; },
    // everything after this sits in its own little space; mirror flips left and right. No arguments: back to normal
    frame(x, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, mirror = 1) { if (x === undefined) { F = null; return k; } F = mirror; F4.compose(w3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz, 'YXZ')), s3.set(s * mirror, s, s)); e3.order = 'XYZ'; return k; },
    loft: (R, c, x = 0, y = 0, z = 0, o = {}) => put(loftGeo(R, lean && !o.sub && R.length > 3 ? { ...o, sub: R.length > 8 ? 2 : 1 } : o), c, x, y, z, o),
    wrap: (R, lo, hi, off, c, o = {}) => put(wrapGeo(R, lo, hi, off, o), c, 0, 0, 0, o),
    tube: (pts, r, c, o = {}) => { const w = typeof r === 'number' ? r : Math.max(...r); return put(tubeGeo(pts, r, lean ? { ...cut({ seg: 8, ...o }, w < .016 ? 4 : w < .036 ? 5 : w < .06 ? 7 : 12), sub: Math.min(o.sub || 3, w < .06 ? 2 : 3) } : o), c, 0, 0, 0, o); },
    glow(v) { em = v; return k; },
    made(v) { mm = v; return k; }, // everything after this is made of v (see MAT in surface.js), until made(null)
    box: (w, h, d, c, x = 0, y = 0, z = 0, o = {}) => put(o.b === 0 || lean && Math.min(w, h, d) < .021 ? new BoxGeometry(w, h, d) : rounded(w, h, d, o.b || Math.min(w, h, d) * .16), c, x, y, z, o),
    cyl: (a, b, h, c, x = 0, y = 0, z = 0, o = {}) => put(new CylinderGeometry(a, b, h, lean ? cut({ seg: 12, ...o }, Math.max(a, b) < .03 ? 7 : 16).seg : o.seg || 12, 1, !!o.open), c, x, y, z, o),
    sph(r, c, x = 0, y = 0, z = 0, o = {}) { const q = cut({ seg: 11, rows: 8, ...o }, r < .024 ? 6 : r < .05 ? 9 : 14, r < .024 ? 4 : r < .05 ? 6 : 10); return put(new SphereGeometry(r, q.seg, q.rows), c, x, y, z, o); },
    tor: (R, r, c, x = 0, y = 0, z = 0, o = {}) => put(new TorusGeometry(R, r, lean ? 4 : o.rows || 6, lean ? cut({ seg: 14, ...o }, R < .07 ? 12 : 18).seg : o.seg || 14, o.arc || Math.PI * 2), c, x, y, z, o),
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
