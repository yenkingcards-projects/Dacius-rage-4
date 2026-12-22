// The shape of each outpost: ground heights, solid boxes, turrets, spawn points, and the map ducks walk by.
// Pure rules, no DOM and no three.js, so test/layout.mjs can check every outpost.
// North is -z. You start in the south and push north: point A, point B, then the flag (C).
import { rng, fbm, noise, smooth, clamp, lerp } from './math.js';

// Solid props. [half width x, half depth z, height]. Turning a prop by a quarter swaps x and z.
export const PROPS = {
  crate: [.8, .8, 1.5], crate2: [1.25, 1.25, 2.4], barrel: [.45, .45, 1.15], logs: [2.6, .95, 1.7], planks: [1.7, .8, 1.45], fence: [1.6, .16, 1.2],
  wall: [2, .5, 3.6], bags: [1.6, .5, 1.05], tower: [1.6, 1.6, 5.1], shed: [3.2, 2.6, 4.4], mill: [4.4, 3.2, 5.6], container: [3.1, 1.3, 2.7], car: [2.2, 1, 1.35], cars: [2.2, 1.05, 3.5],
  pipe: [2.7, .95, 1.9], amp: [1.5, .9, 3], tent: [2, 2, 2.7], tree: [.38, .38, 6], pine: [.34, .34, 7], rock: [1.35, 1.15, 1.9], rock2: [2.3, 2, 3.6], lamp: [.16, .16, 3.4],
  table: [1.5, .6, .95], smoker: [1.7, .85, 2.3], hay: [1.05, .75, 1.3], statue: [1.3, 1.3, 4.6], sign: [.8, .14, 2.1], crane: [1.5, 1.5, 14], throne: [3.4, 2.4, 8], gear: [1.7, .5, 3.3],
  window: [1.6, .3, 4.2], keep: [5, 3.6, 8.5], crystal: [1, 1, 3.4], stump: [.6, .6, .7], drum: [.9, .9, 1.7], post: [.25, .25, 1.4], cushion: [1.1, 1.1, .8], sedan: [2.3, 1.02, 1.42],
};
// What the cover letters mean at each outpost. W low wall, M chest-high, L tall, B a building, S something small.
const THEMES = [
  { W: ['fence', 'bags', 'fence'], M: ['crate', 'planks', 'hay'], L: ['logs', 'crate2', 'logs'], B: ['shed', 'mill'], S: ['barrel', 'stump', 'barrel'], tree: 'tree', trees: 90, rocks: 14 },
  { W: ['bags', 'car', 'bags'], M: ['car', 'crate', 'drum'], L: ['cars', 'container', 'pipe'], B: ['container', 'shed'], S: ['barrel', 'drum', 'barrel'], tree: 'rock', trees: 26, rocks: 40 },
  { W: ['bags', 'fence', 'bags'], M: ['crate', 'planks', 'crate'], L: ['wall', 'wall', 'crate2'], B: ['keep', 'tower'], S: ['barrel', 'lamp', 'lamp'], tree: 'pine', trees: 110, rocks: 16 },
  { W: ['fence', 'table', 'fence'], M: ['smoker', 'crate', 'planks'], L: ['container', 'crate2', 'shed'], B: ['shed', 'shed'], S: ['barrel', 'post', 'barrel'], tree: 'tree', trees: 46, rocks: 12 },
  { W: ['bags', 'cushion', 'bags'], M: ['crate', 'rock', 'crate'], L: ['rock2', 'wall', 'rock2'], B: ['tower', 'keep'], S: ['barrel', 'lamp', 'cushion'], tree: 'rock2', trees: 34, rocks: 40 },
  { W: ['bags', 'fence', 'table'], M: ['gear', 'crate', 'crystal'], L: ['crystal', 'gear', 'crystal'], B: ['crystal', 'gear'], S: ['lamp', 'post', 'lamp'], tree: 'crystal', trees: 0, rocks: 0 },
];
// Cover patterns for a point 20 m across: letter, x, z, quarter turns. +z is the side you come in from.
const PAT = {
  yard:   'W -6 15 0;W 6 14 0;M 0 10 0;L -12 9 1;L 12 7 1;W -5 5 0;M 7 4 0;L -9 -3 0;S -3 -4 0;W 4 -6 0;M -14 -1 0;M 14 -4 0;B 0 -15 0;S 9 11 0;S -10 13 0;M -6 -11 0;M 8 -12 0',
  cross:  'L 0 14 0;W -9 13 0;W 9 13 0;L -13 4 1;L 13 4 1;M -6 7 0;M 6 7 0;W -7 -1 1;W 7 -1 1;M 0 -7 0;L -10 -8 0;L 10 -8 0;S -4 12 0;S 15 9 0;B -13 -14 0;W 5 -13 0',
  rows:   'W -11 15 0;W 0 16 0;W 11 15 0;L -6 10 0;L 6 9 0;M -14 7 0;M 14 6 0;W -10 2 0;W 10 1 0;L -5 -5 0;L 6 -6 0;M -14 -6 0;M 15 -7 0;S 0 8 0;S 3 -11 0;B 11 -15 0;M -8 -13 0',
  ring:   'W 0 15 0;M -8 12 0;M 8 12 0;L -14 6 1;L 14 6 1;W -6 6 0;W 6 6 0;L -15 -4 1;L 15 -4 1;M -8 -5 0;M 8 -5 0;W 0 -8 0;S -4 10 0;S 4 10 0;L -7 -13 0;L 7 -13 0;B 0 -18 0',
  maze:   'L -5 15 0;L 7 14 0;L -14 10 1;W 0 9 0;L 13 5 1;M -8 6 0;M 7 7 0;L -13 -2 1;W -6 -2 0;W 6 -3 0;L 12 -7 0;L -4 -9 0;M 4 -10 0;S -10 13 0;S 11 11 0;B -12 -14 0;S 2 13 0',
  open:   'W -9 16 0;W 9 16 0;M 0 13 0;L -15 5 1;L 15 5 1;W -5 8 0;W 5 8 0;M -10 -1 0;M 10 -1 0;W 0 -7 0;L -12 -10 0;L 12 -10 0;S -7 12 0;S 7 12 0;M -4 -13 0;M 5 -14 0',
};
// path: start, A, B, C as [x, z, radius, height]. t: turrets [kind, x, z] inside each point. extra: named props [kind, x, z, turn] per point.
export const MAPS = [
  { seed: 11, path: [[4, 92, 10, 0], [-14, 50, 19, 0], [15, 2, 21, 2.5], [-6, -52, 25, 5]], pats: ['yard', 'rows', 'ring'],
    t: [[['gerald', 2, -9]], [['gerald', -9, -10], ['gerald', 11, -3]], [['gerald', -11, -9], ['gerald', 11, -9], ['gerald', 0, -13]]],
    extra: [[['sign', 11, 14, 0], ['tower', -13, 2, 0]], [['mill', -14, -13, 0]], [['tower', -18, -13, 0], ['tower', 18, -12, 0], ['statue', 0, 17, 0]]],
    waves: [['waddler*6', 'waddler*4 gunner*1'], ['waddler*6 gunner*2', 'waddler*4 gunner*3'], ['waddler*6 gunner*3 honker*1', 'gunner*4 waddler*6']], surge: 'waddler*5 gunner*2|waddler*6 gunner*2|honker*1 waddler*5 gunner*2' },
  { seed: 23, path: [[-6, 92, 10, 0], [16, 48, 20, 1], [-14, 0, 22, 2], [8, -54, 25, 4]], pats: ['cross', 'maze', 'yard'],
    t: [[['gerald', -7, -11], ['clap', 5, -3]], [['clap', -9, 3], ['gerald', 3, -13], ['gerald', 14, -1]], [['clap', -7, -5], ['clap', 8, -4], ['gerald', -13, -12], ['gerald', 13, -12]]],
    amps: [[1, -14, -9], [2, 1, -19]],
    extra: [[['crane', -17, 4, 0], ['tower', 15, 8, 0]], [['sedan', 17, 8, 1], ['cars', -17, 12, 0], ['tower', -4, 16, 0]], [['crane', 18, 3, 0], ['cars', -19, 5, 1]]],
    waves: [['waddler*6 gunner*2', 'gunner*3 waddler*4'], ['waddler*6 gunner*3', 'honker*1 waddler*5 gunner*2'], ['knight*1 gunner*4 waddler*5', 'honker*1 gunner*4 waddler*5']], surge: 'waddler*7 gunner*2|knight*2 waddler*5|honker*1 gunner*4 waddler*5' },
  { seed: 37, path: [[8, 92, 10, 0], [-10, 47, 20, 1.5], [14, -2, 21, 4], [-4, -56, 26, 7]], pats: ['maze', 'ring', 'cross'],
    t: [[['laser', 0, -14]], [['laser', -12, -12], ['gerald', 7, -10]], [['laser', -14, -13], ['laser', 14, -13], ['gerald', -5, -6], ['gerald', 6, -5]]],
    extra: [[['wall', -10, 18, 0], ['wall', 10, 18, 0]], [['wall', -14, 16, 0], ['wall', 14, 16, 0], ['tower', 18, -9, 0]], [['wall', -8, 22, 0], ['wall', -12, 22, 0], ['wall', 8, 22, 0], ['wall', 12, 22, 0], ['keep', 0, -20, 0], ['tower', -20, 10, 0], ['tower', 20, 10, 0]]],
    waves: [['waddler*7 gunner*2', 'gunner*4'], ['knight*2 gunner*3', 'waddler*7 gunner*3'], ['knight*2 gunner*4 waddler*4', 'honker*2 gunner*4']], surge: 'gunner*3 waddler*6|knight*2 gunner*3 waddler*4|honker*2 knight*1 gunner*4' },
  { seed: 51, path: [[-4, 92, 10, .5], [12, 48, 20, .5], [-15, 0, 22, .8], [6, -54, 26, 1.6]], pats: ['rows', 'open', 'maze'],
    t: [[['paint', -5, 1], ['rack', 6, -14]], [['paint', 7, 2], ['clap', -7, -4], ['rack', -4, -16]], [['paint', -7, 4], ['clap', 8, 2], ['rack', -15, -13], ['rack', 14, -14], ['gerald', 0, -11]]],
    extra: [[['smoker', 14, 11, 1], ['table', -3, 13, 0], ['tower', -14, 8, 0]], [['smoker', -13, 10, 0], ['smoker', -9, 12, 0], ['table', 3, 12, 0], ['table', 9, 5, 0]], [['tower', 15, 14, 0], ['shed', -18, 4, 1], ['smoker', 17, 7, 1], ['smoker', 17, 2, 1]]],
    waves: [['drake*3 waddler*5', 'tosser*2 waddler*5'], ['drake*4 tosser*2', 'waddler*7 gunner*3 tosser*1'], ['drake*4 honker*1 tosser*3', 'knight*2 drake*4 gunner*2']], surge: 'drake*4 waddler*6|tosser*3 waddler*5 drake*2|honker*2 drake*4 gunner*2' },
  { seed: 67, path: [[0, 94, 11, 0], [-17, 50, 21, 2], [16, 2, 22, 5], [-2, -54, 29, 9]], pats: ['ring', 'cross', 'ring'],
    t: [[['gerald', -8, -9], ['clap', 5, -4], ['laser', 6, -15]], [['rack', -5, -17], ['paint', 4, 3], ['gerald', -13, -3], ['laser', 14, -11]], [['gerald', -10, -3], ['gerald', 10, -3], ['clap', 0, -9], ['laser', -15, -8], ['laser', 15, -8], ['rack', -9, -14], ['rack', 9, -14]]],
    amps: [[2, -20, 3]],
    extra: [[['statue', 16, 12, 0], ['tower', -15, 9, 0]], [['statue', -17, 11, 0], ['tower', 19, 5, 0]], [['throne', 0, -23, 0], ['statue', -17, 17, 0], ['statue', 17, 17, 0], ['cushion', -5, -19, 0], ['cushion', 5, -19, 0]]],
    waves: [['waddler*7 gunner*3 knight*1', 'honker*1 gunner*4'], ['drake*4 knight*2 gunner*2', 'tosser*3 waddler*8'], ['honker*2 knight*2 gunner*4', 'drake*4 tosser*2 gunner*3 waddler*4']], surge: 'waddler*8 gunner*3|knight*2 drake*4 waddler*4|honker*2 tosser*2 gunner*3|knight*2 honker*1 waddler*8' },
  { seed: 83, void: 1, path: [[0, 92, 11, 0], [18, 50, 18, 3], [-17, 4, 19, 6], [0, -50, 27, 9]], pats: ['open', 'yard', 'open'],
    t: [[['laser', 0, -12], ['gerald', -8, -6]], [['clap', 5, -5], ['rack', -6, -13], ['gerald', 10, 2]], [['gerald', -16, -2], ['gerald', 16, -2], ['laser', -10, -12], ['laser', 10, -12]]],
    extra: [[['window', 0, -3.4, 0], ['table', 4, -4, 0]], [['window', 0, -3.4, 0], ['table', -4, -4, 0]], [['window', 0, -3.4, 0]]],
    waves: [['waddler*8 gunner*3', 'knight*2 drake*3'], ['honker*1 gunner*4 waddler*5', 'waddler*12'], ['knight*2 honker*1 gunner*4', 'drake*5 tosser*3']], surge: 'waddler*8 gunner*2' },
];
export const NAMES = ['A', 'B', 'C'];

