// Champions. You make the gap, they come through it: a crack of light, a line, and the fight turns over.
import { T, skin, instanced } from './gfx.js';
import { CHAMPS, CHAMP_ORDER } from './data.js';
import { BUTTERFLY_GEO } from './models.js';
import { sfx } from './audio.js';
import { buzz } from './input.js';
import { clamp, damp, turn } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(), O = new T.Object3D(); let bf = null;

export class Champs {
  constructor(G) { this.G = G; this.l = G.champs = []; bf = bf || instanced(BUTTERFLY_GEO(), skin({ rig: 1 }), 40, false, true); this.bf = bf; bf.count = 0; G.gfx.scene.add(bf); this.fl = []; }
  // id arrives next to you and does the thing they are known for
  call(id, o = {}) {
    const G = this.G, p = G.p, d = CHAMPS[id], a = p.yaw + (o.a || 0), L = G.L; let x = p.x - Math.sin(a) * 5, z = p.z - Math.cos(a) * 5; if (!L.walkable(x, z)) [x, z] = L.near(x, z, 4);
    const c = G.crew.man(id, x, z, 0); Object.assign(c, { id, d, T: d.t * (o.k || 1), t: 0, y: L.height(x, z) + 26, vy: -34, land: false, hp: 999, max: 999, yaw: p.yaw, all: o.all, s: 1.12, spin: 0 }); this.l.push(c); if (!o.all) { G.champ = c; G.slow = 1.25; G.hud.ult(id); sfx('ult'); buzz([20, 40, 60]); } return c;
  }
  land(c) {
    const G = this.G, id = c.id, col = c.d.color; c.land = true; G.fx.mark(c.x, c.y, c.z, 11, col, .7); G.fx.mark(c.x, c.y, c.z, 6, '#ffffff', .4); G.fx.boom(c.x, c.y + .4, c.z, 3.6, col, 1.4); G.fx.streak(c.x, c.y, c.z, c.x, c.y + 60, c.z, col, 1.1, .5); G.fx.streak(c.x, c.y, c.z, c.x, c.y + 60, c.z, '#ffffff', .35, .8); for (let i = 0; i < 3; i++) G.fx.put(c.x, c.y + .4 + i * .5, c.z, { k: 10, c: i % 2 ? '#ffffff' : col, s: 1, s1: 9 + i * 5, life: .4 + i * .14, hot: 1.5 }); G.fx.many(24, c.x, c.y + .4, c.z, 6, { k: 0, c: col, s: .16, s1: .03, life: 2.2, hot: 4, up: 3, flo: 1, drag: 1.2 }); G.fx.many(8, c.x, c.y + .3, c.z, 9, { k: 3, c: '#a89a88', s: .8, s1: 2.6, life: 1.4, a: .6, drag: 2.6, up: .4 }); sfx('boom', { x: c.x, z: c.z }); G.p.shake = .8; G.blast(c.x, c.y + .5, c.z, 7, 60, 1, null); this.start(c);
  }
  start(c) {
    const G = this.G, id = c.id, hot = G.L.points[Math.min(2, G.point)];
    if (id === 'dacius') { G.dmgUp = 2; }
    if (id === 'wheresscuba') { sfx('hack'); const n = G.turrets.l.filter(t => !t.side && t.hp > 0 && t.p <= G.point && !G.turrets.guarded(t)).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 4); n.forEach(t => { G.turrets.hacked(t, c.T); G.fx.streak(c.x, c.y + 1.4, c.z, t.x, t.y + t.d.h, t.z, '#c04aff', .16, .6); G.fx.mark(t.x, t.y, t.z, 3.4, '#4aff9a', .6); }); G.reveal = c.T; }
    if (id === 'thrillhouse') { sfx('pop'); ['knight', 'gunner', 'gunner', 'knight', 'gunner'].forEach((k, i) => { const a = i * 1.26, [x, z] = G.L.near(c.x + Math.cos(a) * 3, c.z + Math.sin(a) * 3, 2); G.foes.add(k, x, z, { side: 1, life: 55 }); }); }
    if (id === 'bbear') { sfx('fly'); G.p.heal(100); G.p.shield = 70; for (const m of G.crew.l) { m.down = 0; m.hp = m.max; } }
    void hot;
  }
  end(c) { const G = this.G; if (c.id === 'dacius' && !this.l.some(q => q !== c && q.id === 'dacius')) G.dmgUp = 1; if (G.champ === c) G.champ = null; G.fx.streak(c.x, c.y, c.z, c.x, c.y + 60, c.z, c.d.color, .8, .4); G.fx.put(c.x, c.y + 1, c.z, { c: c.d.color, s: 5, s1: .5, life: .3, hot: 2 }); c.gone = 1; }
  update(dt) {
    const G = this.G, L = G.L;
    for (const c of this.l) {
      if (!c.land) { c.y += c.vy * dt; c.arms = 1; G.fx.put(c.x, c.y + 1, c.z, { c: c.d.color, s: 2.2, s1: .3, life: .3, hot: 2 }); const f = L.height(c.x, c.z); if (c.y <= f) { c.y = f; this.land(c); } continue; }
      c.t += dt; c.at = Math.max(0, c.at - dt * 9); if (c.t > c.T) { this.end(c); continue; } c.tT -= dt; if (c.tT <= 0) { c.tT = .25; G.crew.seek(c, 60); } const t = c.tg && c.tg.hp > 0 ? c.tg : null, p = G.p;
      if (t) c.pitch = damp(c.pitch, clamp(Math.atan2(t.y + 1 - c.y - 1.2, Math.hypot(t.x - c.x, t.z - c.z)), -.8, .8), 8, dt); c.arms = damp(c.arms, 0, 6, dt); if (Math.random() < dt * 16) G.fx.put(c.x + rnd(-.6, .6), c.y + rnd(.1, 1.2), c.z + rnd(-.6, .6), { k: 0, c: c.d.color, s: .12, s1: .02, life: 1, hot: 3.4, flo: 1, v: [0, rnd(1, 2.4), 0] });
      switch (c.id) {
        case 'dacius': case 'wheresscuba': { const tx = t ? t.x : p.x - Math.sin(p.yaw) * 4, tz = t ? t.z : p.z - Math.cos(p.yaw) * 4, far = Math.hypot(tx - c.x, tz - c.z); this.go(c, far > 9 ? tx : c.x, far > 9 ? tz : c.z, 5.5, dt); if (t) { c.yaw = turn(c.yaw, Math.atan2(c.x - t.x, c.z - t.z), 9 * dt); c.cd -= dt; if (c.cd <= 0) { c.cd = c.id === 'dacius' ? .065 : .1; G.crew.gun(c, t, c.id === 'dacius' ? 27 : 17, c.id === 'dacius' ? '#ff8a2a' : '#d08aff', .04); } } break; }
        case 'twobeard': if (c.t < .75) { c.arms = clamp(c.t / .4); } else if (!c.did) { c.did = 1; c.arms = 0; c.at = 3; this.clap(c); } else { c.arms = Math.sin(c.t * 3) > .6 ? .4 : 0; if (t) c.yaw = turn(c.yaw, Math.atan2(c.x - t.x, c.z - t.z), 5 * dt); if (c.t > 3.6 && !c.did2) { c.did2 = 1; c.at = 3; this.clap(c, .6); } } break;
        case 'barnold': { const w = 6.283 * 3 / (c.T - .8), was = c.ang === undefined ? c.yaw : c.ang; if (c.t < .7) { c.ang = was; c.arms = .5; break; } c.ang = was + w * dt; c.yaw = c.ang; c.amt = 0; const y = c.y + 1.35; for (let k = 0; k < 2; k++) { const a = c.ang + k * Math.PI, fx = -Math.sin(a), fz = -Math.cos(a), e = 48; G.fx.streak(c.x + fx, y, c.z + fz, c.x + fx * e, y, c.z + fz * e, '#4aff6a', .34, .05); for (let i = 1; i < 4; i++) G.fx.put(c.x + fx * i * 9 + rnd(-1, 1), y, c.z + fz * i * 9 + rnd(-1, 1), { c: '#7dff9a', s: .7, s1: .1, life: .3, hot: 2, v: [rnd(-2, 2), rnd(0, 3), rnd(-2, 2)] }); const swept = q => { const x = q.x - c.x, z = q.z - c.z, l = Math.hypot(x, z); if (l > e) return false; const b = x * fx + z * fz; return b > 0 && Math.abs(x * fz - z * fx) < Math.max(.9, l * w * dt * .6); }; for (const f of G.foes.l) if (!f.side && swept(f)) G.foes.hurt(f, 95, { x: f.x, y: f.y + 1, z: f.z, vx: fx, vz: fz, shove: 7, soft: Math.random() < .5 }); for (const u of G.turrets.l) if (!u.side && u.p <= G.point && swept(u)) G.turrets.hurt(u, 60, { x: u.x, y: u.y + u.d.h, z: u.z, key: 0 }); for (const m of G.marks) if (m.live() && swept(m)) m.hit(60, m); } sfx('sweep', { x: c.x, z: c.z }); break; }
        case 'thrillhouse': c.arms = .5 + .5 * Math.sin(c.t * 6); if (t) c.yaw = turn(c.yaw, Math.atan2(c.x - t.x, c.z - t.z), 5 * dt); break;
        case 'bbear': { c.y = damp(c.y, L.height(c.x, c.z) + 3.4 + Math.sin(c.t * 2) * .4, 3, dt); const a = c.t * .8; this.go(c, p.x + Math.cos(a) * 5, p.z + Math.sin(a) * 5, 6, dt, 1); G.p.heal(14 * dt); c.cd -= dt; if (c.cd <= 0) { c.cd = .16; const f = G.foes.l.filter(f => !f.side && f.hp > 0 && !f.love && Math.hypot(f.x - c.x, f.z - c.z) < 42)[0]; if (this.fl.length < 38) this.fl.push({ x: c.x, y: c.y + 1.4, z: c.z, f, t: 0, ph: rnd(0, 7), vx: rnd(-4, 4), vy: 3, vz: rnd(-4, 4) }); if (f) f.love = 1; } break; }
      }
    }
    for (let i = this.l.length - 1; i >= 0; i--) if (this.l[i].gone) this.l.splice(i, 1);
    // butterflies: find a duck, sit on it, and it sits too
    let n = 0; for (let i = this.fl.length - 1; i >= 0; i--) { const b = this.fl[i], f = b.f; b.t += dt; if (b.t > 11 || f && f.hp <= 0) { this.fl.splice(i, 1); if (f) f.love = 0; continue; } const tx = f ? f.x : G.p.x + Math.sin(b.ph + b.t) * 5, ty = f ? f.y + f.d.eye + .5 : G.p.y + 2.4, tz = f ? f.z : G.p.z + Math.cos(b.ph + b.t) * 5; const k = b.on ? 14 : 2.2; b.x = damp(b.x, tx, k, dt) + Math.sin(b.t * 7 + b.ph) * dt * 1.6; b.y = damp(b.y, ty, k, dt) + Math.sin(b.t * 11 + b.ph) * dt * 1.6; b.z = damp(b.z, tz, k, dt); if (f && !b.on && Math.hypot(b.x - tx, b.y - ty, b.z - tz) < .8) { b.on = 1; f.vuln = 8; } if (b.on) f.stun = Math.max(f.stun, .3); O.position.set(b.x, b.y, b.z); O.rotation.set(0, b.ph + b.t * (b.on ? .3 : 2), 0); O.scale.setScalar(1.3); O.updateMatrix(); if (n < 40) { this.bf.setMatrixAt(n, O.matrix); const j = n * 4, A = this.bf.geometry.attributes.iA.array, B = this.bf.geometry.attributes.iB.array; A[j] = b.ph; B[j + 2] = 1; B[j + 3] = 1; n++; } }
    this.bf.count = n; this.bf.visible = n > 0; if (n) this.bf.instanceMatrix.needsUpdate = this.bf.geometry.attributes.iA.needsUpdate = this.bf.geometry.attributes.iB.needsUpdate = true;
  }
  go(c, x, z, sp, dt, fly) { const y = c.y; this.G.crew.walk(c, x, z, sp, dt, !!c.tg); if (fly) c.y = y; }
  clap(c, k = 1) { const G = this.G; sfx('clap'); G.slow = Math.max(G.slow, .3); G.p.shake = 1; buzz(90); for (let i = 0; i < 4; i++) G.fx.mark(c.x, c.y + .1 * i, c.z, 20 + i * 14, i % 2 ? '#ffffff' : '#4a9aff', .5 + i * .16); G.fx.put(c.x, c.y + 1.6, c.z, { c: '#8ac4ff', s: 2, s1: 34, life: .4, a: .5, hot: 1.5 }); G.fx.many(26, c.x, c.y + 1.6, c.z, 26, { k: 2, c: '#8ac4ff', s: .22, st: 5, life: .5, hot: 3 }); for (const f of G.foes.l) if (!f.side && !f.fall) { f.stun = 6 * k; f.vuln = 6 * k; f.kx = (f.x - c.x) * .25; f.kz = (f.z - c.z) * .25; } for (const t of G.turrets.l) if (!t.side && t.p <= G.point && t.hp > 0) { t.stun = 7 * k; t.vuln = 7 * k; } G.shots.l = G.shots.l.filter(s => s.side); if (G.boss) G.boss.stagger(k); }
  allIn() { const G = this.G; G.slow = 1.6; G.hud.ult('all'); sfx('ult'); CHAMP_ORDER.forEach((id, i) => setTimeout(() => { if (!G.gone) this.call(id, { all: 1, a: (i - 2.5) * .5, k: 2.4 }); }, i * 260)); G.p.shield = 100; }
  dispose() { this.G.gfx.scene.remove(this.bf); this.bf.count = 0; }
}
