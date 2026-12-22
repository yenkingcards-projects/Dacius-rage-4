// XP: ducks drop gems, gems fly to you, and every level is a pick of three (PERKS in data.js). It starts over at each outpost.
import { T, skin, instanced } from './gfx.js';
import { GEM_GEO } from './models.js';
import { PERKS, xpNeed } from './data.js';
import { sfx } from './audio.js';
import { buzz } from './input.js';
import { damp } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random(), O = new T.Object3D(), MAX = 70, COL = [new T.Color('#5ad8ff'), new T.Color('#7dff6a'), new T.Color('#ff5ad0')]; let mesh = null;
export class Loot {
  constructor(G) { this.G = G; this.l = []; this.xp = 0; this.lv = 1; this.owed = 0; this.wait = 0; this.got = {}; mesh = mesh || instanced(GEM_GEO(), skin({ rough: .25, metal: .1, env: 1.4 }), MAX, false, false); this.m = mesh; mesh.count = 0; mesh.frustumCulled = false; G.gfx.scene.add(mesh); }
  get need() { return xpNeed(this.lv); }
  // v XP, split into a few gems. Blue is small, green is more, pink is a lot
  drop(x, y, z, v) { const n = v > 10 ? 4 : v > 5 ? 2 : 1; for (let i = 0; i < n; i++) { if (this.l.length >= MAX) { this.l[Math.random() * this.l.length | 0].v += v / n; continue; } const a = rnd(0, 7); this.l.push({ x, y, z, vx: Math.cos(a) * rnd(1, 3), vy: rnd(3, 5.5), vz: Math.sin(a) * rnd(1, 3), v: v / n, t: rnd(0, .2), go: 0, ph: rnd(0, 6) }); } }
  add(v) { this.xp += v; while (this.xp >= this.need) { this.xp -= this.need; this.lv++; this.owed++; this.wait = .45; this.G.hud.level(this.lv); sfx('level'); buzz([15, 30, 15]); this.G.fx.many(18, this.G.p.x, this.G.p.y + .6, this.G.p.z, 5, { k: 4, c: '#ffd04a', s: .16, life: .8, up: 3, spin: 5, hot: 1.5 }); } }
  // three you have not maxed out
  deal() { const l = PERKS.filter(p => (this.got[p.id] || 0) < p.max), o = []; while (o.length < 3 && l.length) o.push(l.splice(Math.random() * l.length | 0, 1)[0]); return o; }
  take(p) { if (!p) return; this.got[p.id] = (this.got[p.id] || 0) + 1; p.on(this.G.p); this.G.hud.say(p.name, 1); sfx('buy'); }
  update(dt) {
    const G = this.G, p = G.p, all = G.st === 'shut' || G.st === 'jump' || G.boss && G.boss.over; let n = 0;
    for (let i = this.l.length - 1; i >= 0; i--) {
      const g = this.l[i]; g.t += dt; const dx = p.x - g.x, dy = p.y + .8 - g.y, dz = p.z - g.z, d = Math.hypot(dx, dy, dz);
      if (!g.go && g.t > .45 && !p.dead && (all || d < 5 * p.up.pull || g.t > 14 && d < 40)) g.go = 1;
      if (g.go) { g.go += dt; const s = 7 + g.go * g.go * 13, k = Math.min(1, s * dt / Math.max(.01, d)); g.x += dx * k; g.y += dy * k; g.z += dz * k; if (d < .8 || k >= 1) { this.l.splice(i, 1); this.add(g.v); sfx('gem'); continue; } }
      else { g.vy -= 14 * G.grav * dt; g.vx = damp(g.vx, 0, 2, dt); g.vz = damp(g.vz, 0, 2, dt); g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt; const f = G.L.floor(g.x, g.z, g.y + .4, .1) + .3; if (g.y < f) { g.y = f; g.vy = Math.abs(g.vy) > 2 ? -g.vy * .35 : 0; } }
      O.position.set(g.x, g.y + Math.sin(g.t * 3 + g.ph) * .06, g.z); O.rotation.set(0, g.t * 2.6 + g.ph, 0); O.scale.setScalar(g.v > 6 ? 1.7 : g.v > 3.5 ? 1.35 : 1.05); O.updateMatrix(); this.m.setMatrixAt(n, O.matrix); this.m.setColorAt(n, COL[g.v > 6 ? 2 : g.v > 3.5 ? 1 : 0]); n++;
    }
    this.m.count = n; this.m.visible = n > 0; if (n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
    // a level is owed: open the pick at the first quiet moment
    if (this.owed && (this.wait -= dt) <= 0 && !p.dead && !G.failT && !G.calm && !G.over && !G.champ && (G.st === 'push' || G.st === 'hold' || G.st === 'anchor' || G.boss && G.boss.st === 'run')) { const l = this.deal(); this.owed--; this.wait = .5; if (!l.length) return; if (G.bot || !G.o.onPick) this.take(l[0]); else G.o.onPick(l, q => this.take(q), this.lv - this.owed); }
  }
  dispose() { this.G.gfx.scene.remove(this.m); this.m.count = 0; }
}