export const X0 = -104, Z0 = -116, NX = 208, NZ = 236, GS = 2, GW = NX / GS + 1, GH = NZ / GS + 1, CELL = 4;
const CW = Math.ceil(NX / CELL), CH = Math.ceil(NZ / CELL);
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };

export function buildLayout(n) {
  const M = MAPS[n], R = rng(M.seed), P = M.path, th = THEMES[n], isVoid = !!M.void, half = isVoid ? 4.2 : 7;
  // how far a spot is outside the ground you can walk on (0 or less: inside), and the height the ground wants to be there
  const open = (x, z) => {
    let d = 1e9, w = 0, h = 0;
    for (let i = 0; i < P.length; i++) { const s = Math.hypot(x - P[i][0], z - P[i][1]) - P[i][2]; d = Math.min(d, s); const k = Math.pow(1 / Math.max(.5, s + P[i][2] * .55), 5) * (P[i][2] / 12); w += k; h += k * P[i][3]; }
    for (let i = 0; i < 3; i++) { const [s, t] = segD(x, z, P[i], P[i + 1]); d = Math.min(d, s - half); const k = Math.pow(1 / Math.max(1, s + 3), 5) * .5; w += k; h += k * lerp(P[i][3], P[i + 1][3], smooth(.2, .8, t)); }
    return [d, h / w];
  };
  const H = new Float32Array(GW * GH), D = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = X0 + i * GS, z = Z0 + j * GS, [d, b] = open(x, z), e = d + (noise(x * .09, z * .09, M.seed) - .5) * (isVoid ? 2 : 5);
    let y = b + (fbm(x * .07, z * .07, M.seed, 3) - .45) * .9;
    if (isVoid) y -= smooth(.2, 3.5, e) * 9 + smooth(3, 16, e) * 60;
    else y += smooth(.5, 13, e) * (9 + 9 * fbm(x * .035, z * .035, M.seed + 9, 3)) + smooth(12, 46, e) * 13 * noise(x * .045, z * .045, M.seed + 4);
    H[j * GW + i] = y; D[j * GW + i] = d;
  }
  const grid = A => (x, z) => { const fx = clamp((x - X0) / GS, 0, GW - 1.001), fz = clamp((z - Z0) / GS, 0, GH - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * GW + i;
    // same split as the drawn triangles, so feet touch the ground you see
    return a + b <= 1 ? A[k] + (A[k + 1] - A[k]) * a + (A[k + GW] - A[k]) * b : A[k + GW + 1] + (A[k + GW] - A[k + GW + 1]) * (1 - a) + (A[k + 1] - A[k + GW + 1]) * (1 - b); };
  const height = grid(H), outside = grid(D);

  const L = { n, map: M, theme: th, H, height, outside, isVoid, boxes: [], props: [], turrets: [], amps: [], tents: [], gates: [], pages: [], decor: [], points: [], start: { x: P[0][0], z: P[0][1] }, path: P };
  for (let i = 1; i < 4; i++) L.points.push({ i: i - 1, name: NAMES[i - 1], x: P[i][0], z: P[i][1], r: P[i][2], zone: i === 3 ? 7 : 6.2, y: height(P[i][0], P[i][1]) });
  const taken = [], free = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r);
  const low = (x, z, hx, hz) => Math.min(height(x - hx, z - hz), height(x + hx, z - hz), height(x - hx, z + hz), height(x + hx, z + hz), height(x, z));
  const add = (k, x, z, t = 0, o = {}) => {
    const p = PROPS[k], hx = t & 1 ? p[1] : p[0], hz = t & 1 ? p[0] : p[1], y = low(x, z, hx, hz);
    const b = { x, z, hx, hz, y0: y - 1, y1: y + p[2], k };
    L.boxes.push(b); L.props.push({ k, x, y, z, r: -t * Math.PI / 2 + (o.tilt || 0), s: 1 }); taken.push([x, z, Math.max(hx, hz)]);
    return b;
  };
  // turrets, amps and tents first: cover makes way for them
  L.points.forEach((p, i) => {
    const s = p.r / 20; taken.push([p.x, p.z, 2.4]);
    for (const [k, x, z] of M.t[i]) { const X = p.x + x * s, Z = p.z + z * s; L.turrets.push({ k, p: i, x: X, z: Z, y: low(X, Z, .8, .8) }); L.boxes.push({ x: X, z: Z, hx: .75, hz: .75, y0: -99, y1: low(X, Z, .8, .8) + 1.5, k: 'turret', tur: L.turrets.length - 1 }); taken.push([X, Z, 1.9]); }
    for (const [q, x, z] of M.amps || []) if (q === i) { const b = add('amp', p.x + x * s, p.z + z * s, 0); L.props.pop(); b.amp = L.amps.length; L.amps.push({ p: i, x: b.x, z: b.z, y: b.y1 - 3, box: b }); }
    for (const [k, x, z, t] of M.extra[i] || []) add(k, p.x + x * s, p.z + z * s, t);
    for (const [x, z] of i === 2 ? [[-13, -17], [13, -17], [-16, 1]] : [[-10, -16.5], [14, -13]]) { const X = p.x + x * s, Z = p.z + z * s; if (free(X, Z, 1.6)) { add('tent', X, Z, 0); L.tents.push({ p: i, x: X, z: Z + 2.9 }); } }
    let c = 0;
    for (const row of PAT[M.pats[i]].split(';')) {
      const [l, x, z, t] = row.split(' '), k = th[l][c++ % th[l].length], q = PROPS[k], X = p.x + x * s + R.r(-.5, .5), Z = p.z + z * s + R.r(-.5, .5), big = Math.max(q[0], q[1]);
      if (free(X, Z, big * .8) && outside(X, Z) < 1) add(k, X, Z, +t);
    }
  });
  // a thing to hide behind every few steps along the lanes
  for (let i = 0; i < 3; i++) for (const t of [.32, .5, .68]) { const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len, s = (t === .5 ? -1 : 1) * (isVoid ? 2.3 : 3.6), x = lerp(a[0], b[0], t) + nx * s, z = lerp(a[1], b[1], t) + nz * s, k = R.pick(th.M); if (free(x, z, 1.3)) add(k, x, z, 0); }
  // purple gates between the points: they open when the point before them is taken
  for (let i = 1; i < 3; i++) { const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = clamp((a[2] + (len - a[2] - b[2]) * .5) / len), x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); const g = { i, x, z, y: height(x, z), hx: isVoid ? 9 : 17, shut: 1 }; g.box = { x, z, hx: g.hx, hz: .5, y0: -99, y1: 40, k: 'gate', gate: g }; L.boxes.push(g.box); L.gates.push(g); }
  // pages: off the main line, near the edge
  L.points.forEach((p, i) => { for (let k = 0; k < 60; k++) { const a = R.r(0, 7), r = p.r * R.r(.72, .92), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (free(x, z, 1) && outside(x, z) < -1.2) { L.pages.push({ i, x, z, y: height(x, z) + 1 }); taken.push([x, z, 1]); break; } } });
  // woods and rocks on the slopes
  const scatter = (k, n, lo, hi, s0, s1) => { for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) { const x = R.r(X0 + 6, X0 + NX - 6), z = R.r(Z0 + 6, Z0 + NZ - 6), d = outside(x, z); if (d < lo || d > hi || !free(x, z, 1.4)) continue; const s = R.r(s0, s1), y = height(x, z) - .15; L.props.push({ k, x, y, z, r: R.r(0, 7), s }); if (d < 5) { const q = PROPS[k]; L.boxes.push({ x, z, hx: q[0] * s * .85, hz: q[1] * s * .85, y0: y - 2, y1: y + q[2] * s, k }); } taken.push([x, z, k === 'tree' ? 1.6 : 1.2]); i++; } };
  scatter(th.tree, th.trees, 1.5, 32, .85, 1.6); scatter('rock', th.rocks, .5, 24, .6, 1.7);
  for (let i = 0; i < 9 && !isVoid; i++) { const p = L.points[i % 3], a = R.r(0, 7), x = p.x + Math.cos(a) * p.r * .9, z = p.z + Math.sin(a) * p.r * .9; if (free(x, z, 1.2) && [0, 1, 2].every(k => segD(x, z, P[k], P[k + 1])[0] > 6)) add('sign', x, z, 0); }

  // towers can be climbed: put the ladder on the most open side, and rails (good cover) round the top with a gap in them
  L.ladders = [];
  for (const p of L.props) if (p.k === 'tower') {
    const own = L.boxes.find(b => b.k === 'tower' && b.x === p.x && b.z === p.z), room = q => { let s = 0; for (const d of [2.3, 3.1, 4]) { const x = p.x + Math.sin(q) * d, z = p.z + Math.cos(q) * d; if (outside(x, z) < 2.4 && Math.abs(height(x, z) - p.y) < 1.8 && L.boxes.every(b => b === own || Math.abs(x - b.x) > b.hx + .35 || Math.abs(z - b.z) > b.hz + .35)) s++; else if (d < 3) return -9; } return s - .3 * Math.hypot(p.x + Math.sin(q) * 4 - L.start.x, p.z + Math.cos(q) * 4 - L.start.z) / 100; };
    let q = 0, best = -99; for (let i = 0; i < 4; i++) { const v = room(i * Math.PI / 2); if (v > best) { best = v; q = i; } } p.r = q * Math.PI / 2; const nx = [0, 1, 0, -1][q], nz = [1, 0, -1, 0][q], top = p.y + 5.1;
    if (best > 0) L.ladders.push({ x: p.x + nx * 1.74, z: p.z + nz * 1.74, nx, nz, y0: p.y, y1: top });
    const rail = (x, z, hx, hz) => L.boxes.push({ x: p.x + x, z: p.z + z, hx, hz, y0: top, y1: top + .85, k: 'rail' });
    for (let i = 0; i < 4; i++) { const ax = [0, 1, 0, -1][i] * 1.62, az = [1, 0, -1, 0][i] * 1.62, along = i % 2 ? [.07, 1.7] : [1.7, .07]; if (i !== q) rail(ax, az, ...along); else for (const s of [-1, 1]) i % 2 ? rail(ax, s * 1.16, .07, .52) : rail(s * 1.16, az, .52, .07); }
  }

  // ---- fast look-ups ----
  const cells = Array.from({ length: CW * CH }, () => []);
  for (const b of L.boxes) for (let j = Math.max(0, Math.floor((b.z - b.hz - Z0) / CELL)); j <= Math.min(CH - 1, Math.floor((b.z + b.hz - Z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((b.x - b.hx - X0) / CELL)); i <= Math.min(CW - 1, Math.floor((b.x + b.hx - X0) / CELL)); i++) cells[j * CW + i].push(b);
  const cell = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= CW || j >= CH ? null : cells[j * CW + i]; };
  L.cell = cell;
  // what you stand on at (x, z) if your feet are at y
  L.floor = (x, z, y, r = .3) => { let h = height(x, z); const c = cell(x, z); if (c) for (const b of c) if (!b.off && b.y1 <= y + .55 && b.y1 > h && Math.abs(x - b.x) < b.hx + r * .6 && Math.abs(z - b.z) < b.hz + r * .6) h = b.y1; return h; };
  // push a round body out of boxes. p: {x, z}, feet at y
  L.push = (p, y, r, tall) => { for (let it = 0; it < 2; it++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if ((i || j) && Math.abs(i) + Math.abs(j) > 2) continue; const c = cell(p.x + i * r * 1.1, p.z + j * r * 1.1); if (!c) continue; for (const b of c) {
    if (b.off || b.y1 <= y + .5 || b.y0 >= y + tall) continue;
    const dx = p.x - b.x, dz = p.z - b.z, qx = clamp(dx, -b.hx, b.hx), qz = clamp(dz, -b.hz, b.hz), ex = dx - qx, ez = dz - qz, d = ex * ex + ez * ez;
    if (d > r * r) continue;
    if (d > 1e-6) { const l = Math.sqrt(d), k = (r - l) / l; p.x += ex * k; p.z += ez * k; } else { const px = b.hx + r - Math.abs(dx), pz = b.hz + r - Math.abs(dz); if (px < pz) p.x += Math.sign(dx || 1) * px; else p.z += Math.sign(dz || 1) * pz; }
    p.hit = b;
  } } };
  // first thing a ray meets: { t, nx, ny, nz, b } (b null for ground), or null
  let stamp = 0;
  const hit = { t: 0, nx: 0, ny: 1, nz: 0, b: null };
  L.ray = (ox, oy, oz, dx, dy, dz, max, skip) => {
    if (!(max > 0) || !(dx * dx + dy * dy + dz * dz > .5)) return null; // a zero-length look sees everything
    stamp++; let best = max, got = false; hit.b = null;
    let i = Math.floor((ox - X0) / CELL), j = Math.floor((oz - Z0) / CELL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(dx) < 1e-9 ? 1e9 : CELL / Math.abs(dx), az = Math.abs(dz) < 1e-9 ? 1e9 : CELL / Math.abs(dz);
    let tx = Math.abs(dx) < 1e-9 ? 1e9 : ((i + (si > 0 ? 1 : 0)) * CELL + X0 - ox) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((j + (sj > 0 ? 1 : 0)) * CELL + Z0 - oz) / dz, t = 0;
    while (t <= best && i >= 0 && j >= 0 && i < CW && j < CH) {
      for (const b of cells[j * CW + i]) {
        if (b.st === stamp || b.off || b === skip) continue; b.st = stamp;
        let a = 0, z = best, n = -1, s = 0;
        const slab = (o, d, lo, hi, axis) => { if (Math.abs(d) < 1e-9) return o >= lo && o <= hi; let u = (lo - o) / d, v = (hi - o) / d, g = -1; if (u > v) { const w = u; u = v; v = w; g = 1; } if (u > a) { a = u; n = axis; s = g; } if (v < z) z = v; return a <= z; };
        if (slab(ox, dx, b.x - b.hx, b.x + b.hx, 0) && slab(oy, dy, b.y0, b.y1, 1) && slab(oz, dz, b.z - b.hz, b.z + b.hz, 2) && a < best && n >= 0) { best = a; got = true; hit.b = b; hit.nx = n === 0 ? s : 0; hit.ny = n === 1 ? s : 0; hit.nz = n === 2 ? s : 0; }
      }
      if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; }
    }
    // ground: walk along and narrow it down
    let pt = 0, py = oy - height(ox, oz);
    for (let s = 1.2; ; s += 1.2) { const q = Math.min(s, best), y = oy + dy * q - height(ox + dx * q, oz + dz * q); if (y < 0) { let lo = pt, hi = q; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (oy + dy * m < height(ox + dx * m, oz + dz * m)) hi = m; else lo = m; } best = hi; got = true; hit.b = null; const x = ox + dx * hi, z = oz + dz * hi, gx = height(x - .5, z) - height(x + .5, z), gz = height(x, z - .5) - height(x, z + .5), l = Math.hypot(gx, 1, gz); hit.nx = gx / l; hit.ny = 1 / l; hit.nz = gz / l; break; } pt = q; py = y; if (q >= best) break; }
    if (!got) return null; hit.t = best; return hit;
  };
  L.sees = (ax, ay, az, bx, by, bz, skip) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return !L.ray(ax, ay, az, dx / l, dy / l, dz / l, l - .4, skip); };

  // ---- walking map: 1 m squares ----
  const walk = new Uint8Array(NX * NZ); // 1 = ground you can stand on
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i + .5, z = Z0 + j + .5; if (outside(x, z) < (isVoid ? -.6 : 2.2) && Math.abs(height(x + .5, z) - height(x - .5, z)) < 1.1 && Math.abs(height(x, z + .5) - height(x, z - .5)) < 1.1) walk[j * NX + i] = 1; }
  const stampBox = (b, v) => { for (let j = Math.floor(b.z - b.hz - .45 - Z0); j <= Math.floor(b.z + b.hz + .45 - Z0); j++) for (let i = Math.floor(b.x - b.hx - .45 - X0); i <= Math.floor(b.x + b.hx + .45 - X0); i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const x = X0 + i + .5, z = Z0 + j + .5; if (Math.abs(x - b.x) < b.hx + .42 && Math.abs(z - b.z) < b.hz + .42 && b.y1 > height(x, z) + .5) { if (v) blocked[j * NX + i]++; else blocked[j * NX + i]--; } } };
  const blocked = new Uint8Array(NX * NZ); for (const b of L.boxes) stampBox(b, 1);
  L.remove = b => { if (b.off) return; b.off = 1; stampBox(b, 0); };
  L.walkable = (x, z) => { const i = Math.floor(x - X0), j = Math.floor(z - Z0); return i >= 0 && j >= 0 && i < NX && j < NZ && walk[j * NX + i] === 1 && blocked[j * NX + i] === 0; };
  const Q = new Int32Array(NX * NZ);
  // steps to (x, z) from everywhere. out: Uint16Array(NX * NZ), 65535 = no way
  L.flow = (x, z, out = new Uint16Array(NX * NZ)) => {
    out.fill(65535); let i = Math.floor(x - X0), j = Math.floor(z - Z0), k = j * NX + i, a = 0, b = 0;
    if (!(k >= 0 && k < out.length)) return out;
    out[k] = 0; Q[b++] = k;
    while (a < b) { const c = Q[a++], d = out[c] + 1, ci = c % NX; for (let q = 0; q < 4; q++) { const n = q === 0 ? c - 1 : q === 1 ? c + 1 : q === 2 ? c - NX : c + NX; if (n < 0 || n >= out.length || (q < 2 && Math.abs(n % NX - ci) > 1) || out[n] <= d || !walk[n] || blocked[n]) continue; out[n] = d; Q[b++] = n; } }
    return out;
  };
  // which way to walk from (x, z): fills o.x, o.z with a unit step, returns the distance left
  L.steer = (f, x, z, o) => {
    const i = Math.floor(x - X0), j = Math.floor(z - Z0), at = (a, b) => a < 0 || b < 0 || a >= NX || b >= NZ ? 65535 : f[b * NX + a]; let best = at(i, j), bx = 0, bz = 0; const here = best;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; if (a && b && (at(i + a, j) === 65535 || at(i, j + b) === 65535)) continue; const v = at(i + a, j + b) + (a && b ? .4 : 0); if (v < best) { best = v; bx = a; bz = b; } }
    if (bx || bz) { const tx = X0 + i + bx + .5 - x, tz = Z0 + j + bz + .5 - z, l = Math.hypot(tx, tz) || 1; o.x = tx / l; o.z = tz / l; } else o.x = o.z = 0;
    return here;
  };
  L.near = (x, z, r) => { for (let k = 0; k < 40; k++) { const a = R() * 7, d = r * Math.sqrt(R()), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (L.walkable(X, Z)) return [X, Z]; } return [x, z]; };
  return L;
}
export const parseWave = s => s.split(' ').flatMap(w => { const [k, n] = w.split('*'); return Array(+n || 1).fill(k); });
