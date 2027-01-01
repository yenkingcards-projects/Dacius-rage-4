// Your squad: three troops from the Yard, each with their own way of fighting and plenty to say. Also Pim, whichever champion you called, and the Echo.
import { T, skin, instanced } from './gfx.js';
import { TROOPS, SQUADS, GUNS } from './data.js';
import { BARKS } from './story.js';
import { S } from './save.js';
import { PEOPLE } from './models.js';
import { sfx } from './audio.js';
import { clamp, damp, turn } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(), O = new T.Object3D(), ST = {}; let M = null;
export const people = () => { if (M) return M; M = {}; const m = skin({ rig: 2 }); for (const k in PEOPLE) M[k] = instanced(PEOPLE[k](), m, k === 'crew' ? 6 : 2, true, true); return M; };
const BALL = { k: 'dunker', d: { ...GUNS.dunker, bounces: 3 }, lv: 1, mag: 0, ammo: 0, crew: 1 };
export class Crew {
  constructor(G) {
    this.G = G; this.m = people(); for (const k in this.m) { this.m[k].count = 0; G.gfx.scene.add(this.m[k]); } this.l = []; this.extra = []; this.bT = 0; this.said = {}; this.wT = 3; const s = G.L.start, at = i => G.L.near(s.x + [-5, 5.5, -7, 7][i], s.z - [5, 7, 9, 3][i], 1.5);
    SQUADS[G.n].filter(k => k !== S.troop).slice(0, 3).forEach((k, i) => this.l.push(this.man(k, ...at(i), i))); if (S.seen.friend) this.l.push(this.man('echo', ...at(3), 3));
    if (G.n >= 1 && G.n < 5) this.pim = { k: 'pim', s: .82, x: s.x + 2, z: s.z + 1, y: G.L.height(s.x, s.z), vx: 0, vz: 0, yaw: 0, ph: 0, amt: 0, at: 0, pitch: 0, side: 1 };
  }
  man(k, x, z, i) { const d = TROOPS[k], hp = d ? d.hp : 90; return { k, i, T: d, x, z, y: this.G.L.height(x, z), vx: 0, vz: 0, yaw: 0, pitch: 0, hp, max: hp, down: 0, ph: rnd(0, 6), amt: 0, at: 0, cd: rnd(0, 1), arms: 0, flash: 0, tT: rnd(0, .4), tg: null, r: .4, burst: 0, spot: null, sT: 0, s: d && d.big ? 1.14 : 1, mend: rnd(2, 5), heal(n) { this.hp = Math.min(this.max, this.hp + n); } }; }
  // say something in a bubble. ev picks the lines (BARKS in story.js), c who; now = do not wait your turn
  bark(ev, c, now) { const G = this.G; if (!now && (G.t < this.bT || G.t < (this.said[ev] || 0))) return; c = c || this.up()[Math.random() * this.up().length | 0]; if (!c || !c.k) return; const l = (BARKS[c.k] || {})[ev] || BARKS.any[ev]; if (!l) return; const i = Math.random() * l.length | 0, s = l[l.length > 1 && l[i] === this.lastS ? (i + 1) % l.length : i]; this.lastS = s; this.bT = G.t + 3.2; this.said[ev] = G.t + 9; G.hud.bubble(c, s); }
  up() { return this.l.filter(c => !(c.down > 0)); }
  // everybody, one after the other
  all(ev, gap = .9, at = .3) { this.up().slice(0, 3).forEach((c, i) => this.G.later(at + i * gap, () => { if (!(c.down > 0)) this.bark(ev, c, 1); })); }
  hurt(c, n) { if (c.down > 0 || n <= 0) return; c.hp -= n * .6; c.flash = .7; if (c.hp <= 0) { c.down = rnd(7, 10); sfx('down', { x: c.x, z: c.z }); this.bark('down', c, 1); } }
  seek(c, range) { const G = this.G; let b = null, bs = range; for (const f of G.foes.l) { if (f.side || f.hp <= 0 || f.born > 0 || f.suck) continue; const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < bs && G.L.sees(c.x, c.y + 1.5, c.z, f.x, f.y + f.d.eye * .7, f.z)) { bs = d; b = f; } } if (!b) for (const t of G.turrets.l) { if (t.side || t.hp <= 0 || t.p > G.point) continue; const d = Math.hypot(t.x - c.x, t.z - c.z) + 6; if (d < bs && G.L.sees(c.x, c.y + 1.5, c.z, t.x, t.y + t.d.h, t.z, t.box)) { bs = d; b = t; } } c.tg = b; }
  walk(c, tx, tz, sp, dt, face) { const G = this.G, L = G.L, dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz); let mx = 0, mz = 0; if (d > .8) { if (L.sees(c.x, c.y + .7, c.z, tx, L.height(tx, tz) + .7, tz)) { mx = dx / d; mz = dz / d; } else { const w = L.steer(G.foes.ff, c.x, c.z, ST); if (w < 65535) { mx = ST.x; mz = ST.z; } } } const k = d > .8 ? Math.min(1, d / 2) : 0; c.vx = damp(c.vx, mx * sp * k, 8, dt); c.vz = damp(c.vz, mz * sp * k, 8, dt); const ox = c.x, oz = c.z; c.x += c.vx * dt; c.z += c.vz * dt; L.push(c, c.y, .4, 1.6); if (L.isVoid && !L.walkable(c.x, c.z) && L.outside(c.x, c.z) > .3) { c.x = ox; c.z = oz; } const v = Math.hypot(c.x - ox, c.z - oz) / dt; c.amt = damp(c.amt, clamp(v / 4), 8, dt); c.ph += dt * v * 1.9; c.y = damp(c.y, L.floor(c.x, c.z, c.y, .4), 14, dt); if (!face && v > .5) c.yaw = turn(c.yaw, Math.atan2(-mx, -mz), 7 * dt); return d; }
  // how each of them fights
  act(c, t, dt, k) {
    const G = this.G, a = c.T ? c.T.act : 'echo', ds = Math.hypot(t.x - c.x, t.z - c.z), ty = t.y + (t.d.h || t.d.eye * .7); c.cd -= dt;
    if (a === 'snipe' && c.cd < .55 && c.cd > 0) { const w = [c.x - Math.sin(c.yaw) * 1.2, c.y + 1.3, c.z - Math.cos(c.yaw) * 1.2]; G.fx.streak(...w, t.x, ty, t.z, '#ff5a6a', .012, .02); }
    if (c.cd > 0) return;
    if (a === 'burst' || a === 'medic') { if (!c.burst) c.burst = a === 'medic' ? 3 : 5; c.burst--; c.cd = c.burst ? .12 : rnd(.9, 1.6); this.gun(c, t, 6 * k, a === 'medic' ? '#9aff7a' : '#ff7ac8', .1); }
    else if (a === 'snipe') { c.cd = rnd(2.3, 3); c.at = 3; this.gun(c, t, 48 * k, '#ff5a6a', .02); sfx('catseye', { x: c.x, z: c.z, v: .5 }); }
    else if (a === 'ball') { c.cd = rnd(1.7, 2.4); c.at = 2.4; const x = c.x - Math.sin(c.yaw) * .9, z = c.z - Math.cos(c.yaw) * .9, y = c.y + 1.7, tt = Math.max(.2, ds / 21); G.guns.b.push({ k: 'ball', x, y, z, vx: (t.x + (t.vx || 0) * tt - x) / tt, vy: (ty - y) / tt + 7.5 * G.grav * tt, vz: (t.z + (t.vz || 0) * tt - z) / tt, g: 15, life: 4, dmg: 26 * k, n: 3, mul: 1, lv: 1, gun: BALL, rx: 0, hit: new Set(), t: 0 }); sfx('dunker', { x: c.x, z: c.z, v: .6 }); }
    else if (a === 'lob') { c.cd = rnd(2.2, 3); c.at = 2.4; G.lob({ x: c.x, y: c.y + 1.7, z: c.z }, { x: t.x + (t.vx || 0) * .7, z: t.z + (t.vz || 0) * .7, y: t.y }, 34 * k, 3, Math.max(.7, ds / 20), 'balloon', 2); sfx('toss', { x: c.x, z: c.z }); }
    else if (a === 'punch') { if (ds > 2.5) { c.cd = .1; return; } c.cd = .8; c.at = 4; sfx('thud', { x: c.x, z: c.z }); G.fx.put((c.x + t.x) / 2, c.y + 1.2, (c.z + t.z) / 2, { k: 4, c: '#ffd04a', s: .4, s1: 1.5, life: .18, hot: 1.6 }); if (t.back) G.turrets.hurt(t, 46 * k, { x: t.x, y: ty, z: t.z, soft: 1 }); else G.foes.hurt(t, 46 * k, { x: t.x, y: ty, z: t.z, vx: t.x - c.x, vz: t.z - c.z, shove: 10 }); }
    else { const p = G.p; c.cd = .16; if (p.idle(.25)) this.gun(c, t, 9 * k, '#c07aff', .03); } // the Echo shoots when you do
    if (t.hp <= 0 && Math.random() < .5) this.bark('kill', c);
  }
  update(dt) {
    const G = this.G, p = G.p, L = G.L, k = (1 + p.up.crew), hurtOne = () => { let b = p.hp < p.max * .7 && !p.dead && p.calm < 9 ? p : null; if (!b) for (const m of this.l) if (!(m.down > 0) && m.hp < m.max * .6) b = m; return b; };
    for (const c of this.l) {
      c.flash = Math.max(0, c.flash - dt * 5); c.at = Math.max(0, c.at - dt * 8); if (c.down > 0) { const by = Math.hypot(p.x - c.x, p.z - c.z) < 2.2 && !p.dead; c.down -= dt * (by ? 6 : S.troop === 'medic' ? 1.8 : 1); c.amt = 0; if (c.down <= 0) { c.hp = c.max; sfx('heal', { x: c.x, z: c.z }); this.bark(by ? 'thanks' : 'up', c, 1); } continue; }
      if (S.troop === 'medic') c.heal(5 * dt); const act = c.T ? c.T.act : 'echo', reach = c.T ? c.T.range : 40;
      c.tT -= dt; if (c.tT <= 0) { c.tT = rnd(.35, .6); this.seek(c, Math.max(reach, 22)); } c.sT -= dt; const far = Math.hypot(p.x - c.x, p.z - c.z); if (far > 45 || L.isVoid && far > 26) { const s = L.near(p.x + Math.sin(p.yaw) * 7, p.z + Math.cos(p.yaw) * 7, 4); c.x = s[0]; c.z = s[1]; c.y = L.height(c.x, c.z); }
      if (c.sT <= 0 || !c.spot) { c.sT = rnd(1.6, 3.2); const i = Math.min(c.i, 2), a = p.yaw + (i - 1) * .9 + (i === 1 ? Math.PI : 0), r = i === 1 ? 5 : 6; let x = p.x - Math.sin(a) * r * (i === 1 ? 1 : .6) + Math.cos(p.yaw) * (i - 1) * 4, z = p.z - Math.cos(a) * r * (i === 1 ? 1 : .6) - Math.sin(p.yaw) * (i - 1) * 4; if (!L.walkable(x, z)) [x, z] = L.near(p.x, p.z, 6); c.spot = [x, z]; }
      const t = c.tg && c.tg.hp > 0 ? c.tg : null, sp = c.T ? c.T.spd : 5; let to = c.spot; if (t && act === 'punch' && far < 15) to = [t.x, t.z];
      this.walk(c, to[0], to[1], far > 14 ? 7.5 : sp, dt, !!t); if (t) { c.yaw = turn(c.yaw, Math.atan2(c.x - t.x, c.z - t.z), 8 * dt); c.pitch = damp(c.pitch, Math.atan2(t.y + 1 - c.y - 1.2, Math.hypot(t.x - c.x, t.z - c.z)), 8, dt); if (Math.hypot(t.x - c.x, t.z - c.z) < reach + 4) this.act(c, t, dt, k); } else c.pitch = damp(c.pitch, 0, 4, dt);
      if (act === 'medic') { c.mend -= dt; if (c.mend <= 0) { c.mend = .5; const h = hurtOne(); if (h && Math.hypot(h.x - c.x, h.z - c.z) < 16) { c.mend = 6; h.heal(30); sfx('heal', { x: h.x, z: h.z }); for (let i = 0; i < 9; i++) G.fx.put(c.x + (h.x - c.x) * i / 8, c.y + 1.3 + Math.sin(i / 8 * Math.PI) * 1.4, c.z + (h.z - c.z) * i / 8, { k: 4, c: i % 2 ? '#9aff7a' : '#ff8aa0', s: .2, life: .4 + i * .05, hot: 1.4 }); this.bark('heal', c, 1); } } }
    }
    // small talk that fits the moment
    this.wT -= dt; if (this.wT <= 0 && !G.calm) { this.wT = rnd(6, 11); const T = G.turrets.l.find(t => !t.side && t.hp > 0 && (t.st === 'wind' || t.st === 'fire') && t.tg === p); this.bark(p.hp < 35 && !p.dead ? 'low' : G.turrets.amps.some(a => a.hp > 0 && a.p === G.point && Math.hypot(a.x - p.x, a.z - p.z) < 34) ? 'amp' : T ? 'turret' : G.st === 'hold' ? 'hold' : G.foes.foes > 5 ? 'many' : G.foes.foes ? 'fight' : 'calm'); }
    this.shadow(dt);
    const q = this.pim; if (q && !q.gone) { if (q.up) { q.flap = 1; q.up += dt; q.y += dt * (1 + q.up * q.up * 1.4); q.yaw += dt * 3; q.x = damp(q.x, G.holePos.x, .2, dt); q.z = damp(q.z, G.holePos.z, .2, dt); if (q.y > G.holePos.y - 20) q.gone = 1; } else { q.sT = (q.sT || 0) - dt; if (q.sT <= 0) { q.sT = rnd(1, 2); q.spot = L.near(p.x + Math.sin(p.yaw) * 2.6, p.z + Math.cos(p.yaw) * 2.6, 1.6); } const far = Math.hypot(p.x - q.x, p.z - q.z); if (far > 30) { q.x = q.spot[0]; q.z = q.spot[1]; } this.walk(q, q.spot[0], q.spot[1], far > 6 ? 7.5 : 4, dt); q.ph += dt * 3; } }
    G.foes.extra = [...(q && !q.gone ? [q] : []), ...this.extra]; this.draw();
  }
  gun(c, t, dmg, col, sp) { const G = this.G, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw), x = c.x + fx * 1.3 + rx * .26, y = c.y + 1.25, z = c.z + fz * 1.3 + rz * .26, ty = t.y + (t.d.h || t.d.eye * .7), hit = Math.random() < (sp > .05 ? .7 : .95); c.at = 1; G.fx.put(x, y, z, { c: col, s: .5, s1: .1, life: .05, hot: 2.4 }); G.fx.streak(x, y, z, t.x + (hit ? 0 : rnd(-1, 1)), ty + (hit ? 0 : rnd(-.6, 1)), t.z + (hit ? 0 : rnd(-1, 1)), col, .02, .06); sfx('mini', { x: c.x, z: c.z, v: c.T ? .5 : 1 }); if (hit) { if (t.kx !== undefined && t.back) G.turrets.hurt(t, dmg, { x: t.x, y: ty, z: t.z, soft: 1 }); else G.foes.hurt(t, dmg, { x: t.x, y: ty, z: t.z, vx: t.x - c.x, vz: t.z - c.z, shove: 1 }); } }
  draw() { const n = {}; for (const k in this.m) n[k] = 0; const G = this.G; for (const c of [...this.l, ...(G.champs || []), ...(this.w ? [this.w] : [])]) { const m = this.m[c.k]; if (!m || c.hide) continue; const i = n[c.k]++, A = m.geometry.attributes.iA.array, B = m.geometry.attributes.iB.array, j = i * 4; O.position.set(c.x, c.y + (c.down > 0 ? .25 : 0), c.z); O.rotation.set(c.down > 0 ? Math.PI / 2 : 0, c.yaw, 0, 'YXZ'); O.scale.setScalar(c.s || 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); A[j] = c.ph; A[j + 1] = c.amt; A[j + 2] = c.pitch; A[j + 3] = c.at; B[j] = c.flash || 0; B[j + 1] = B[j + 2] = 0; B[j + 3] = c.arms || 0; } for (const k in this.m) { const m = this.m[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) m.instanceMatrix.needsUpdate = m.geometry.attributes.iA.needsUpdate = m.geometry.attributes.iB.needsUpdate = true; } }
  // the Echo comes to watch. It never fights. Get close, or look for too long, and it is somewhere else
  shadow(dt) {
    const G = this.G, p = G.p, L = G.L, end = G.boss && G.boss.over; let w = this.w; if (S.seen.friend || G.n === 5 && !end) return;
    const poof = () => { G.fx.many(22, w.x, w.y + 1.2, w.z, 3, { c: '#a04aff', s: .7, s1: .1, life: .8, hot: 1.6, up: 1.5 }); sfx('etype', { x: w.x, z: w.z }); this.w = null; };
    if (!w) { this.eT = (this.eT === undefined ? 5 : this.eT) - dt; if (this.eT > 0 || G.st !== 'push' && !end) return; const c = L.points[Math.min(2, G.point)]; let s = null; if (end) s = [p.x - Math.sin(p.yaw) * 7, p.z - Math.cos(p.yaw) * 7]; else for (let i = 0; i < 9 && !s; i++) { const a = rnd(0, 7), q = L.near(c.x + Math.cos(a) * c.r * .8, c.z + Math.sin(a) * c.r * .8, 3), d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d > 17 && d < 46) s = q; } if (!s) { this.eT = 2; return; } w = this.w = { k: 'echo', x: s[0], z: s[1], y: L.height(s[0], s[1]), yaw: 0, ph: 0, amt: 0, at: 0, pitch: 0, s: 1, seen: 0, t: 0 }; if (end) { [[1, '...'], [3.2, '...it stopped...'], [6, '...and I am still here...']].forEach(([t, l]) => G.later(t, () => G.hud.bubble(w, l))); } return; }
    w.t += dt; w.yaw = turn(w.yaw, Math.atan2(w.x - p.x, w.z - p.z), 4 * dt); w.y = L.height(w.x, w.z) + .12 + Math.sin(w.t * 1.6) * .08; w.arms = 0; if (Math.random() < dt * 10) G.fx.put(w.x + rnd(-.4, .4), w.y + rnd(0, .4), w.z + rnd(-.4, .4), { c: '#8a3aff', s: .4, s1: .05, life: 1, v: [0, 1.2, 0], hot: 1.4 }); if (end) return;
    const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz), dot = -(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d; if (dot > .985 && L.sees(p.x, p.y + 1.6, p.z, w.x, w.y + 1.6, w.z)) { w.seen += dt; if (w.seen > .7) G.cue('echo'); } if (d < 11 || w.seen > 3 || w.t > 40 || G.st !== 'push') { poof(); this.eT = rnd(20, 34); }
  }
  dispose() { for (const k in this.m) this.G.gfx.scene.remove(this.m[k]); }
}
