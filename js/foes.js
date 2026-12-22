// The ducks: how they find you, what they do about it, and how they come apart into feathers.
// Every attack is announced: a wind-up you can see, then the hit. All ducks of a kind are one draw.
import { T, skin, instanced } from './gfx.js';
import { DUCKS } from './data.js';
import { DUCK_GEO } from './models.js';
import { sfx } from './audio.js';
import { clamp, damp, turn, wrapA } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(), CAP = { waddler: 40, gunner: 26, honker: 8, drake: 14, tosser: 12, knight: 12, pim: 1, orange: 24 };
let M = null; const O = new T.Object3D(), ST = {};
export const DUCK_C = { waddler: '#f4cf4a', gunner: '#c8ced6', honker: '#fff4dc', drake: '#8d7a62', tosser: '#e8d4a8', knight: '#d8dee8', pim: '#fff6e0', orange: '#ffb04a' };
// one mesh per kind, made once and kept
export function flock() { if (M) return M; M = {}; const m = skin({ rig: 1 }); for (const k in CAP) M[k] = instanced(DUCK_GEO[k](), m, CAP[k], true, true); return M; }

export class Foes {
  constructor(G) { this.G = G; this.l = []; this.m = flock(); for (const k in this.m) { this.m[k].count = 0; G.gfx.scene.add(this.m[k]); } this.fT = 0; this.ff = G.L.flow(G.L.start.x, G.L.start.z); this.tok = 0; this.n = {}; }
  // o: side 1 = yours, fall = comes down from the hole, y
  add(k, x, z, o = {}) {
    const G = this.G, d = DUCKS[k]; if (this.l.filter(f => f.k === k).length >= CAP[k] - 1) return null;
    const f = { k, d, x, z, y: G.L.height(x, z), vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, yaw: rnd(0, 6), hp: d.hp * (o.side ? 1.6 : G.lvl.hp * (G.hpUp || 1)), side: o.side || 0, born: o.fall ? 0 : .8, fall: !!o.fall, ph: rnd(0, 6), amt: 0, at: 0, cd: rnd(.6, 1.6), wind: 0, stun: 0, flash: 0, wet: 0, wetK: 1, vuln: 0, tT: rnd(0, .3), tg: null, see: false, str: Math.random() < .5 ? 1 : -1, burst: 0, mine: o.mine, life: o.life || 0, burn: 0, pitch: 0, stuck: 0 }; f.max = f.hp;
    if (d.fly) f.y += d.fly; if (o.fall) { f.y += rnd(26, 40); f.vy = -4; } else { G.fx.put(x, f.y + .8, z, { c: f.side ? '#ff9a3a' : '#a03cff', s: .4, s1: 3, life: .4, hot: 2 }); sfx('pop', { x, z, v: .5 }); }
    this.l.push(f); return f;
  }
  get foes() { let n = 0; for (const f of this.l) if (!f.side) n++; return n; }
  // returns 'plate' if it bounced off a shield
  hurt(f, n, o = {}) {
    const G = this.G, d = f.d; if (f.hp <= 0 || f.born > 0) return 'air'; let r = true;
    if (f.k === 'knight' && !f.stun && o.vx !== undefined && !o.soft) { const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw), l = Math.hypot(o.vx, o.vz) || 1; if ((o.vx * fx + o.vz * fz) / l < -.35) { n *= d.shield; r = 'plate'; sfx('plate', { x: f.x, z: f.z }); if (o.x) G.fx.hit(o.x, o.y, o.z, fx, .3, fz, '#cfe0ff'); } }
    if (f.wet > 0) n *= f.wetK; if (f.vuln > 0) n *= 2; f.hp -= n; f.flash = Math.max(f.flash, r === 'plate' ? .25 : .75); f.tT = 0; f.awake = 1; if (o.burn) f.burn = 2.5;
    if (o.shove && f.k !== 'honker') { const l = Math.hypot(o.vx, o.vz) || 1, s = o.shove * (r === 'plate' ? .35 : 1) / (d.s * d.s); f.kx = clamp(f.kx + o.vx / l * s, -15, 15); f.kz = clamp(f.kz + o.vz / l * s, -15, 15); if (o.shove > 6 && f.k !== 'knight') { f.stun = Math.max(f.stun, .7); f.wind = 0; } }
    if (r === true && !o.soft && o.x) { G.fx.many(2, o.x, o.y, o.z, 3, { k: 1, c: DUCK_C[f.k], s: .15, st: 1.7, g: -4, drag: 2, life: .8, spin: 5, flo: 1 }); sfx(o.head ? 'head' : 'hit', { x: f.x, z: f.z }); }
    if (f.hp <= 0) this.kill(f, o); return r;
  }
  kill(f, o = {}) {
    const G = this.G, y = f.y + .7 * f.d.s; f.hp = 0; f.gone = 1; G.fx.feathers(f.x, y, f.z, DUCK_C[f.k], f.k === 'honker' ? 30 : 13); sfx('bonk', { x: f.x, z: f.z }); sfx('die', { x: f.x, z: f.z, v: .8 }); if (f.mk) f.mk.off = 1;
    if (f.side) return; G.addRage(f.d.score * (o.rage || 1) * (o.mine ? 1 : .45)); G.gain(f.d.bolts, f.x, y, f.z); G.count.ducks++; G.progT = G.t; G.loot.drop(f.x, y, f.z, f.d.score); if (o.mine && G.p.up.eat) G.p.heal(G.p.up.eat); if (o.mine) { G.hud.mark(o.head ? 'headkill' : 'kill'); G.streak(o.head, f); }
  }
  // who this duck wants
  pick(f) {
    const G = this.G, L = G.L, ey = f.y + f.d.eye; let best = null, bs = 1e9; const c = f.side ? this.l.filter(q => !q.side && q.hp > 0 && q.born <= 0) : [G.p, ...G.crew.l, ...(G.champ ? [G.champ] : []), ...this.l.filter(q => q.side)];
    for (const q of c) { if (q.dead || q.down > 0 || q.hp <= 0) continue; const ds = Math.hypot(q.x - f.x, q.z - f.z) * (q === G.p ? .7 : 1); if (ds < bs) { const see = ds < 46 && L.sees(f.x, ey, f.z, q.x, q.y + (q.chest || 1.2), q.z); const s = ds + (see ? 0 : 14); if (s < bs) { bs = s; best = q; f.see = see; } } }
    f.tg = best;
  }
  update(dt) {
    const G = this.G, L = G.L, p = G.p; this.fT -= dt; if (this.fT <= 0) { this.fT = .4; if (!this.fx || Math.hypot(p.x - this.fx, p.z - this.fz) > 1) { this.fx = p.x; this.fz = p.z; const s = L.walkable(p.x, p.z) ? [p.x, p.z] : this.around(p); if (s) L.flow(s[0], s[1], this.ff); } }
    this.tok = 0; for (const f of this.l) if (!f.side && f.tg === p && (f.wind > 0 || f.burst > 0)) this.tok++;
    for (let i = this.l.length - 1; i >= 0; i--) { const f = this.l[i]; if (f.hp > 0) this.one(f, dt); if (f.gone) this.l.splice(i, 1); }
    // keep them from standing inside each other
    for (let i = 0; i < this.l.length; i++) for (let j = i + 1; j < this.l.length; j++) { const a = this.l[i], b = this.l[j], dx = b.x - a.x, dz = b.z - a.z, m = (a.d.r + b.d.r) * 1.05, q = dx * dx + dz * dz; if (q < m * m && q > 1e-5 && Math.abs(a.y - b.y) < 2) { const l = Math.sqrt(q), k = (m - l) / l * .5 * Math.min(1, dt * 9), w = a.d.s * a.d.s / (a.d.s * a.d.s + b.d.s * b.d.s); a.x -= dx * k * (1 - w) * 2; a.z -= dz * k * (1 - w) * 2; b.x += dx * k * w * 2; b.z += dz * k * w * 2; } }
    this.draw(dt);
  }
  around(p) { const L = this.G.L; for (let r = 1; r < 5; r++) for (let a = 0; a < 6.2; a += .6) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (L.walkable(x, z)) return [x, z]; } return null; }
  one(f, dt) {
    const G = this.G, L = G.L, d = f.d; f.flash = Math.max(0, f.flash - dt * 7); if (f.born > 0) { f.born -= dt; return; } f.wet -= dt; f.vuln -= dt; f.at = Math.max(0, f.at - dt * 3.4);
    if (f.life) { f.life -= dt; if (f.life <= 0) { this.kill(f); return; } }
    if (f.burn > 0) { f.burn -= dt; f.hp -= 16 * dt; if (Math.random() < dt * 12) G.fx.put(f.x + rnd(-.3, .3), f.y + rnd(.3, 1.2), f.z + rnd(-.3, .3), { c: '#ff7a2a', s: .4, s1: .05, life: .35, v: [0, 2, 0], hot: 2 }); if (f.hp <= 0) return this.kill(f, { mine: 1 }); }
    if (f.suck) { f.suck += dt; f.stun = 1; const s = f.suck; f.vy = damp(f.vy, 10 + s * 16, 2, dt); f.y += f.vy * dt; const h = G.holePos; f.x = damp(f.x, h.x, s * .5, dt); f.z = damp(f.z, h.z, s * .5, dt); f.yaw += dt * 9; if (f.y > h.y - 12 || s > 3.4) f.gone = 1; return; }
    const g = L.height(f.x, f.z), fl = d.fly && !f.stun ? g + d.fly + Math.sin(G.t * 1.7 + f.ph) * .7 : L.floor(f.x, f.z, f.y, d.r);
    if (f.fall) { f.vy = Math.max(-16, f.vy - 9 * dt); f.y += f.vy * dt; f.yaw += dt * 5; if (Math.random() < dt * 16) G.fx.put(f.x, f.y + 1, f.z, { c: '#a03cff', s: .8, s1: .1, life: .5, hot: 1.6 }); if (f.y <= fl) { f.y = fl; f.fall = false; f.vy = 0; f.stun = d.fly ? 0 : .5; G.fx.mark(f.x, fl, f.z, 2.4, '#a03cff', .4); sfx('thud', { x: f.x, z: f.z, v: .6 }); } return; }
    if (d.fly) f.y = damp(f.y, fl, f.stun ? 6 : 2.4, dt); else if (f.y > fl + .05) { f.vy -= 17 * G.grav * dt; f.y = Math.max(fl, f.y + f.vy * dt); if (f.y === fl) f.vy = 0; } else { f.y = damp(f.y, fl, 14, dt); f.vy = 0; }
    f.x += f.kx * dt; f.z += f.kz * dt; f.kx = damp(f.kx, 0, 5, dt); f.kz = damp(f.kz, 0, 5, dt);
    let mx = 0, mz = 0, sp = d.spd * (f.wet > 0 ? .5 : 1) * (G.grav < 1 ? 1.06 : 1);
    if (f.stun > 0) { f.stun -= dt; f.wind = 0; f.burst = 0; if (f.mk) { f.mk.off = 1; f.mk = null; } }
    else {
      f.tT -= dt; if (f.tT <= 0 || f.tg && (f.tg.hp <= 0 || f.tg.dead)) { f.tT = rnd(.3, .5); this.pick(f); if (Math.random() < .02) sfx('quack', { x: f.x, z: f.z, v: .7 }); }
      f.cd -= dt; const lure = G.lure && !f.side && f.k !== 'drake' && Math.hypot(G.lure.x - f.x, G.lure.z - f.z) < G.lure.lure ? G.lure : null, t = lure || f.tg;
      if (t) {
        const dx = t.x - f.x, dz = t.z - f.z, ds = Math.hypot(dx, dz) || 1, face = Math.atan2(-dx, -dz), see = lure ? true : f.see;
        const rate = f.k === 'knight' ? 1.7 : f.k === 'honker' ? 2.2 : 7; if (see || ds < 5) f.yaw = turn(f.yaw, face, rate * dt * (f.wind > 0 ? .3 : 1)); f.pitch = damp(f.pitch, clamp(Math.atan2((t.y || 0) + 1.2 - f.y - d.eye, ds), -.7, .7), 6, dt);
        const go = () => { if (lure || (see && ds < 7) || f.side && see || d.fly) { mx = dx / ds; mz = dz / ds; } else { const w = L.steer(this.ff, f.x, f.z, ST); if (w < 65535) { mx = ST.x; mz = ST.z; } else { mx = dx / ds; mz = dz / ds; } if (!see) f.yaw = turn(f.yaw, Math.atan2(-mx, -mz), 6 * dt); } };
        if (lure) { if (ds > 1.1) go(); else { f.at = .6; } sp *= 1.25; }
        else this.act(f, t, ds, see, go, dt, v => { mx = v[0]; mz = v[1]; sp *= v[2] || 1; });
      }
    }
    if (f.wind > 0 && f.k !== 'waddler') sp *= .15;
    if (f.leap > 0) { f.leap -= dt; mx = f.lx; mz = f.lz; sp = 8.5; }
    f.vx = damp(f.vx, mx * sp, 9, dt); f.vz = damp(f.vz, mz * sp, 9, dt); const ox = f.x, oz = f.z; f.x += f.vx * dt; f.z += f.vz * dt; if (!d.fly) { L.push(f, f.y, d.r * .8, d.eye); if (L.isVoid) { if (L.outside(f.x, f.z) > .6 && f.y - L.height(f.x, f.z) < 1) { if (Math.abs(f.kx) + Math.abs(f.kz) > 3) { if (L.outside(f.x, f.z) > 3) { this.kill(f, { mine: 1 }); return; } } else { f.x = ox; f.z = oz; } } } else if (L.outside(f.x, f.z) > 2.4) { f.x = ox; f.z = oz; } }
    const mv = Math.hypot(f.x - ox, f.z - oz) / dt; f.amt = damp(f.amt, clamp(mv / 2.4), 8, dt); f.ph += dt * (4 + mv * 2.3) / d.s;
    if ((mx || mz) && mv < sp * .15) { f.stuck += dt; if (f.stuck > .8) { f.stuck = 0; const a = rnd(0, 7); f.kx += Math.cos(a) * 4; f.kz += Math.sin(a) * 4; } } else f.stuck = 0;
  }
  act(f, t, ds, see, go, dt, mv) {
    const G = this.G, d = f.d, me = t === G.p, dy = (t.y || 0) - f.y, bite = (n, r) => { if (Math.hypot(t.x - f.x, t.z - f.z) < r + (t.r || .4) && Math.abs(t.y - f.y) < 2) G.harm(t, n, f); };
    const strafe = k => { if (Math.random() < dt * .5) f.str *= -1; const a = Math.atan2(t.z - f.z, t.x - f.x) + f.str * 1.5; mv([Math.cos(a) + (t.x - f.x) / ds * k, Math.sin(a) + (t.z - f.z) / ds * k, .55]); };
    switch (f.k) {
      case 'waddler': if (f.wind > 0) { f.wind -= dt; f.at = -.4; if (f.wind <= 0) { f.at = 1; f.leap = .26; f.lx = (t.x - f.x) / ds; f.lz = (t.z - f.z) / ds; f.vy = 2.6; f.y += .06; f.bite = .2; } } else if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) bite(d.dmg, d.range); } else if (ds < 3.1 && see && f.cd <= 0 && dy < 1.6) { f.wind = .38; f.cd = 1 / d.rate + rnd(.2, .7); sfx('quack', { x: f.x, z: f.z }); } else if (ds > 1.5) go(); break;
      case 'gunner': case 'drake': {
        if (f.burst > 0) { f.bt -= dt; if (f.bt <= 0) { f.bt = .13; f.burst--; f.at = .7; G.shoot(f, t, d.shot, d.dmg, f.side, me ? .035 : .05); sfx('pop', { x: f.x, z: f.z }); } } else if (f.wind > 0) { f.wind -= dt; f.glow = 1 - f.wind / .5; if (Math.random() < dt * 20) G.fx.put(f.x - Math.sin(f.yaw) * .9, f.y + d.eye * .75, f.z - Math.cos(f.yaw) * .9, { c: f.side ? '#ff9a3a' : '#e04aff', s: .5, s1: .1, life: .12, hot: 2.4 }); if (f.wind <= 0) { f.burst = d.burst; f.bt = 0; } }
        else if (see && ds < d.range && f.cd <= 0 && (!me || this.tok < 3 + (G.hard || 0))) { f.wind = .5; this.tok += me ? 1 : 0; f.cd = d.rate + rnd(.3, 1.3); }
        if (d.fly) { const k = clamp((ds - 11) / 6, -1, 1); strafe(k * 1.4); f.yaw = turn(f.yaw, Math.atan2(f.x - t.x, f.z - t.z), 5 * dt); } else if (!see || ds > d.keep + 6) go(); else if (f.wind <= 0 && f.burst <= 0) strafe(ds < d.keep * .5 ? -.9 : 0); break; }
      case 'honker': if (f.wind > 0) { f.wind -= dt; f.at = -(1 - f.wind / d.wind) * 1.2; if (f.wind <= 0) { f.at = 1.4; f.mk = null; sfx('honk', { x: f.x, z: f.z }); const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); for (let i = 1; i < 5; i++) G.fx.put(f.x + fx * i * 1.7, f.y + 1.6, f.z + fz * i * 1.7, { c: '#c07aff', s: 1, s1: 2 + i, life: .16 + i * .06, a: .5, hot: 1.4 }); for (const q of f.side ? this.l.filter(q => !q.side) : [G.p, ...G.crew.l, ...this.l.filter(q => q.side)]) { const x = q.x - f.x, z = q.z - f.z, l = Math.hypot(x, z) || 1; if (l < d.range && (x * fx + z * fz) / l > .62 && Math.abs(q.y - f.y) < 3 && G.L.sees(f.x, f.y + 1.6, f.z, q.x, q.y + 1.1, q.z)) { G.harm(q, d.dmg, f); if (q === G.p && G.p.dashT <= 0) { q.vx += x / l * 13; q.vz += z / l * 13; q.vy = 4; q.ground = false; } } } } }
        else if (ds < d.range * .8 && see && f.cd <= 0) { f.wind = d.wind; f.cd = d.rate; sfx('inhale', { x: f.x, z: f.z }); const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); f.mk = G.fx.mark(f.x + fx * 4.4, f.y + .1, f.z + fz * 4.4, 4.2, '#c05aff', d.wind, 1); } else if (ds > 3) go(); break;
      case 'tosser': if (f.wind > 0) { f.wind -= dt; f.at = -1; if (f.wind <= 0) { f.at = 1; G.lob(f, t, d.dmg, d.splash, 1.35, 'loaf', f.side); sfx('toss', { x: f.x, z: f.z }); } } else if (see && ds < d.range && f.cd <= 0) { f.wind = .55; f.cd = d.rate + rnd(0, 1.2); } if (!see || ds > d.keep + 7) go(); else if (ds < 8) mv([(f.x - t.x) / ds, (f.z - t.z) / ds, 1]); else strafe(0); break;
      case 'knight': if (f.wind > 0) { f.wind -= dt; f.at = -1; if (f.wind <= 0) { f.at = 1.3; bite(d.dmg, d.range + .4); sfx('plate', { x: f.x, z: f.z }); if (me && ds < 3 && G.p.dashT <= 0) { G.p.vx += (t.x - f.x) / ds * 7; G.p.vz += (t.z - f.z) / ds * 7; } } } else if (ds < d.range + .3 && see && f.cd <= 0) { f.wind = .55; f.cd = d.rate; } else if (ds > 1.7) go(); break;
    }
  }
  // nearest thing a ray meets: body, or head
  touch(ox, oy, oz, dx, dy, dz, max, pad, out) {
    const sp = (cx, cy, cz, r) => { const lx = cx - ox, ly = cy - oy, lz = cz - oz, b = lx * dx + ly * dy + lz * dz; if (b < -r || b > max + r) return -1; const q = lx * lx + ly * ly + lz * lz - b * b; if (q > r * r) return -1; return Math.max(0, b - Math.sqrt(r * r - q)); };
    for (const f of this.l) { if (f.side || f.hp <= 0 || f.born > 0 || f.suck) continue; const s = f.d.s, h = sp(f.x - Math.sin(f.yaw) * .24 * s, f.y + f.d.eye, f.z - Math.cos(f.yaw) * .24 * s, .33 * s + pad), b = sp(f.x, f.y + .62 * s, f.z, .52 * s + pad); if (h < 0 && b < 0) continue; const head = h >= 0 && (b < 0 || h < b + .25), t = head ? h : b; if (t <= max) out.push({ t, f, head, x: ox + dx * t, y: oy + dy * t, z: oz + dz * t }); }
  }
  draw(dt) {
    const n = {}; for (const k in this.m) n[k] = 0; const e = this.extra || [];
    for (const f of [...this.l, ...e]) { const m = this.m[f.k], i = n[f.k]++; if (i >= CAP[f.k]) continue; const s = f.d ? f.d.s : f.s || .9; O.position.set(f.x, f.y, f.z); O.rotation.set(0, f.yaw, f.fall ? f.yaw * .7 : 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const A = m.geometry.attributes.iA.array, B = m.geometry.attributes.iB.array, j = i * 4; A[j] = f.ph; A[j + 1] = f.amt; A[j + 2] = f.pitch || 0; A[j + 3] = f.at || 0; B[j] = f.born > 0 ? -f.born / .8 : f.flash || 0; B[j + 1] = f.stun > 0 || f.sit ? Math.min(1, (f.stun || 1) * 4) : 0; B[j + 2] = f.side ? 1 : 0; B[j + 3] = f.d && f.d.fly || f.fall || f.flap ? 1 : 0; }
    for (const k in this.m) { const m = this.m[k]; m.count = Math.min(n[k], CAP[k]); m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iA.needsUpdate = m.geometry.attributes.iB.needsUpdate = true; } }
  }
  dispose() { for (const k in this.m) this.G.gfx.scene.remove(this.m[k]); }
}
