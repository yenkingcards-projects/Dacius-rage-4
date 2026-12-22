// One run at an outpost: A, B, the flag, then the sky opens. Holds the rules everything else shares.
import { T, U, SKY } from './gfx.js';
import { LEVELS, RAGE_FULL, CHAMPS } from './data.js';
import { TALES, PAGES } from './story.js';
import { parseWave } from './layout.js';
import { Fx } from './fx.js';
import { Player } from './player.js';
import { Guns } from './guns.js';
import { Foes } from './foes.js';
import { Turrets } from './turrets.js';
import { Crew } from './crew.js';
import { Champs } from './champs.js';
import { Cuckoo } from './boss.js';
import { S, persist } from './save.js';
import { I, took, buzz } from './input.js';
import { sfx, music, listen, stopMusic } from './audio.js';
import { clamp, damp, lerp, smooth, wrapA } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random();
const BLACK = new T.Color('#05010c');

export class Game {
  // o: { n, L, world, look, kit, champ, level, hud, onWin, onLose, onPause, fx }
  constructor(gfx, o) {
    Object.assign(this, { gfx, L: o.L, world: o.world, look: o.look, hud: o.hud, n: o.n, o, t: 0, lvl: LEVELS[o.level || 'mid'], hard: o.level === 'hard' ? 1 : 0, champId: o.champ, champ: null, dmgUp: 1, grav: 1, lift: 0, slow: 0, rage: 0, bolts: 0, point: 0, marks: [], lure: null, over: false, calm: false, count: { ducks: 0, turrets: 0, down: 0, best: 0 }, reveal: 0, cues: {}, q: [], tries: {}, cap: 0, waves: 0, wT: 0, st: 'push', hole: 0, holePos: new T.Vector3(0, 80, 0), pages: [], quiet: 0, combo: 0, comboT: 0, heat: 0, allin: 0 });
    this.fx = new Fx(gfx); this.foes = new Foes(this); this.turrets = new Turrets(this); this.crew = new Crew(this); this.champs2 = new Champs(this); this.shots = { l: [] }; this.guns = new Guns(this); this.p = new Player(this, o.kit); this.save();
    U.uHole.value.set(0, 80, 0, 0); SKY.uHs.value = SKY.uCrack.value = 0; const F = gfx.F; F.uRage.value = F.uHurt.value = F.uCA.value = F.uFade.value = 0; F.uLens.value.w = 0; F.uFC.value.copy(BLACK);
    if (o.at) this.skip(o.at); music(1, this.n); this.later(1.6, () => this.cue('start')); this.obj();
  }
  later(s, f) { this.q.push({ t: this.t + s, f }); }
  // ---- radio: each line plays once ----
  cue(k, force) { if (this.cues[k] && !force || this.cues[k] === 2) return; const l = TALES[this.n].radio.filter(r => r[0] === k); if (!l.length) return; this.cues[k] = 2; l.forEach(r => this.hud.radio(r[1], r[2])); }
  addRage(n) { if (this.champ || this.allin) return; const was = this.rage; this.rage = Math.min(RAGE_FULL, this.rage + n * (this.p.g.k === 'catseye' ? 1.1 : 1)); if (was < RAGE_FULL && this.rage >= RAGE_FULL) { this.cue('rage'); sfx('full'); this.hud.full(1); buzz(30); } }
  gain(n, x, y, z) { this.bolts += n; for (let i = 0; i < Math.min(4, n); i++) this.fx.put(x, y, z, { k: 4, c: '#ffd04a', s: .16, life: .7, v: [(this.p.x - x) * 1.3 + rnd(-2, 2), 3 + rnd(0, 2), (this.p.z - z) * 1.3 + rnd(-2, 2)], g: -5, spin: 6, hot: 1.6 }); }
  streak(head, f) { this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3; this.count.best = Math.max(this.count.best, this.combo); sfx('ding', { v: .5 }); if (this.combo >= 3) this.hud.combo(this.combo); void head; void f; }
  noise() { this.heat = 4; }
  // ---- damage from them ----
  harm(q, n, by) { if (q === this.p) this.p.damage(n, by && by.x, by && by.z); else if (q.k && q.heal) { if (q.id) return; this.crew.hurt(q, n); } else if (q.d) this.foes.hurt(q, n * (q.side ? .7 : 1), { x: q.x, y: q.y + 1, z: q.z, vx: by ? q.x - by.x : 0, vz: by ? q.z - by.z : 0, shove: 2 }); }
  // side: 0 theirs, 1 yours, 2 a turret or duck of yours
  shot(s) { if (this.shots.l.length > 150) this.shots.l.shift(); s.g = s.g || 0; this.shots.l.push(s); }
  shoot(f, t, v, dmg, side, sp) { const y0 = f.y + f.d.eye * .72, x0 = f.x - Math.sin(f.yaw) * .9, z0 = f.z - Math.cos(f.yaw) * .9, dx = t.x - x0, dy = t.y + (t.d ? t.d.eye * .6 : 1.2) - y0, dz = t.z - z0, l = Math.hypot(dx, dy, dz) || 1; this.shot({ k: 'pea', x: x0, y: y0, z: z0, vx: (dx / l + rnd(-sp, sp)) * v, vy: (dy / l + rnd(-sp, sp)) * v, vz: (dz / l + rnd(-sp, sp)) * v, dmg: dmg * (side ? 2.6 : 1), side: side ? 2 : 0, life: 2, c: side ? '#ffb04a' : '#e05aff', by: f }); }
  // an arc that lands on a ring you can see
  lob(a, b, dmg, r, tm, k, side) { const y = this.L.height(b.x, b.z), g = 12, x0 = a.x, y0 = a.y + (a.d ? 1.6 : 0), z0 = a.z; this.shot({ k, x: x0, y: y0, z: z0, vx: (b.x - x0) / tm, vz: (b.z - z0) / tm, vy: (y - y0) / tm + .5 * g * tm, g, dmg, side: side ? 2 : 0, life: tm + .4, splash: r, by: a, lob: 1 }); if (!side) this.fx.mark(b.x, y, b.z, r, k === 'loaf' ? '#ffb03a' : '#ff4a4a', tm, 1); if (k === 'rocket') this.later(tm - .7, () => sfx('whistle', { x: b.x, z: b.z })); }
  runShots(dt) {
    const L = this.L, p = this.p;
    for (let i = this.shots.l.length - 1; i >= 0; i--) {
      const s = this.shots.l[i]; s.life -= dt; s.vy -= s.g * dt; const v = Math.hypot(s.vx, s.vy, s.vz), go = v * dt; if (s.life <= 0 || go < 1e-6) { this.shots.l.splice(i, 1); continue; } const dx = s.vx / v, dy = s.vy / v, dz = s.vz / v; let dead = false;
      const seg = (x, y, z, r) => { const lx = x - s.x, ly = y - s.y, lz = z - s.z, b = clamp(lx * dx + ly * dy + lz * dz, 0, go); return Math.hypot(lx - dx * b, ly - dy * b, lz - dz * b) < r; };
      if (!s.lob) {
        if (!s.side) { if (!p.dead && (seg(p.x, p.y + .6, p.z, .46) || seg(p.x, p.y + 1.35, p.z, .44))) { if (p.dashT <= 0) { p.damage(s.dmg, s.by ? s.by.x : s.x - s.vx, s.by ? s.by.z : s.z - s.vz); if (s.k === 'goo') { p.slow = 1.4; this.hud.goo(); this.cue('paint'); } dead = true; } } else for (const c of this.crew.l) if (!(c.down > 0) && seg(c.x, c.y + 1, c.z, .55)) { this.crew.hurt(c, s.dmg); dead = true; break; } if (!dead) for (const f of this.foes.l) if (f.side && seg(f.x, f.y + .7, f.z, f.d.r + .1)) { this.foes.hurt(f, s.dmg, { soft: 1 }); dead = true; break; } }
        else for (const f of this.foes.l) if (!f.side && f.hp > 0 && f.born <= 0 && seg(f.x, f.y + .7 * f.d.s, f.z, f.d.r + .15)) { this.foes.hurt(f, s.dmg, { x: f.x, y: f.y + 1, z: f.z, vx: s.vx, vz: s.vz, shove: 1.4, mine: s.side === 1 }); dead = true; break; }
      }
      if (!dead) { const w = L.ray(s.x, s.y, s.z, dx, dy, dz, go, s.by && s.by.box); if (w && (!s.lob || s.vy < 0)) { const x = s.x + dx * w.t, y = s.y + dy * w.t, z = s.z + dz * w.t; dead = true; if (s.splash) { this.pop(x, y, z, s); } else if (s.k === 'goo') this.fx.put(x + w.nx * .1, y + w.ny * .1, z + w.nz * .1, { k: 6, c: s.c, s: .35, s1: .6, life: 1.2 }); else if (Math.random() < .6) this.fx.hit(x, y, z, w.nx, w.ny, w.nz, s.c); if (Math.hypot(x - p.x, z - p.z) < 2) this.heat = 4; } }
      if (!dead) { const ox = s.x, oy = s.y, oz = s.z; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.k === 'goo') this.fx.put(s.x, s.y, s.z, { k: 6, c: s.c, s: .2, s1: .3, life: .07 }); else if (s.k === 'rocket') { this.fx.put(s.x, s.y, s.z, { k: 3, c: '#c8b8b0', s: .3, s1: .9, life: .7, a: .6 }); this.fx.put(s.x, s.y, s.z, { c: '#ff9a3a', s: .7, s1: .1, life: .1, hot: 2.4 }); } else if (s.k === 'loaf') this.fx.put(s.x, s.y, s.z, { k: 5, c: '#d99a4a', s: .08, life: .4, g: -6 }); else this.fx.streak(ox - s.vx * .012, oy - s.vy * .012, oz - s.vz * .012, s.x, s.y, s.z, s.c || '#fff', s.k === 'pea' ? .1 : .055, .001); }
      if (dead) this.shots.l.splice(this.shots.l.indexOf(s), 1);
    }
  }
  pop(x, y, z, s) { this.fx.boom(x, y + .3, z, s.splash * .8, s.k === 'loaf' ? '#ffb03a' : '#ff5a4a', .8); if (s.k === 'rocket') this.fx.many(12, x, y + .5, z, 9, { k: 2, c: ['#ff5a8a', '#5ad8ff', '#ffd04a', '#7dff9a'][Math.random() * 4 | 0], s: .14, st: 3, g: -6, life: .7, hot: 3 }); sfx('boom', { x, z, v: .8 }); const p = this.p, near = q => Math.hypot(q.x - x, q.z - z) < s.splash + .3 && Math.abs(q.y - y) < 3; if (s.side) { for (const f of this.foes.l) if (!f.side && near(f)) this.foes.hurt(f, s.dmg, { x: f.x, y: f.y + 1, z: f.z, vx: f.x - x, vz: f.z - z, shove: 5 }); } else { if (near(p)) p.damage(s.dmg * (1 - Math.hypot(p.x - x, p.z - z) / (s.splash + .3) * .5), x, z); for (const c of this.crew.l) if (near(c)) this.crew.hurt(c, s.dmg); for (const f of this.foes.l) if (f.side && near(f)) this.foes.hurt(f, s.dmg, { soft: 1 }); } const d = Math.hypot(p.x - x, p.z - z); if (d < 14) p.shake = Math.min(1, p.shake + (1 - d / 14) * .5); }
  // your explosions. c null = the caller draws its own
  blast(x, y, z, r, dmg, mine, c = '#ff9a3a') { if (c) { this.fx.boom(x, y, z, r * .8, c, 1.2); sfx('boom', { x, z }); const d = Math.hypot(this.p.x - x, this.p.z - z); if (d < 16) this.p.shake = Math.min(1, this.p.shake + (1 - d / 16) * .5); } for (const f of [...this.foes.l]) { if (f.side) continue; const d = Math.hypot(f.x - x, (f.y + .7 - y) * .8, f.z - z); if (d < r + f.d.r) this.foes.hurt(f, dmg * (1 - d / (r + f.d.r) * .5), { x: f.x, y: f.y + .8, z: f.z, vx: f.x - x, vz: f.z - z, shove: 9, mine }); } for (const t of this.turrets.l) if (!t.side && Math.hypot(t.x - x, t.z - z) < r + .8) this.turrets.hurt(t, dmg, { x: t.x, y: t.y + t.d.h, z: t.z, mine }); this.turrets.amps.forEach((a, i) => { if (a.hp > 0 && Math.hypot(a.x - x, a.z - z) < r + 1.4) this.turrets.hitAmp(i, dmg, a.x, a.y + 1.5, a.z); }); for (const m of this.marks) if (m.live() && Math.hypot(m.x - x, m.y - y, m.z - z) < r + m.r) m.hit(dmg); }
  barrel(b) { if (b.off) return; this.L.remove(b); if (this.world.hide) this.world.hide(b); this.blast(b.x, b.y1 - .5, b.z, 5.5, 190, 1, '#ff8a2a'); this.fx.many(8, b.x, b.y1, b.z, 8, { k: 5, c: '#8a5a30', s: .2, g: -13, life: 1, up: 5, spin: 9 }); }
  touch(ox, oy, oz, dx, dy, dz, max, pad = 0) { const o = []; this.foes.touch(ox, oy, oz, dx, dy, dz, max, pad, o); this.turrets.touch(ox, oy, oz, dx, dy, dz, max, pad, o); for (const m of this.marks) if (m.live()) { const lx = m.x - ox, ly = m.y - oy, lz = m.z - oz, b = lx * dx + ly * dy + lz * dz, q = lx * lx + ly * ly + lz * lz - b * b, r = m.r + pad; if (b > 0 && b < max + r && q < r * r) { const t = b - Math.sqrt(r * r - q); o.push({ t, m, x: ox + dx * t, y: oy + dy * t, z: oz + dz * t }); } } return o.sort((a, b) => a.t - b.t); }
  // ---- sending ducks ----
  pts(w, fall, c = this.L.points[Math.min(2, this.point)]) { const L = this.L, tents = L.tents.filter(t => t.p === c.i); let list = parseWave(w); const k = this.lvl.n; list = list.flatMap(x => { const n = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); return Array(n).fill(x); }); list.forEach((x, i) => this.later(i * (fall ? .28 : .34), () => { if (this.over) return; let a; if (fall) a = L.near(c.x, c.z, c.r * .75); else { const t = tents[i % Math.max(1, tents.length)] || { x: c.x, z: c.z - c.r * .6 }; a = L.near(t.x, t.z, 2.2); } this.foes.add(x, a[0], a[1], { fall }); })); this.due = this.t + list.length * .34 + 1; }
  save() { const p = this.p; this.cp = { x: p.x, z: p.z, point: this.point, st: this.st, bolts: this.bolts }; }
  obj() { const h = this.hud, N = ['A', 'B', 'C']; if (this.boss) h.goal(this.boss.st === 'jam' || this.boss.st === 'cuckoo' ? 'Hit the bird' : 'Break the two weights'); else if (this.st === 'push') h.goal(this.n === 5 ? 'Light window ' + N[this.point] : this.point === 2 ? 'Take the flag' : 'Take point ' + N[this.point]); else if (this.st === 'hold') h.goal('Hold the flag'); else if (this.st === 'anchor') h.goal('Break the anchors'); else if (this.st === 'jump') h.goal('Jump in after Pim'); }
  skip(k) { for (let i = 0; i < Math.min(k, 2); i++) { this.world.setCap(i, 1, 1); this.turrets.flip(i); this.world.openGate ? this.world.openGate(i) : this.L.remove(this.L.gates[i].box); } this.point = Math.min(k, 2); const c = this.L.points[this.point], a = this.L.near(c.x, c.z + c.r - 2, 3); this.p.x = a[0]; this.p.z = a[1]; this.p.y = this.L.height(...a); this.save(); if (k > 2) { if (this.n === 5) this.bossGo(); else this.sky(); } }
  // ---- the script of a push ----
  push(dt) {
    const L = this.L, p = this.p, c = L.points[this.point], d = Math.hypot(p.x - c.x, p.z - c.z), W = L.map.waves[this.point]; const live = this.foes.foes;
    if (this.waves === 0 && d < c.r + 15) { this.waves = 1; this.pts((this.tries[this.point] || 0) > 2 ? 'waddler*3' : W[0]); music(2); this.hud.banner(this.n === 5 ? 'WINDOW ' + c.name : this.point === 2 ? 'THE FLAG' : 'POINT ' + c.name, ''); this.quiet = 0; }
    if (this.waves === 1 && this.t > this.due && (live <= 2 || this.cap > .4)) { this.waves = 2; this.pts(W[1]); this.wT = 0; }
    if (this.waves === 2 && this.t > this.due && live <= 1 && !this.more) { this.wT += dt; if (this.wT > 16) { this.wT = 0; this.pts('waddler*3 gunner*1'); } }
    const inside = d < c.zone && !p.dead, bad = this.foes.l.some(f => !f.side && f.hp > 0 && !(f.stun > 0) && Math.hypot(f.x - c.x, f.z - c.z) < c.zone); const help = this.crew.l.filter(m => !(m.down > 0) && Math.hypot(m.x - c.x, m.z - c.z) < c.zone + 2).length;
    if (inside && !bad) { const was = Math.floor(this.cap * 8); this.cap = Math.min(1, this.cap + dt / 7.5 * (1 + help * .2)); if (Math.floor(this.cap * 8) !== was) sfx('tick'); } else if (!inside) this.cap = Math.max(0, this.cap - dt * .05); this.hud.cap(this.point, this.cap, inside ? bad ? 'Ducks on the point' : 'Taking it' : ''); this.world.setCap(this.point, this.cap, 0);
    if (this.cap >= 1) this.taken();
  }
  taken() {
    const i = this.point, c = this.L.points[i], w = this.world; this.cap = 0; this.waves = 0; this.more = 0; w.setCap(i, 1, 1); this.turrets.flip(i); sfx('cap'); buzz([30, 30, 60]); this.addRage(16); this.gain(10, c.x, c.y + 2, c.z); this.p.heal(100); this.slow = Math.max(this.slow, .35); this.fx.mark(c.x, c.y, c.z, c.r, '#4aff9a', 1); for (let k = 0; k < 26; k++) this.fx.put(c.x + rnd(-6, 6), c.y + rnd(0, 3), c.z + rnd(-6, 6), { k: 4, c: k % 2 ? '#ffd04a' : '#4aff9a', s: .28, life: 1.4, v: [0, rnd(3, 8), 0], g: -3, spin: 4, hot: 1.4 });
    this.hud.took(i); if (i < 2) { this.hud.banner(this.n === 5 ? 'WINDOW LIT' : 'POINT ' + c.name + ' IS YOURS', this.n === 5 ? '' : 'Its turrets are too'); this.cue('cap' + 'AB'[i]); if (this.n === 5) { if (i === 0) this.later(9, () => { this.cue('pim'); this.later(2.5, () => this.cue('pim2')); }); } w.openGate(i); this.point++; this.save(); this.later(3, () => { if (this.waves === 0) music(1); }); this.obj(); } else if (this.n === 5) { this.cue('flag'); this.bossGo(); } else this.sky();
  }
  bossGo() { this.st = 'boss'; this.waves = 9; this.point = 2; this.save(); this.boss = new Cuckoo(this); this.hud.banner('THE CUCKOO', ''); this.hud.boss(1); this.obj(); }
  // the flag is touched and the sky opens
  sky() { const c = this.L.points[2]; this.st = 'crack'; this.sT = 0; this.waves = 9; this.p.heal(100); this.save(); this.cue('flag'); this.holePos.set(c.x, c.y + 74, c.z - 84); music(0); this.hud.goal('Something is wrong with the sky'); sfx('hole'); }
  event(dt) {
    const c = this.L.points[2], p = this.p, big = this.n === 4; this.sT += dt;
    if (this.st === 'crack') { this.crackK = smooth(0, 3.2, this.sT); if (this.sT % 1.1 < dt) { sfx('crack'); p.shake = .8; buzz(40); } if (this.sT > 3.6) { this.st = 'hold'; this.sT = 0; this.hold = this.hold || 0; this.surge = Math.floor(this.hold * this.L.map.surge.split('|').length); this.hud.banner('THE SKY IS OPEN', 'Hold the flag until it shuts'); sfx('hole'); music(3); this.slow = .8; this.obj(); this.dripT = 7; } return; }
    if (this.st === 'hold') {
      const S = this.L.map.surge.split('|'), d = Math.hypot(p.x - c.x, p.z - c.z), on = this.foes.l.filter(f => !f.side && !f.fall && !(f.stun > 0) && Math.hypot(f.x - c.x, f.z - c.z) < c.zone).length, inside = d < c.zone + 8; this.holeTo = big ? .16 + this.hold * .12 : .15 + Math.sin(this.hold * Math.PI) * .07;
      const sp = inside && !on ? 1 : inside ? .45 : on ? -.25 : .25; this.hold = clamp(this.hold + dt * sp / 58); if (this.surge < S.length && this.hold >= this.surge / S.length) { this.pts(S[this.surge++], 1); this.dripT = 13; p.shake = .5; sfx('crack'); } this.dripT -= dt; if (this.dripT <= 0) { this.dripT = 9; if (this.foes.foes < 7) this.pts('waddler*2 gunner*1', 1); }
      this.hud.hold(this.hold, on ? 'Ducks on the flag' : inside ? 'Holding' : 'Get back to the flag'); if (this.hold > .5) this.cue('hold'); if (this.hold > .62) this.cue('holdB'); if (big) { if (this.hold > .15) this.cue('hole1'); if (this.hold > .55) this.cue('hole2'); }
      if (this.hold >= 1) { this.hud.hold(-1); if (big) this.anchors(); else this.shut(); } return;
    }
    if (this.st === 'anchor') { this.holeTo = .34; this.dripT -= dt; if (this.dripT <= 0) { this.dripT = 8; if (this.foes.foes < 8) this.pts('waddler*3 gunner*1', 1); } for (const a of this.marks) if (a.live()) { this.fx.streak(a.x, a.y, a.z, this.holePos.x, this.holePos.y, this.holePos.z, '#b04aff', .3, .03); if (Math.random() < dt * 20) this.fx.put(a.x + rnd(-1, 1), a.y + rnd(-1, 1), a.z + rnd(-1, 1), { c: '#c04aff', s: 1.4, s1: .2, life: .4, hot: 2, v: [0, 4, 0] }); } if (!this.marks.some(a => a.live())) { this.st = 'jump'; this.sT = 0; this.cue('jump'); this.hud.banner('JUMP', 'Stand under it'); for (const f of this.foes.l) if (!f.side) f.suck = .01; this.obj(); } return; }
    if (this.st === 'jump') { this.holeTo = .5; const d = Math.hypot(p.x - c.x, p.z - c.z); for (let i = 0; i < 2; i++) { const a = rnd(0, 7), r = rnd(1, 6); this.fx.put(c.x + Math.cos(a) * r, c.y + rnd(0, 2), c.z + Math.sin(a) * r, { k: 2, c: '#c07aff', s: .16, st: 6, life: 1, v: [0, 22, 0], hot: 2.4 }); } if (d < 6.5 && !this.going) { this.going = 1; this.sT = 0; sfx('hole'); this.calm = true; } if (this.going) { this.lift = 6 + this.sT * 16; p.vx = damp(p.vx, (this.holePos.x - p.x) * .4, 2, dt); p.vz = damp(p.vz, (this.holePos.z - p.z) * .4, 2, dt); p.pitch = damp(p.pitch, 1.2, 1.4, dt); this.fovUp = this.sT * 9; this.gfx.F.uFade.value = smooth(1.6, 3.4, this.sT); if (this.sT > 3.7) this.win(); } return; }
    if (this.st === 'shut') { this.holeTo = this.sT > 1.6 ? 0 : .26; if (this.sT > 4.2) this.win(); }
  }
  anchors() { const c = this.L.points[2]; this.st = 'anchor'; this.hold = 1; this.dripT = 5; this.cue('hole3'); this.later(4, () => { this.cue('hole4'); if (this.crew.pim) this.crew.pim.up = .01; }); this.hud.banner('BREAK THE ANCHORS', ''); [[-11, 4], [11, 4], [0, -11]].forEach(([x, z], i) => { const hp = { v: 420 * this.lvl.hp }, X = c.x + x, Z = c.z + z, m = { x: X, y: this.L.height(X, Z) + 5.4, z: Z, r: 1.7, live: () => hp.v > 0, hit: n => { hp.v -= n; sfx('key', { x: X, z: Z }); this.fx.many(3, m.x, m.y, m.z, 6, { k: 2, c: '#e08aff', s: .14, st: 3, life: .3, hot: 3 }); if (hp.v <= 0) { this.fx.boom(m.x, m.y, m.z, 4, '#c04aff', 1.6); sfx('boom'); this.p.shake = .7; this.addRage(12); } }, anchor: i + 1 }; this.marks.push(m); }); this.obj(); sfx('hole'); }
  shut() { this.st = 'shut'; this.sT = 0; this.calm = false; sfx('shut'); this.slow = .9; music(0); this.hud.banner('IT IS SHUT', ''); for (const f of this.foes.l) if (!f.side) f.suck = .01; this.shots.l.length = 0; this.cue('win'); }
  hush() { stopMusic(); for (const f of this.foes.l) if (!f.side) { f.suck = .01; } this.shots.l.length = 0; this.marks.forEach(m => { m.live = () => false; }); }
  // ---- endings ----
  win() { if (this.over) return; this.over = 'win'; this.o.onWin(this); }
  lose() { if (this.over || this.failT) return; this.failT = 1; this.count.down++; S.stats.tuesdays++; persist(); sfx('down'); stopMusic(); this.slow = 1.4; this.hud.fail(); }
  again() {
    const c = this.cp, p = this.p; this.failT = 0; for (const f of this.foes.l) if (!f.side) { f.gone = 1; f.hp = 0; } this.foes.l = this.foes.l.filter(f => !f.gone); this.shots.l.length = 0; this.q = []; this.turrets.rings.length = 0; this.fx.clear(); Object.assign(p, { x: c.x, z: c.z, y: this.L.height(c.x, c.z), hp: 100, shield: 40, dead: false, vx: 0, vy: 0, vz: 0, pitch: 0, slow: 0, hurt: 0, shake: 0, scope: 0 }); I.reset(); for (const g of p.guns) { g.ammo = g.mag || g.tank; g.heat = g.hot = g.re = 0; }
    for (const m of this.crew.l) { m.down = 0; m.hp = m.max; const s = this.L.near(c.x, c.z, 4); m.x = s[0]; m.z = s[1]; } if (this.st === 'push') { this.cap = 0; const tries = this.tries[c.point] = (this.tries[c.point] || 0) + 1; this.waves = 0; this.point = c.point; for (const t of this.turrets.l) if (!t.side && t.hp > 0) { t.hp = Math.min(t.max, t.hp + t.max * .3 * Math.max(0, 1 - tries * .34)); t.st = 'idle'; t.tg = null; } } else if (this.st === 'hold') { this.hold = Math.max(0, this.hold - .18); this.surge = Math.floor(this.hold * this.L.map.surge.split('|').length); this.dripT = 6; } else if (this.boss) { this.boss.atk = 5; if (this.boss.st !== 'rise') this.boss.wind(); } this.rage = Math.max(this.rage, 55);
    const q = this.L.points[this.point]; p.yaw = Math.atan2(p.x - q.x, p.z - q.z); music(this.st === 'push' ? 1 : 3, this.n); this.obj();
  }
  ult() { if (this.rage < RAGE_FULL || this.champ || this.p.dead || this.calm || this.allin) return; this.rage = 0; S.stats.ults++; this.hud.full(0); this.champs2.call(this.champId); this.cue('champ'); }
  // ---- one frame ----
  update(rdt) {
    let k = 1; if (this.slow > 0) { this.slow -= rdt; k = this.slow > .25 ? .22 : lerp(1, .22, clamp(this.slow / .25)); } if (this.failT) k = Math.min(k, .3); const dt = Math.min(rdt, .05) * k; this.t += dt; U.uTime.value += dt; const p = this.p, F = this.gfx.F;
    for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i].t <= this.t) this.q[i].f(this.q.splice(i, 1)[0]); if (this.bot) this.bot(rdt);
    if (took('ult')) this.ult(); this.comboT -= dt; this.heat -= dt; this.reveal -= dt; if (this.lure && this.lure.off) this.lure = null;
    p.update(dt, rdt); this.guns.update(dt); this.foes.update(dt); this.turrets.update(dt); this.crew.update(dt); this.champs2.update(dt); this.runShots(dt); if (!p.dead && !this.over) { if (this.st === 'push') this.push(dt); else if (this.boss) { this.boss.update(dt); this.hud.bossHp(this.boss); if (this.boss.st !== this.bs) { this.bs = this.boss.st; this.obj(); } } else this.event(dt); } else if (this.boss) this.boss.update(dt);
    this.L.pages.forEach((q, i) => { const id = this.n * 3 + i; if (q.got) return; if (S.pages[id]) { q.got = 1; this.world.pg[i].visible = false; return; } if (Math.hypot(q.x - p.x, q.z - p.z) < 1.7 && Math.abs(q.y - p.y) < 3) { q.got = 1; S.pages[id] = 1; persist(); this.world.pg[i].visible = false; this.pages.push(id); sfx('page'); this.gain(5, q.x, q.y, q.z); this.fx.many(16, q.x, q.y, q.z, 4, { k: 4, c: '#ffd04a', s: .2, life: .9, hot: 1.6, spin: 4 }); this.hud.page(PAGES[id][0]); } });
    // the hole
    this.holeK = damp(this.holeK || 0, this.holeTo || 0, 1.3, dt); const open = this.holeK; SKY.uHs.value = open; SKY.uCrack.value = damp(SKY.uCrack.value, this.st === 'crack' ? this.crackK : this.st === 'push' || this.st === 'boss' ? 0 : .7 * clamp(open * 6), 2, dt); SKY.uHd.value.copy(this.holePos).sub(this.gfx.cam.position).normalize(); U.uHole.value.set(this.L.points[2].x, this.holePos.y, this.L.points[2].z - 20, open * (this.n === 4 ? 1.5 : 1)); const g = this.st === 'push' || this.st === 'shut' && this.sT > 1.6 ? this.L.isVoid ? .72 : 1 : this.boss ? .72 : this.st === 'crack' ? 1 : .42; this.grav = damp(this.grav, g, 2, dt); if (open > .03 && Math.random() < dt * 40) { const a = rnd(0, 7), r = rnd(4, 30), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; this.fx.put(x, this.L.height(x, z) + rnd(0, 1), z, { k: Math.random() < .3 ? 5 : 2, c: Math.random() < .3 ? '#8a7a5a' : '#c08aff', s: .11, st: 3, life: 2.2, v: [(this.holePos.x - x) * .08, rnd(4, 9), (this.holePos.z - z) * .08], g: 5, spin: 3, hot: 1.5 }); }
    // finish
    F.uHurt.value = p.hurt; F.uRage.value = damp(F.uRage.value, this.champ ? 1 : this.rage >= RAGE_FULL ? .3 + .12 * Math.sin(this.t * 5) : 0, 5, rdt); F.uRC.value.set(CHAMPS[this.champ ? this.champ.id : this.champId].color); if (!this.boss || !this.boss.over) F.uCA.value = damp(F.uCA.value, (this.slow > 0 ? .5 : 0) + (p.dashT > 0 ? .25 : 0) + open * .5, 9, rdt); this.gfx.flash.intensity = damp(this.gfx.flash.intensity, 0, 26, rdt); F.uSat.value = damp(F.uSat.value, this.failT ? .15 : this.look.sat || 1.08, 4, rdt);
    listen(p.x, p.z, p.yaw); this.fx.update(dt, this.gfx.cam); this.world.update(dt, this.gfx.cam.position); this.hud.update(this, rdt);
  }
  dispose() { this.gone = 1; for (const k of ['guns', 'p', 'foes', 'turrets', 'crew', 'champs2', 'boss']) if (this[k]) this[k].dispose(); for (const k of ['P', 'S', 'D']) { this.gfx.scene.remove(this.fx[k].m); this.fx[k].m.material.dispose(); this.fx[k].g.dispose(); } U.uHole.value.w = 0; SKY.uHs.value = SKY.uCrack.value = 0; const F = this.gfx.F; F.uRage.value = F.uHurt.value = F.uCA.value = F.uFade.value = 0; this.gfx.flash.intensity = 0; stopMusic(); }
}
export { wrapA };
