// Small shared maths: seeded random, noise, easing. No DOM, no three.js.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapA = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const turn = (a, b, max) => a + clamp(wrapA(b - a), -max, max);
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function rng(seed) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.pick = l => l[Math.floor(f() * l.length)];
  return f;
}
const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(lerp(h2(xi, yi, s), h2(xi + 1, yi, s), u), lerp(h2(xi, yi + 1, s), h2(xi + 1, yi + 1, s), u), v);
}
export function fbm(x, y, s = 0, o = 4) { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i); x *= 2.03; y *= 2.03; a *= .5; } return v; }
