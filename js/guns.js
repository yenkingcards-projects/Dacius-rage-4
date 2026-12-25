// What each gun does when it goes off, and everything of yours that flies.
import { T, skin, instanced } from './gfx.js';
import { SHOT_GEO } from './models.js';
import { sfx } from './audio.js';
import { buzz } from './input.js';
import { S } from './save.js';
import { clamp } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(), PAINTS = ['#3ae0c0', '#ff5ab0', '#ffd04a', '#6a8aff'];
let geo = null;
// 0 stone and the rest, 1 wood, 2 metal, 3 bare ground
const madeOf = b => !b ? 3 : /crate|logs|planks|fence|tower|shed|mill|tree|pine|table|stump|post|sign/.test(b.k) ? 1 : /car|sedan|container|pipe|drum|barrel|gear|lamp|smoker|crane/.test(b.k) ? 2 : 0;

export class Guns {
  constructor(G) { this.G = G; this.b = []; geo = geo || { ball: SHOT_GEO.ball(), loaf: SHOT_GEO.loaf(), rocket: SHOT_GEO.rocket() }; const m = skin({ rough: .6 }); this.mat = m; this.m = {}; for (const k in geo) { this.m[k] = instanced(geo[k], m, 24); G.gfx.scene.add(this.m[k]); } this.o = new T.Object3D(); this.d = new T.Vector3(); this.r = new T.Vector3(); this.u = new T.Vector3(); }
  aim(p, spread) { const d = this.d.copy(p.fwd); if (spread > 0) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * spread; this.r.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); this.u.crossVectors(this.r, d); d.addScaledVector(this.r, Math.cos(a) * r).addScaledVector(this.u, Math.sin(a) * r).normalize(); } return d; }
  fire(p, g) {
    const G = this.G, d = g.d, ex = p.x, ey = p.y + p.eyeY, ez = p.z, up = G.dmgUp * (1 + p.up.dmg), t = p.tip; p.kickV += d.kick * 26 * (p.scope > .5 ? .7 : 1); p.slide = p.q.slide || 0; G.noise(p.x, p.z);
    sfx(g.k === 'gerald' ? 'gerald' : g.k === 'dunker' ? 'dunker' : g.k); if (g.k !== 'mixer') { const big = g.k === 'clapper' || g.k === 'catseye' ? 1.7 : 1, hot = G.dmgUp > 1 ? '#ff6a2a' : '#ffa850', f = p.fwd, rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
      G.gfx.pop(t.x + f.x * 1.1, t.y + f.y * 1.1 + .15, t.z + f.z * 1.1, hot, 5.5 * big, 13, 24); G.fx.put(t.x + f.x * .05, t.y + f.y * .05, t.z + f.z * .05, { k: 8, c: hot, s: rnd(.3, .42) * big, s1: .2 * big, life: .045, hot: 1.7 }); G.fx.put(t.x, t.y, t.z, { c: hot, s: .6 * big, s1: .3, life: .05, hot: .5 });
      this.puff = (this.puff || 0) + 1; if (big > 1 || this.puff % 3 === 0) G.fx.put(t.x + f.x * .1, t.y, t.z + f.z * .1, { k: 3, c: '#d8d4d0', s: .07 * big, s1: .5 * big, life: .55 * big, a: .2 * big, v: [f.x * 1.6 + p.vx * .6, .5, f.z * 1.6 + p.vz * .6], drag: 2.5 });
      if (d.kind === 'ray') G.fx.put(t.x - f.x * .42 + rx * .05, t.y + .03, t.z - f.z * .42 + rz * .05, { k: 5, c: '#ffc860', s: big > 1 ? .034 : .018, st: 2, life: .7, g: -11, spin: 14, hot: 1.3, v: [rx * rnd(1.2, 2.2) + p.vx, rnd(1.4, 2.4), rz * rnd(1.2, 2.2) + p.vz] }); } p.shake = Math.min(1, p.shake + d.kick * 3.4); if (d.kick > .02) buzz(12);
    if (d.kind === 'ray') {
      const n = d.pellets || 1, sp = d.spreadMax ? d.spread + (d.spreadMax - d.spread) * g.spin : d.scope ? d.spread * (1 - p.scope) : d.spread, steady = 1 - p.cr * .4;
      for (let i = 0; i < n; i++) { const v = this.aim(p, sp * steady * (d.scope ? 1 : 1 - p.scope * .4)); this.ray(ex, ey, ez, v, g, g.dmg * up, i, t); }
      if (d.clap) this.clap(p, g);
    } else if (d.kind === 'spray') {
      const c = PAINTS[Math.floor(G.t * 3) % 4]; for (let i = 0; i < 2; i++) { const v = this.aim(p, d.spread); this.b.push({ k: 'paint', x: t.x, y: t.y, z: t.z, vx: v.x * 30 + p.vx * .4, vy: v.y * 30 + 1, vz: v.z * 30 + p.vz * .4, g: 14, life: .62, dmg: g.dmg * up / 2, lv: g.lv, c, gun: g }); }
    } else {
      const v = this.aim(p, d.spread), s = d.speed; // thrown from the middle of the screen so it goes where you look
      this.b.push({ k: d.kind === 'ball' ? 'ball' : 'loaf', x: ex + v.x * .7, y: ey + v.y * .7 - .06, z: ez + v.z * .7, vx: v.x * s, vy: v.y * s + (d.kind === 'ball' ? 1.6 : 3), vz: v.z * s, g: d.kind === 'ball' ? 15 : 16, life: d.kind === 'ball' ? 5 : 9, dmg: g.dmg * up, n: d.bounces + (g.lv > 2 && d.kind === 'ball' ? 2 : 0), mul: 1, lv: g.lv, gun: g, rx: 0, hit: new Set(), t: 0 });
    }
  }
  // one straight shot. Goes through ducks if the gun can.
  ray(ox, oy, oz, v, g, dmg, i, tip) {
    const G = this.G, d = g.d, w = G.L.ray(ox, oy, oz, v.x, v.y, v.z, d.range), wall = w ? { t: w.t, nx: w.nx, ny: w.ny, nz: w.nz, b: w.b } : null, end = wall ? wall.t : d.range; let left = d.pierce && g.lv > 2 ? 5 : 1, last = end;
    const hits = G.touch(ox, oy, oz, v.x, v.y, v.z, end); for (const h of hits) { if (!left) break; const far = d.pellets ? clamp(1.25 - h.t / d.range) : 1; const r = this.land(h, dmg * far, v, g); last = h.t; if (r !== 'air') left--; }
    if (left && wall) { last = wall.t; const x = ox + v.x * last, y = oy + v.y * last, z = oz + v.z * last; if (wall.b && wall.b.amp !== undefined) G.turrets.hitAmp(wall.b.amp, dmg, x, y, z); else if (wall.b && wall.b.k === 'gate') G.fx.put(x, y, z, { c: '#a03cff', s: .8, s1: 1.6, life: .3, hot: 2 }); else if (!d.pellets || i % 2 === 0) { const m = madeOf(wall.b); G.fx.hit(x, y, z, wall.nx, wall.ny, wall.nz, '#ffd9a0', m); if (!wall.b || !wall.b.off) G.fx.hole(x, y, z, wall.nx, wall.ny, wall.nz, m === 2 ? .07 : m === 3 ? .16 : .11); } if (wall.b && wall.b.k === 'barrel') G.barrel(wall.b); }
    if (!d.pellets || i % 2) G.fx.streak(tip.x, tip.y, tip.z, ox + v.x * last, oy + v.y * last, oz + v.z * last, g.k === 'catseye' ? '#ff5a6a' : G.dmgUp > 1 ? '#ff5a1a' : '#ffc070', g.k === 'catseye' ? .035 : .014, g.k === 'catseye' ? .2 : .05);
  }
  land(h, dmg, v, g, o = {}) {
    const G = this.G, d = g.d, hd = g.k === 'catseye' && g.lv > 3 ? 2 : 1, mine = g.crew ? 0 : 1, up = 1 + (mine ? G.p.up.head : 0);
    if (h.f) { const m = h.head ? d.head * up : 1, r = G.foes.hurt(h.f, dmg * m, { head: h.head, vx: v.x, vz: v.z, shove: d.shove || (g.k === 'catseye' ? 4 : .5), mine, x: h.x, y: h.y, z: h.z, rage: h.head ? hd : 1, burn: g.k === 'gerald' && g.lv > 3 && g.spin > .9 }); if (h.head && r !== 'plate' && g.k === 'catseye') g.ammo = Math.min(g.mag, g.ammo + 1); if (mine) G.hud.mark(r === 'plate' ? 'no' : h.head ? 'head' : 'hit'); return r; }
    if (h.u) { const r = G.turrets.hurt(h.u, dmg * (h.key ? up : 1), { key: h.key, plate: h.plate, x: h.x, y: h.y, z: h.z, mine }); if (h.key && g.k === 'catseye' && r) g.ammo = Math.min(g.mag, g.ammo + 1); if (mine) G.hud.mark(!r ? 'no' : h.key ? 'head' : h.plate ? 'no' : 'hit'); return r; }
    if (h.m) { h.m.hit(dmg, h); G.hud.mark('head'); }
  }
  // the Clapper's thunderclap: shoves, and swats shots out of the air
  clap(p, g) {
    const G = this.G, R = g.d.clap, f = p.fwd; G.fx.put(p.tip.x + f.x, p.tip.y + f.y, p.tip.z + f.z, { c: '#5ab0ff', s: .6, s1: 5, life: .2, a: .5, hot: 1.4 });
    for (const q of G.shots.l) if (q.side !== 1) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < R && (dx * f.x + dz * f.z) / l > .5) { q.side = 1; q.vx = f.x * 40; q.vy = f.y * 40; q.vz = f.z * 40; q.dmg *= 6; q.life = 1; sfx('plate'); } }
    if (g.lv > 3) for (const t of G.turrets.l) if (!t.side && Math.hypot(t.x - p.x, t.z - p.z) < R + 1) t.stun = Math.max(t.stun, 1);
  }
  update(dt) {
    const G = this.G, L = G.L, n = { ball: 0, loaf: 0, rocket: 0 };
    for (let i = this.b.length - 1; i >= 0; i--) {
      const b = this.b[i]; b.life -= dt; b.t += dt; b.vy -= b.g * G.grav * dt; let dead = b.life <= 0; const sp = Math.hypot(b.vx, b.vy, b.vz), go = sp * dt;
      if (b.k === 'loaf' && b.down) { this.loaf(b, dt); if (b.off) { this.b.splice(i, 1); continue; } } else if (go > 1e-4) {
        const dx = b.vx / sp, dy = b.vy / sp, dz = b.vz / sp, w = L.ray(b.x, b.y, b.z, dx, dy, dz, go + .2), wt = w ? w.t : 1e9, wn = w ? [w.nx, w.ny, w.nz] : null, wb = w && w.b, h = G.touch(b.x, b.y, b.z, dx, dy, dz, Math.min(go + .2, wt), b.k === 'paint' ? .3 : .22)[0];
        if (h && b.k !== 'loaf' && !(b.hit && b.hit.has(h.f || h.u || h.m))) {
          b.x = h.x; b.y = h.y; b.z = h.z;
          if (b.k === 'paint') { this.splat(b, h); dead = true; } else { b.hit.clear(); b.hit.add(h.f || h.u || h.m); this.land(h, b.dmg * b.mul, { x: dx, y: dy, z: dz }, b.gun); this.bounce(b, [-dx, .4, -dz]); dead = b.n < 0; }
        } else if (w) {
          b.x += dx * (wt - .16); b.y += dy * (wt - .16); b.z += dz * (wt - .16);
          if (wb && wb.amp !== undefined) G.turrets.hitAmp(wb.amp, b.dmg * (b.mul || 1), b.x, b.y, b.z); if (wb && wb.k === 'barrel' && b.k !== 'paint') G.barrel(wb);
          if (b.k === 'paint') { G.fx.put(b.x, b.y, b.z, { k: 6, c: b.c, s: .3, s1: .5, life: 1.2 }); dead = true; } else if (b.k === 'ball') { b.hit.clear(); this.bounce(b, wn); dead = b.n < 0; } else if (wn[1] > .5) { b.down = 1; b.fuse = b.gun.d.fuse; b.vx = b.vy = b.vz = 0; sfx('thud', { x: b.x, z: b.z, v: .4 }); } else { b.vx *= -.3; b.vz *= -.3; }
        } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
      }
      if (b.k === 'paint') { G.fx.put(b.x, b.y, b.z, { k: 6, c: b.c, s: .16, s1: .26, life: .1 }); } else if (!dead || b.k === 'ball') { const m = this.m[b.k], o = this.o; o.position.set(b.x, b.y, b.z); b.rx += dt * 9; o.rotation.set(b.down ? 0 : b.rx, b.rx * .3, 0); o.scale.setScalar(b.k === 'ball' ? 1 + (b.mul - 1) * .07 : b.down ? 1.5 + Math.sin(b.t * 20) * .06 : 1.2); o.updateMatrix(); if (n[b.k] < 24) m.setMatrixAt(n[b.k]++, o.matrix); if (b.k === 'ball' && b.mul > 1) G.fx.put(b.x, b.y, b.z, { c: b.mul > 3 ? '#ff4a1a' : '#ff9a3a', s: .3 + b.mul * .08, s1: .05, life: .22, hot: 1.2 }); }
      if (dead) this.b.splice(i, 1);
    }
    for (const r of G.shots.l) if (this.m[r.k] && n[r.k] < 24) { const o = this.o; o.position.set(r.x, r.y, r.z); o.lookAt(r.x - r.vx, r.y - r.vy, r.z - r.vz); o.scale.setScalar(1.3); o.updateMatrix(); this.m[r.k].setMatrixAt(n[r.k]++, o.matrix); }
    for (const k in n) { this.m[k].count = n[k]; this.m[k].instanceMatrix.needsUpdate = true; }
  }
  // bounce off a surface, then lean toward the nearest duck that can be seen
  bounce(b, n) {
    const G = this.G, d = b.gun.d; const dot = b.vx * n[0] + b.vy * n[1] + b.vz * n[2]; if (dot < 0) { b.vx -= 1.75 * dot * n[0]; b.vy -= 1.75 * dot * n[1]; b.vz -= 1.75 * dot * n[2]; } b.n--; b.mul = Math.min(7.6, b.mul * d.bounceMul); b.x += n[0] * .1; b.y += n[1] * .1; b.z += n[2] * .1; sfx('bounce', { x: b.x, z: b.z }); G.fx.put(b.x, b.y, b.z, { c: '#ff9a3a', s: .3, s1: .9, life: .14, hot: 1.4 });
    if (b.n < 0) { if (b.lv > 3) { G.blast(b.x, b.y, b.z, 4, b.dmg * 2.4, 1); } return; }
    let best = null, bd = 17; const see = (o, y) => { if (b.hit.has(o)) return; const q = Math.hypot(o.x - b.x, o.z - b.z); if (q < bd && G.L.sees(b.x, b.y + .2, b.z, o.x, y, o.z, o.box)) { bd = q; best = [o.x, y, o.z]; } }; for (const f of G.foes.l) if (!f.side && f.hp > 0 && f.born <= 0) see(f, f.y + f.d.eye); if (!best) for (const t of G.turrets.l) if (!t.side && t.hp > 0) see(t, t.y + t.d.h);
    if (best) { const s = 21, tt = Math.max(.12, bd / s); b.vx = (best[0] - b.x) / tt; b.vz = (best[2] - b.z) / tt; b.vy = (best[1] - b.y) / tt + .5 * b.g * G.grav * tt; } else { b.vx *= .8; b.vz *= .8; }
  }
  splat(b, h) { const G = this.G, w = b.gun.d; sfx('splat', { x: b.x, z: b.z }); G.fx.many(2, h.x, h.y, h.z, 3, { k: 6, c: b.c, s: .16, g: -12, life: .4 }); if (h.f) { h.f.wet = 3; h.f.wetK = b.lv > 3 ? 1.5 : w.wet; h.f.paint = b.c; G.foes.hurt(h.f, b.dmg, { mine: 1, vx: 0, vz: 0, x: h.x, y: h.y, z: h.z, soft: 1 }); G.hud.mark('hit'); } else if (h.u) { const u = h.u; u.pt += 3.4; if (u.pt > 34) { u.pt = 0; u.blind = 5; u.st = 'idle'; sfx('power', { x: u.x, z: u.z }); G.hud.say('Turret blinded'); } G.turrets.hurt(u, b.dmg * 1.5, { key: h.key, mine: 1, x: h.x, y: h.y, z: h.z, soft: 1 }); G.hud.mark('hit'); } else if (h.m) h.m.hit(b.dmg, h); }
  loaf(b, dt) {
    const G = this.G, d = b.gun.d; b.fuse -= dt; G.lure = b; b.lure = d.lure; if (Math.random() < dt * 9) G.fx.put(b.x + rnd(-.3, .3), b.y + .3, b.z + rnd(-.3, .3), { k: 3, c: '#fff4dc', s: .2, s1: .7, life: .8, v: [0, 1.4, 0], a: .5 }); if (b.fuse < .5 && !b.beep) { b.beep = 1; sfx('ding', { x: b.x, z: b.z }); }
    if (b.fuse > 0) return; b.off = 1; if (G.lure === b) G.lure = null; G.blast(b.x, b.y + .4, b.z, d.splash, b.dmg, 1, '#ffb03a'); G.fx.many(22, b.x, b.y + .5, b.z, 9, { k: 5, c: '#d99a4a', s: .16, g: -14, life: 1, up: 4, spin: 9 }); if (b.lv > 3) for (const c of [G.p, ...G.crew.l]) if (Math.hypot(c.x - b.x, c.z - b.z) < 14) c.heal(35);
  }
  dispose() { for (const k in this.m) { this.G.gfx.scene.remove(this.m[k]); this.m[k].dispose(); } this.mat.dispose(); }
}
