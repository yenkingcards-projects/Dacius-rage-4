// The Cuckoo: a clock the size of a house that starts the day again.
// Its hands race to twelve. Knock both weights down and it jams with its door open. Hit the bird, not the clock.
import { T, U, SKY, skin } from './gfx.js';
import { clockGeo } from './models.js';
import { sfx, music } from './audio.js';
import { clamp, damp, lerp, smooth } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random();
export class Cuckoo {
  constructor(G) {
    this.G = G; const c = G.L.points[2], q = clockGeo(); this.x = c.x; this.z = c.z - 34; this.y = c.y - 7.5; this.geo = q; this.mat = skin({ rough: .6 }); const g = this.g = new T.Group(), M = k => { const m = new T.Mesh(q[k], this.mat); m.castShadow = k === 'body'; m.receiveShadow = true; m.frustumCulled = false; return m; }; this.b = {}; for (const k of ['body', 'hour', 'min', 'doorL', 'doorR', 'bird', 'pend']) g.add(this.b[k] = M(k)); this.cones = [-1, 1].map(s => { const m = M('cone'); m.position.set(s * 9.6, 9, 4); g.add(m); return { m, s, hp: 0, max: 0, y: 9 }; });
    this.b.hour.position.set(0, 11.6, 3.9); this.b.min.position.set(0, 11.6, 4.05); this.b.doorL.position.set(-1.95, 19, 3.9); this.b.doorR.position.set(1.95, 19, 3.9); this.b.bird.position.set(0, 18.4, .5); this.b.pend.position.set(0, 6.4, 1); g.position.set(this.x, this.y - 40, this.z); G.gfx.scene.add(g);
    this.max = this.hp = 2300 * G.lvl.hp; this.t = 0; this.rise = 0; this.clock = 0; this.open = 0; this.out = 0; this.st = 'rise'; this.phase = 1; this.atk = 4; this.jam = 0; this.sw = 0; this.flash = 0; this.arm = 1;
    const self = this; this.bird = { x: this.x, y: 0, z: 0, r: 2.1, live: () => self.out > .7 && self.hp > 0 && !self.over, hit: n => self.hurt(n) }; G.marks.push(this.bird);
    for (const k of this.cones) { const mk = { x: this.x + k.s * 9.6, y: 0, z: this.z + 4, r: 1.7, live: () => k.hp > 0 && self.st === 'run', hit: n => { k.hp -= n; k.hit = 1; sfx('key', { x: mk.x, z: mk.z }); G.fx.many(4, mk.x, mk.y, mk.z, 5, { k: 2, c: '#ff5ad0', s: .14, st: 3, g: -9, life: .3, hot: 3 }); if (k.hp <= 0) { G.fx.boom(mk.x, mk.y, mk.z, 3, '#ff5ad0', 1.4); sfx('boom'); G.addRage(12); if (self.cones.every(q => q.hp <= 0)) self.jamIt(11); } } }; k.mk = mk; G.marks.push(mk); }
  }
  wind() { const n = this.phase; for (const k of this.cones) { k.max = k.hp = (120 + n * 40) * this.G.lvl.hp; } this.clock = 0; this.span = 30 - n * 3; this.st = 'run'; }
  jamIt(s) { this.st = 'jam'; this.jam = s; sfx('crack'); this.G.hud.say('Hit the bird!', 1); this.G.cue('boss2'); this.G.p.shake = .7; }
  stagger(k) { if (this.st === 'run') { for (const c of this.cones) c.hp = 0; this.jamIt(7 * k); } else if (this.st === 'jam') this.jam += 3 * k; }
  hurt(n) { const G = this.G; if (this.over) return; this.hp = Math.max(this.arm ? this.floor() : 0, this.hp - n * (G.allin ? 1.6 : 1)); this.flash = 1; sfx('head', { x: this.x, z: this.z }); G.addRage(n * .012); G.fx.many(3, this.bird.x + rnd(-1, 1), this.bird.y + rnd(-1, 1), this.bird.z + 1, 5, { k: 1, c: '#8ab0ff', s: .4, st: 1.7, g: -4, drag: 2, life: 1.1, spin: 5, flo: 1 }); if (this.hp <= this.floor() && this.phase < 3) this.next(); if (this.hp <= 0) this.end(); }
  floor() { return this.phase < 3 ? this.max * (1 - this.phase / 3) : 0; }
  next() { const G = this.G; this.phase++; this.st = 'shut'; this.jam = 1.6; G.cue(this.phase === 2 ? 'boss3' : 'allin', 1); G.hud.banner(this.phase === 2 ? 'IT WINDS ITSELF UP' : 'EVERYBODY IN', ''); sfx('bell'); if (this.phase === 3) { G.allin = 1; G.rage = 100; G.champs2.allIn(); } G.pts(this.phase === 2 ? 'waddler*5 gunner*2' : 'waddler*6 knight*1', 1); }
  end() { const G = this.G; this.over = 1; this.st = 'end'; this.t = 0; G.hush(); sfx('boom'); sfx('crack'); G.slow = 2; G.p.shake = 1; G.cue('boss4', 1); G.gfx.F.uCA.value = .8; for (let i = 0; i < 6; i++) G.fx.boom(this.x + rnd(-6, 6), this.y + rnd(6, 22), this.z + 4, 4, i % 2 ? '#ffd04a' : '#8ab0ff'); }
  // a wave along the ground: jump it
  thump() { const G = this.G, c = G.L.points[2]; sfx('tclap'); G.turrets.ring(c.x, c.y, c.z - 22, 52, 17, 0, null, 14); G.p.shake = Math.min(1, G.p.shake + .3); }
  update(dt) {
    const G = this.G, b = this.b; this.t += dt; this.flash = damp(this.flash, 0, 8, dt);
    if (this.st === 'rise') { this.rise = Math.min(1, this.rise + dt / 4); G.p.shake = Math.max(G.p.shake, .35 * (1 - this.rise) + .1); if (this.rise >= 1) { G.cue('boss1', 1); this.wind(); music(3); sfx('cuckoo'); } }
    if (this.st === 'run') {
      const was = Math.floor(this.clock * 12); this.clock += dt / this.span; if (Math.floor(this.clock * 12) !== was) sfx(was % 2 ? 'tock' : 'tickk'); this.atk -= dt;
      if (this.atk <= 0) { const k = this.last = ((this.last || 0) + 1) % 3; this.atk = 5.6 - this.phase * .7; if (k === 0) this.thump(); else if (k === 1) { const p = G.p; for (let i = 0; i < 3 + this.phase; i++) { const a = rnd(0, 7), r = i ? rnd(2, 8) : 0; G.lob({ x: this.x + rnd(-6, 6), y: this.y + 24, z: this.z + 3 }, { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, y: p.y }, 20, 3.2, 1.8 + i * .12, 'rocket', 0); } sfx('rocket'); } else if (G.foes.foes < 5) G.pts(['waddler*4', 'waddler*3 gunner*2', 'knight*1 gunner*2'][this.phase - 1], 1); }
      if (this.clock >= 1) { // Tuesday again
        this.clock = 1; this.st = 'cuckoo'; this.jam = 5.5; this.cu = 0; G.hud.banner('CUCKOO', 'It is Tuesday'); }
    } else if (this.st === 'cuckoo') { this.jam -= dt; this.cu -= dt; if (this.cu <= 0 && this.jam > 1.4) { this.cu = 1.3; sfx('cuckoo'); this.thump(); } if (this.jam <= 0) { this.st = 'shut'; this.jam = 1; } } else if (this.st === 'jam') { this.jam -= dt; this.clock += Math.sin(this.t * 40) * .0009; if (Math.random() < dt * 14) G.fx.put(this.x + rnd(-3, 3), this.y + 19 + rnd(-2, 2), this.z + 5, { k: 2, c: '#ffd04a', s: .2, st: 3, life: .4, hot: 3, g: -9, v: [rnd(-4, 4), rnd(0, 5), 3] }); if (this.jam <= 0) { this.st = 'shut'; this.jam = 1; } } else if (this.st === 'shut') { this.jam -= dt; if (this.jam <= 0) { if (this.phase === 3 && !this.last3) { this.last3 = 1; this.st = 'run'; this.clock = .5; for (const c of this.cones) c.hp = 0; this.jamIt(20); } else this.wind(); } }
    const outT = this.st === 'jam' || this.st === 'cuckoo' ? 1 : 0; this.out = damp(this.out, this.st === 'end' ? .5 : outT, 5, dt); if (outT > this.wasOut && this.st === 'jam') sfx('cuckoo'); this.wasOut = outT;
    // pose
    const g = this.g, k = smooth(0, 1, this.rise); g.position.y = lerp(this.y - 42, this.y, k) + Math.sin(this.t * .7) * .25; g.rotation.z = Math.sin(this.t * .9) * .012 * this.phase; if (this.over) { g.position.y -= Math.max(0, this.t - 4) ** 2 * .8; g.rotation.z += this.t * .02; }
    const a = -this.clock * Math.PI * 2; b.min.rotation.z = this.over ? b.min.rotation.z : a; b.hour.rotation.z = this.over ? b.hour.rotation.z : -.5236 * (11 + this.clock); b.pend.rotation.z = this.over ? damp(b.pend.rotation.z, 0, 2, dt) : Math.sin(this.t * (2 + this.phase)) * .5; b.doorL.rotation.y = -this.out * 2; b.doorR.rotation.y = this.out * 2; b.bird.position.z = .5 + this.out * 6.4; b.bird.rotation.x = this.out > .5 && !this.over ? Math.sin(this.t * 7) * .22 : .3 * this.out; b.bird.scale.setScalar(1.12 + this.flash * .09); this.bird.y = g.position.y + 19.4; this.bird.z = this.z + 7.6;
    for (const c of this.cones) { c.hit = damp(c.hit || 0, 0, 7, dt); const live = c.hp > 0, y = live ? 9 + Math.sin(this.t + c.s) * .8 - this.clock * 3 : -30; c.y = damp(c.y, y, live ? 3 : 1.6, dt); c.m.position.y = c.y; c.m.scale.setScalar(1.25 + c.hit * .12); c.mk.y = g.position.y + c.y - .7; }
    // sunrise
    if (this.over) { const s = smooth(1.5, 8, this.t), C = this.C || (this.C = { t: new T.Color('#4a7ac8'), m: new T.Color('#ffb06a'), l: new T.Color('#ffd890'), f: new T.Color('#e8a878'), s: new T.Color('#ffc27a') }); G.gfx.F.uCA.value = damp(G.gfx.F.uCA.value, 0, 2, dt); SKY.uTop.value.lerp(C.t, s * dt); SKY.uMid.value.lerp(C.m, s * dt); SKY.uLow.value.lerp(C.l, s * dt); SKY.uStars.value = damp(SKY.uStars.value, 0, s, dt); U.uFog.value.lerp(C.f, s * dt); U.uFogSun.value.lerp(C.s, s * dt); U.uSunCol.value.lerp(C.s, s * dt); G.gfx.sun.color.copy(U.uSunCol.value); G.gfx.sun.intensity = lerp(1.9, 3.6, s); U.uSun.value.lerp(this.sd || (this.sd = new T.Vector3(.1, .16, -1).normalize()), s * dt).normalize(); if (this.t > 10.5 && !this.fin) { this.fin = 1; G.win(); } }
  }
  dispose() { this.G.gfx.scene.remove(this.g); for (const k in this.geo) this.geo[k].dispose(); this.mat.dispose(); }
}
