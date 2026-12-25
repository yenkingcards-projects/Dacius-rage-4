// The turrets. Each is a copy of something from the Yard, and each has a rhythm: look, turn, wind up, fire, rest.
// Hit the glowing key on the back. Take the point and they change sides.
import { T, skin, instanced } from './gfx.js';
import { TURRETS } from './data.js';
import { TURRET_GEO, PROP_GEO } from './models.js';
import { sfx } from './audio.js';
import { clamp, damp, turn, wrapA } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(); let M = null, ampG = null; const O = new T.Object3D();
const meshes = () => { if (M) return M; M = {}; const m = skin({ rig: 3, rough: .5, metal: .35, env: 1 }); for (const k in TURRET_GEO) M[k] = instanced(TURRET_GEO[k](), m, 10, true, true); return M; };

export class Turrets {
  constructor(G) {
    this.G = G; this.m = meshes(); for (const k in this.m) { this.m[k].count = 0; G.gfx.scene.add(this.m[k]); }
    this.l = G.L.turrets.map((t, i) => { const d = TURRETS[t.k], hp = d.hp * G.lvl.hp; return { ...t, i, d, hp, max: hp, side: 0, yaw: Math.PI + rnd(-.6, .6), home: Math.PI, pitch: 0, st: 'idle', T: rnd(.5, 1.5), spin: 0, kick: 0, flash: 0, stun: 0, blind: 0, pt: 0, vuln: 0, hack: 0, tg: null, tT: rnd(0, .3), see: 0, glow: 0, box: G.L.boxes.find(b => b.tur === i), back(ex, ez) { const x = ex - this.x, z = ez - this.z; return (x * Math.sin(this.yaw) + z * Math.cos(this.yaw)) / (Math.hypot(x, z) || 1); }, get kx() { return this.x + Math.sin(this.yaw) * .95; }, get kz() { return this.z + Math.cos(this.yaw) * .95; } }; });
    ampG = ampG || PROP_GEO.amp(); this.ampM = skin({ rough: .6 }); this.amps = G.L.amps.map((a, i) => { const m = new T.Mesh(ampG, this.ampM); m.position.set(a.x, a.y, a.z); m.castShadow = true; G.gfx.scene.add(m); return { ...a, hp: 520 * G.lvl.hp, m, i, sh: 0 }; }); this.rings = [];
  }
  guarded(t) { return !t.side && this.amps.some(a => a.hp > 0 && a.p === t.p); }
  hurt(t, n, o = {}) {
    const G = this.G; if (t.hp <= 0 || t.side) return false; if (this.guarded(t)) { if (!o.soft) { sfx('no', { x: t.x, z: t.z }); if (o.x) G.fx.put(o.x, o.y, o.z, { c: '#b04aff', s: .5, s1: 1.4, life: .22, hot: 2 }); G.cue('amp'); } if (o.mine) { t.imm = G.t + .9; this.hint = G.t + 5; } return false; }
    if (o.key) n *= t.d.key; else if (o.plate) n *= t.d.plate; if (t.vuln > 0) n *= 2; t.hp -= n; t.flash = Math.max(t.flash, o.key ? .9 : .3); if (o.mine) G.progT = G.t; if (!o.soft && o.x) { sfx(o.key ? 'key' : 'plate', { x: t.x, z: t.z }); G.fx.many(o.key ? 5 : 2, o.x, o.y, o.z, 5, { k: 2, c: o.key ? '#ffd04a' : '#ffb070', s: .08, st: 3, g: -9, life: .3, hot: 3 }); }
    if (t.hp <= 0) this.kill(t, o); return true;
  }
  kill(t, o = {}) { const G = this.G, y = t.y + t.d.h; t.hp = 0; t.st = 'dead'; G.fx.boom(t.x, y, t.z, 3, '#ff8a3a', 1.2); t.burn = G.fx.burn(t.x, y + .1, t.z, 1.5, 26); G.fx.many(8, t.x, y, t.z, 6, { k: 5, c: '#8a93a3', s: .16, g: -12, life: 1.1, spin: 8, up: 4 }); sfx('boom', { x: t.x, z: t.z }); sfx('power', { x: t.x, z: t.z }); G.p.shake = Math.min(1, G.p.shake + .35); G.addRage(18); G.gain(6, t.x, y, t.z); G.loot.drop(t.x, y, t.z, 16); G.crew.bark('boom'); G.count.turrets++; if (o.mine) { G.hud.mark('headkill'); G.hud.say(t.d.name + ' down'); } if (t.mk) t.mk.off = 1; }
  hitAmp(i, n, x, y, z) { const a = this.amps[i], G = this.G; if (!a || a.hp <= 0) return; a.hp -= n; a.sh = 1; G.progT = G.t; G.hud.mark('hit'); sfx('plate', { x, z }); G.fx.many(3, x, y, z, 4, { k: 2, c: '#ff5ad0', s: .1, st: 3, g: -9, life: .3, hot: 3 }); if (a.hp <= 0) { G.fx.boom(a.x, a.y + 1.6, a.z, 3.4, '#c04aff', 1.6); sfx('boom', { x, z }); G.gfx.scene.remove(a.m); G.L.remove(a.box); G.addRage(14); G.gain(8, a.x, a.y + 1, a.z); G.hud.say('Amp Stack off'); G.cue('ampdown', 1); } }
  // a point changes hands: its turrets are yours, and the dead ones get back up
  flip(p) { const G = this.G; for (const t of this.l) if (t.p === p) { t.side = 1; if (t.burn) t.burn.t = 0; t.hack = 0; t.hp = Math.max(t.hp, t.max * .6); t.st = 'idle'; t.T = .6; t.stun = 0; t.blind = 0; t.pt = 0; t.home = 0; G.fx.put(t.x, t.y + 1.4, t.z, { c: '#4aff9a', s: 1, s1: 5, life: .5, hot: 1.6 }); G.fx.mark(t.x, t.y, t.z, 3, '#4aff9a', .6); } }
  hacked(t, s) { t.side = 1; t.hack = s; t.st = 'idle'; t.T = 0; t.stun = 0; }
  update(dt) {
    const G = this.G; this.tok = 0; for (const t of this.l) if (!t.side && t.tg === G.p && (t.st === 'wind' || t.st === 'fire')) this.tok++; for (const t of this.l) this.one(t, dt);
    for (const a of this.amps) if (a.hp > 0) { a.sh = damp(a.sh, 0, 6, dt); const s = 1 + Math.abs(Math.sin(G.t * 6.5)) * .025 + a.sh * .05; a.m.scale.set(s, 1 / s, s); if (G.point === a.p) for (const t of this.l) if (t.p === a.p && t.hp > 0 && !t.side && Math.random() < dt * 14) G.fx.streak(a.x, a.y + 2.4, a.z, t.x, t.y + t.d.h, t.z, '#a03cff', .05, .16); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i], o = r.r; r.r += r.v * dt; const hit = q => { const d = Math.hypot(q.x - r.x, q.z - r.z); if (r.done.has(q) || d > r.r || d < o - .8) return; if (q.y - G.L.height(q.x, q.z) > .55 && !q.d) return; r.done.add(q); if (G.L.sees(r.x, r.y + 1, r.z, q.x, q.y + .55, q.z, r.skip)) { G.harm(q, r.dmg, r); if (q === G.p && G.p.dashT <= 0) { q.vy = 5; q.ground = false; } } }; if (r.side) { for (const f of G.foes.l) if (!f.side) hit(f); } else { hit(G.p); for (const c of G.crew.l) hit(c); for (const f of G.foes.l) if (f.side) hit(f); } if (r.r > r.max) this.rings.splice(i, 1); }
    for (const t of this.l) if (t.p === G.point && t.hp > 0 && this.guarded(t) && Math.random() < dt * 7) { const a = rnd(0, 7), r = 1.25; G.fx.put(t.x + Math.cos(a) * r, t.y + rnd(.2, 2.4), t.z + Math.sin(a) * r, { c: '#b04aff', s: .34, s1: .1, life: .7, hot: 1.8, v: [0, .8, 0] }); }
    this.draw();
  }
  ring(x, y, z, max, dmg, side, skip, v = 15) { this.rings.push({ x, y, z, r: 0, max, dmg, side, skip, v, done: new Set() }); const G = this.G; G.fx.mark(x, y, z, max, side ? '#4aff9a' : '#ff4ac0', max / v); G.fx.mark(x, y, z, max * .97, '#ffd0f0', max / v); }
  pick(t) {
    const G = this.G, L = G.L, y = t.y + t.d.h; let best = null, bs = 1e9; const c = t.side ? G.foes.l.filter(f => !f.side && f.hp > 0 && f.born <= 0) : [G.p, ...G.crew.l, ...(G.champ && G.champ.id !== 'bbear' ? [G.champ] : []), ...G.foes.l.filter(f => f.side)];
    for (const q of c) { if (q.dead || q.down > 0 || q.hp <= 0) continue; const ds = Math.hypot(q.x - t.x, q.z - t.z); if (ds > t.d.range) continue; const s = ds * (q === G.p ? .75 : 1) + Math.abs(wrapA(Math.atan2(t.x - q.x, t.z - q.z) - t.yaw)) * 5; if (s < bs && L.sees(t.x, y, t.z, q.x, q.y + (q.chest || 1.2) + .05, q.z, t.box)) { bs = s; best = q; } }
    if (best) { if (best !== t.tg && best === G.p && !t.side) sfx('tick', { x: t.x, z: t.z }); t.tg = best; t.see = 1; } else { t.see = 0; }
  }
  one(t, dt) {
    const G = this.G, d = t.d; t.flash = Math.max(0, t.flash - dt * 6); t.kick = damp(t.kick, 0, 12, dt); t.vuln -= dt; t.pt = Math.max(0, t.pt - dt * 3); if (t.hp <= 0) { t.glow = 0; t.spin += 0; if (Math.random() < dt * 5) G.fx.put(t.x + rnd(-.3, .3), t.y + 1.3, t.z + rnd(-.3, .3), { k: 3, c: '#3a3440', s: .4, s1: 1.4, life: 1.4, v: [0, 1.4, 0], a: .5 }); return; }
    if (t.hack > 0) { t.hack -= dt; if (t.hack <= 0) { t.side = 0; t.st = 'rest'; t.T = 1.5; } }
    if (t.stun > 0 || t.blind > 0) { t.stun -= dt; t.blind -= dt; t.glow = damp(t.glow, 0, 6, dt); t.pitch = damp(t.pitch, -.4, 4, dt); if (t.mk) { t.mk.off = 1; t.mk = null; } t.st = 'rest'; t.T = .5; t.wobble = Math.sin(G.t * 14) * .1; t.yaw += t.wobble * dt * 3; if (Math.random() < dt * 8) G.fx.put(t.x + rnd(-.4, .4), t.y + d.h + .5, t.z + rnd(-.4, .4), { k: 4, c: t.blind > 0 ? '#3ae0c0' : '#ffd04a', s: .22, life: .6, v: [0, 1, 0], spin: 4 }); return; }
    if (!t.side && t.p > G.point) return; t.tT -= dt; if (t.tT <= 0) { t.tT = .22; if (t.st !== 'fire' || !t.tg || t.tg.hp <= 0) this.pick(t); else t.see = G.L.sees(t.x, t.y + d.h, t.z, t.tg.x, t.tg.y + (t.tg.chest || 1.2), t.tg.z, t.box); if (t.see) t.lost = 0; } t.lost = (t.lost || 0) + dt; if (t.lost > 2.2 && t.st !== 'fire') t.tg = null;
    const q = t.tg, D = this.G.lvl; t.T -= dt; let off = 9;
    if (q && q.hp > 0) {
      let ax = q.x, az = q.z, ay = q.y + (q.chest || 1.15); const ds = Math.hypot(ax - t.x, az - t.z);
      // it has heard the champions before, so it leads them. It has never heard you.
      if (q !== G.p && q.vx !== undefined) { ax += q.vx * ds / 44; az += q.vz * ds / 44; }
      const want = Math.atan2(t.x - ax, t.z - az), lock = t.k === 'laser' && t.st === 'wind' && t.T < .38, sp = d.turn * (t.st === 'fire' ? .55 : t.st === 'wind' ? .8 : 1) * (t.side ? 1.7 : 1); if (!lock) { t.yaw = turn(t.yaw, want, sp * dt); t.pitch = damp(t.pitch, clamp(Math.atan2(ay - t.y - d.h, ds), -.7, .8) + (t.k === 'rack' ? .5 : 0), 5, dt); } off = Math.abs(wrapA(want - t.yaw));
    } else { t.yaw = turn(t.yaw, t.home + Math.sin(G.t * .5 + t.i * 2) * .9, d.turn * .3 * dt); t.pitch = damp(t.pitch, 0, 2, dt); }
    const fx = -Math.sin(t.yaw), fz = -Math.cos(t.yaw), cp = Math.cos(t.pitch), y = t.y + d.h, mx = t.x + fx * 1.2, mz = t.z + fz * 1.2, my = y + Math.sin(t.pitch) * 1.2; t.mz = [mx, my, mz];
    switch (t.st) {
      case 'idle': t.glow = damp(t.glow, 0, 6, dt); if (q && t.see && t.T <= 0 && off < .3 && (t.side || q !== G.p || this.tok < 2 + G.hard)) { if (q === G.p) this.tok++; t.st = 'wind'; t.T = d.wind * (t.side ? .6 : 1); sfx(t.k === 'laser' ? 'laserup' : 'wind', { x: t.x, z: t.z }); if (!t.side && q === G.p) G.cue('turret'); if (t.k === 'clap') t.mk = G.fx.mark(t.x, t.y, t.z, 5, t.side ? '#4aff9a' : '#ff4ac0', t.T, 1); } break;
      case 'wind': t.glow = 1 - t.T / d.wind; t.spin += dt * t.glow * 22; if (t.k === 'laser') { const l = t.T < .38, w = G.L.ray(mx, my, mz, fx * cp, Math.sin(t.pitch), fz * cp, d.range, t.box), e = w ? w.t : d.range; G.fx.streak(mx, my, mz, mx + fx * cp * e, my + Math.sin(t.pitch) * e, mz + fz * cp * e, t.side ? '#4affc0' : l ? '#ff2a3a' : t.glow > .5 ? '#ffc02a' : '#4aff6a', l ? .05 : .022, .02); }
        if (t.T <= 0) { t.st = 'fire'; t.T = d.burst || .3; t.n = d.shots || 0; t.bt = 0; if (t.k === 'clap') { sfx('tclap', { x: t.x, z: t.z }); G.fx.boom(t.x, t.y + .4, t.z, 2, t.side ? '#4aff9a' : '#ff6ac8', .5); this.ring(t.x, t.y, t.z, d.range, d.dmg, t.side, t.box); G.p.shake = Math.min(1, G.p.shake + clamp(1 - Math.hypot(G.p.x - t.x, G.p.z - t.z) / 30) * .5); t.kick = 2; } if (t.k === 'laser') this.laser(t, mx, my, mz, fx * cp, Math.sin(t.pitch), fz * cp); } break;
      case 'fire': t.glow = 1; t.spin += dt * 24; t.bt -= dt;
        if (t.k === 'gerald' && t.bt <= 0) { t.bt = 1 / d.rate; t.kick = .5; const s = d.spread * (t.side ? .6 : 1); this.G.shot({ k: 'slug', x: mx, y: my, z: mz, vx: fx * cp * 44 + rnd(-s, s) * 44, vy: Math.sin(t.pitch) * 44 + rnd(-s, s) * 44, vz: fz * cp * 44 + rnd(-s, s) * 44, dmg: d.dmg * (t.side ? 3.2 : 1), side: t.side ? 2 : 0, life: 1.4, c: t.side ? '#4affa0' : '#ff5a3a', by: t }); sfx('tgun', { x: t.x, z: t.z }); G.fx.put(mx, my, mz, { c: '#ffb05a', s: .9, s1: .2, life: .05, hot: 2.6 }); }
        if (t.k === 'paint' && t.bt <= 0) { t.bt = 1 / d.rate; const s = d.spread; this.G.shot({ k: 'goo', x: mx, y: my, z: mz, vx: (fx * cp + rnd(-s, s)) * 21, vy: (Math.sin(t.pitch) + rnd(-s, s)) * 21 + 2.6, vz: (fz * cp + rnd(-s, s)) * 21, g: 9, dmg: d.dmg * (t.side ? 3 : 1), side: t.side ? 2 : 0, life: 1.3, c: t.side ? '#4affa0' : '#d04aff', by: t }); sfx('paint', { x: t.x, z: t.z }); }
        if (t.k === 'rack' && t.n > 0 && t.bt <= 0) { t.bt = .26; t.n--; t.T = .4; t.kick = 1; if (q) { const a = rnd(0, 7), r = t.n === d.shots - 1 ? 0 : rnd(1.5, 5.5); G.lob({ x: mx, y: my + .3, z: mz }, { x: q.x + Math.cos(a) * r + (q === G.p ? G.p.vx * .5 : 0), z: q.z + Math.sin(a) * r + (q === G.p ? G.p.vz * .5 : 0), y: q.y }, d.dmg * (t.side ? 3 : 1), d.splash, 1.9, 'rocket', t.side ? 2 : 0); } sfx('rocket', { x: t.x, z: t.z }); }
        if (t.T <= 0) { t.st = 'rest'; t.T = d.rest * (t.side ? .8 : 1) * rnd(.85, 1.2); } break;
      default: t.glow = damp(t.glow, 0, 4, dt); if (t.T <= 0) { t.st = 'idle'; t.T = rnd(0, .3); }
    }
  }
  laser(t, x, y, z, dx, dy, dz) { const G = this.G, w = G.L.ray(x, y, z, dx, dy, dz, t.d.range, t.box), e = w ? w.t : t.d.range; t.kick = 2; sfx('laser', { x: t.x, z: t.z }); G.fx.streak(x, y, z, x + dx * e, y + dy * e, z + dz * e, t.side ? '#4affa0' : '#ff3a4a', .22, .28); if (w) G.fx.boom(x + dx * e, y + dy * e, z + dz * e, .9, '#ff5a4a', .4); const near = q => { const lx = q.x - x, ly = q.y + (q.chest || 1.2) - .2 - y, lz = q.z - z, b = lx * dx + ly * dy + lz * dz; return b > 0 && b < e + .6 && Math.hypot(lx - dx * b, (ly - dy * b) * .5, lz - dz * b) < .72; }; for (const q of t.side ? G.foes.l.filter(f => !f.side) : [G.p, ...G.crew.l, ...G.foes.l.filter(f => f.side)]) if (near(q)) G.harm(q, t.d.dmg * (t.side ? 5 : 1), t); }
  touch(ox, oy, oz, dx, dy, dz, max, pad, out) {
    const sp = (cx, cy, cz, r) => { const lx = cx - ox, ly = cy - oy, lz = cz - oz, b = lx * dx + ly * dy + lz * dz; if (b < 0 || b > max + r) return -1; const q = lx * lx + ly * ly + lz * lz - b * b; return q > r * r ? -1 : Math.max(0, b - Math.sqrt(r * r - q)); };
    for (const t of this.l) { if (t.side || t.hp <= 0) continue; const y = t.y + t.d.h, k = sp(t.kx, y, t.kz, .4 + pad * .5), h = sp(t.x, y, t.z, .64 + pad), b = sp(t.x, t.y + .75, t.z, .88 + pad); const s = [k, h, b].filter(v => v >= 0); if (!s.length) continue; const m = Math.min(...s); if (m > max) continue; const key = k >= 0 && k <= m + .12, front = -(dx * -Math.sin(t.yaw) + dz * -Math.cos(t.yaw)); out.push({ t: m, u: t, key, plate: !key && front > .35, x: ox + dx * m, y: oy + dy * m, z: oz + dz * m }); }
  }
  draw() { const n = {}; for (const k in this.m) n[k] = 0; for (const t of this.l) { const m = this.m[t.k], i = n[t.k]++, A = m.geometry.attributes.iA.array, B = m.geometry.attributes.iB.array, j = i * 4; O.position.set(t.x, t.y, t.z); O.rotation.set(0, 0, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); A[j] = t.yaw; A[j + 1] = t.pitch; A[j + 2] = t.spin; A[j + 3] = t.kick; B[j] = t.flash; B[j + 1] = t.glow; B[j + 2] = t.hp <= 0 ? 1 : 0; B[j + 3] = t.side; } for (const k in this.m) { const m = this.m[k]; m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.iA.needsUpdate = m.geometry.attributes.iB.needsUpdate = true; } }
  dispose() { for (const k in this.m) this.G.gfx.scene.remove(this.m[k]); for (const a of this.amps) this.G.gfx.scene.remove(a.m); this.ampM.dispose(); }
}
