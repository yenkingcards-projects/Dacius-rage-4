// You: walking, looking, dashing, getting hurt, and the guns in your hands.
import { T, skin } from './gfx.js';
import { GUNS, GUN_MAX, PLAYER as P } from './data.js';
import { GUN_GEO, gild } from './models.js';
import { I, took, poll, buzz } from './input.js';
import { S, gunLv, persist } from './save.js';
import { sfx } from './audio.js';
import { clamp, damp, lerp, wrapA, smooth } from './math.js';
const rnd = (a, b) => a + (b - a) * Math.random();
let gunMat = null, goldMat = null; const gunGeo = {};
// does your gun fire by itself? Touch and keys each remember their own answer
export const autoKey = () => I.touch ? 'auto' : 'autoKey';

export class Player {
  constructor(G, kit) {
    this.G = G; const s = G.L.start; Object.assign(this, { x: s.x, z: s.z, y: G.L.height(s.x, s.z), vx: 0, vy: 0, vz: 0, yaw: Math.atan2(s.x - G.L.points[0].x, s.z - G.L.points[0].z), pitch: 0, hp: P.hp, shield: 0, calm: 9, dashT: 0, dashCd: 0, dx: 0, dz: 0, ground: true, bob: 0, amp: 0, kick: 0, kickV: 0, shake: 0, hurt: 0, slow: 0, fov: 72, scope: 0, safe: [s.x, s.z], dead: false, stepT: 0, fallV: 0, swayX: 0, swayY: 0, dips: 0, bigT: 0, cr: 0, low: false, climb: null, look: null, max: P.hp, troop: S.troop, up: { dmg: 0, mag: 0, rel: 0, spd: 0, dash: 0, head: 0, crew: 0, rage: 0, eat: 0, pull: 1 } });
    if (this.troop === 'bruiser') { this.max += 35; this.hp = this.max; } if (this.troop === 'skater') { this.up.spd = .1; this.up.dash = .35; } if (this.troop === 'balloon') this.up.rel = .4; if (this.troop === 'sniper') this.up.head = .33;
    this.guns = kit.map(k => this.gun(k)); this.cur = 0; this.swapT = 0; gunMat = gunMat || skin({ gun: 1, rough: .45, metal: .25, env: 1.1 }); goldMat = goldMat || skin({ gun: 1, rough: .24, metal: .62, env: 2.1 });
    this.vm = new T.Group(); G.gfx.cam.add(this.vm); this.sb = new T.Mesh(new T.BufferGeometry(), gunMat); this.sm = new T.Mesh(new T.BufferGeometry(), gunMat); this.sb.frustumCulled = this.sm.frustumCulled = false; this.sm.position.set(0, 0, 0); this.sb.layers.set(1); this.sm.layers.set(1); this.vm.add(this.sb, this.sm); this.vm.scale.setScalar(.74); this.show();
    this.tip = new T.Vector3(); this.eyeY = P.eye; this.fwd = new T.Vector3(); this.tgt = null;
  }
  gun(k) { const lv = Math.max(1, gunLv(k)), d = GUNS[k], g = { k, d, lv, dmg: d.dmg * (lv > 1 ? 1.2 : 1), cd: 0, re: 0, spin: 0, idle: 9 }; g.mag = g.ammo = this.magOf(g); return g; }
  magOf(g) { return Math.round((g.d.mag + (g.lv > 2 ? g.d.more || 0 : 0)) * (1 + (this.up ? this.up.mag : 0))); }
  get chest() { return lerp(1.2, .72, this.cr); } // where they aim, from your feet up
  get g() { return this.guns[this.cur]; }
  show() { const k = this.g.k, gold = this.g.lv >= GUN_MAX, id = k + this.troop + gold, q = gunGeo[id] || (gunGeo[id] = gold ? gild(GUN_GEO[k](this.troop)) : GUN_GEO[k](this.troop)); this.sb.material = this.sm.material = gold ? goldMat : gunMat; this.sb.geometry = q.body; this.sm.geometry = q.move; this.q = q; this.sm.position.set(0, 0, 0); this.sm.rotation.set(0, 0, 0); this.spinA = 0; this.slide = 0; }
  swap(i) { if (this.guns.length < 2 || i === this.cur || this.swapT > 0) return; this.nextGun = i; this.swapT = .36; this.g.re = 0; I.aim = false; sfx('swap'); }
  damage(n, x, z, o = {}) {
    if (this.dead || this.dashT > 0 && !o.fall || this.G.over || this.G.calm || this.G.boss?.over) return; n *= this.G.lvl.hurt * Math.max(.6, 1 - this.G.count.down * .08); if (this.G.god) n = 0; this.calm = 0;
    if (this.shield > 0) { const s = Math.min(this.shield, n); this.shield -= s; n -= s; }
    this.hp -= n; this.hurt = Math.min(1, this.hurt + n / 26 + .15); this.shake = Math.min(1, this.shake + n / 40); if (n > 2) { sfx('hurt', { v: Math.min(1, n / 14) }); buzz(18); } if (x !== undefined) this.G.hud.dir(Math.atan2(this.x - x, this.z - z));
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.G.lose(); }
  }
  heal(n) { this.hp = Math.min(this.max, this.hp + n); }
  // ---- once a frame ----
  update(dt, rdt) {
    const G = this.G, L = G.L, [mx, my] = poll(rdt), set = S.set, scoped = this.scope > .5, g = this.g;
    // look
    let sens = set.sens * (1 - this.scope * .68); const a = this.assist(dt);
    if (a && (I.touch || I.pad)) sens *= 1 - .42 * a.k * set.assist; this.yaw -= I.lx * sens; this.pitch -= I.ly * sens * (set.invert ? -1 : 1); this.swayX = damp(this.swayX, clamp(I.lx * 3, -.12, .12), 12, rdt); this.swayY = damp(this.swayY, clamp(I.ly * 3, -.1, .1), 12, rdt); const looking = Math.abs(I.lx) + Math.abs(I.ly) > .0005; I.lx = I.ly = 0;
    if (this.look) this.gaze(rdt);
    if (a && (I.touch || I.pad) && set.assist && (I.fire || this.auto || looking || mx || my)) { const pull = (this.auto || I.fire ? 5.2 : 1.7) * a.k * g.d.assist; this.yaw += clamp(wrapA(a.yaw - this.yaw), -.09, .09) * clamp(pull * rdt); this.pitch += clamp(a.pitch - this.pitch, -.09, .09) * clamp(pull * rdt); }
    this.pitch = clamp(this.pitch, -1.45, 1.45);
    // walk
    const low = G.grav, s = Math.sin(this.yaw), c = Math.cos(this.yaw), run = my < -.85 && !scoped && !I.fire && !this.low ? P.sprint : 1, sp = P.speed * (1 + this.up.spd) * run * (scoped || this.low ? .55 : 1) * (this.slow > 0 ? .55 : 1) * (this.dead ? 0 : 1); this.slow -= dt; let wx = (mx * c + my * s) * sp, wz = (-mx * s + my * c) * sp;
    if (took('crouch') && !this.dead) { this.low = !this.low; sfx('swap'); } this.cr = damp(this.cr, this.low && !this.climb ? 1 : 0, 13, rdt);
    this.dashCd = Math.max(0, this.dashCd - dt * (1 + this.up.dash)); if (took('dash') && this.dashCd <= 0 && !this.dead) { this.low = false; const l = Math.hypot(wx, wz); this.dx = l > .5 ? wx / l : -s; this.dz = l > .5 ? wz / l : -c; this.dashT = P.dashT; this.dashCd = P.dashCd; if (!this.ground) this.vy = Math.max(this.vy, 1.6); sfx('dash'); buzz(8); }
    if (this.dashT > 0) { this.dashT -= dt; this.vx = this.dx * P.dash * (low < 1 ? 1.25 : 1); this.vz = this.dz * P.dash * (low < 1 ? 1.25 : 1); if (this.dashT <= 0) { this.vx *= .5; this.vz *= .5; } }
    else { const k = this.ground ? 13 : 3.2; this.vx = damp(this.vx, wx, k, dt); this.vz = damp(this.vz, wz, k, dt); }
    this.coyote = this.ground ? .12 : (this.coyote || 0) - dt; if (took('jump')) { if (this.low) this.low = false; this.want = .14; } this.want = (this.want || 0) - dt; if (this.want > 0 && this.coyote > 0 && !this.dead) { this.vy = P.jump * (low < 1 ? 1.12 : 1) * (this.troop === 'hooper' ? 1.22 : 1); this.ground = false; this.coyote = this.want = 0; sfx('jump'); }
    this.ladder(wx, wz); if (G.lift) this.vy = damp(this.vy, G.lift, 2, dt); else if (this.climb) this.vy = this.climb.up ? 4.4 : Math.max(this.vy - P.g * dt, -4.6); else this.vy -= P.g * low * dt;
    const n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / .3)); for (let i = 0; i < n; i++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; this.hit = null; L.push(this, this.y, P.r, lerp(1.7, 1.05, this.cr)); this.fence(); }
    this.y += this.vy * dt; const f = L.floor(this.x, this.z, this.y, P.r);
    if (this.y <= f || this.ground && this.vy <= 0 && this.y - f < .5) { if (!this.ground) { const v = -this.vy; this.dips = Math.min(.16, v * .014); if (v > 3) sfx('land', { v: clamp(v / 12, .2, 1) }); } if (f - this.y < 1.2 || this.vy <= 0) { this.y = this.ground ? damp(this.y, f, 22, dt) : f; if (this.y < f - .3) this.y = f; } this.vy = 0; this.ground = true; if (L.walkable(this.x, this.z)) { this.safe[0] = this.x; this.safe[1] = this.z; } } else this.ground = false;
    if (L.isVoid && this.y < Math.min(-6, L.height(...this.safe) - 14)) { this.x = this.safe[0]; this.z = this.safe[1]; this.y = L.height(this.x, this.z) + 1; this.vx = this.vy = this.vz = 0; this.damage(18, undefined, undefined, { fall: 1 }); G.hud.flash('#8a4aff'); sfx('power'); }
    const mv = Math.hypot(this.vx, this.vz); this.amp = damp(this.amp, this.ground ? clamp(mv / 7) : 0, 9, dt); this.bob += mv * dt * 1.28; this.stepT -= mv * dt; if (this.stepT < 0 && this.ground && mv > 2) { this.stepT = 2.5; sfx('step'); }
    // mend
    this.calm += dt; if (this.calm > P.regenWait * (this.troop === 'medic' ? .7 : 1) && !this.dead) this.heal(P.regen * (this.troop === 'medic' ? 1.6 : 1) * dt); if (this.shield > 0 && !G.champ) this.shield = Math.max(0, this.shield - 12 * dt);
    this.hurt = damp(this.hurt, this.hp < 30 ? .4 : 0, 3, rdt); this.shake = damp(this.shake, 0, 5, rdt);
    this.shoot(dt); this.camera(dt, rdt);
  }
  // turn slowly and smoothly to a place: { x, y, z, t: seconds left }
  gaze(dt) { const k = this.look, y = this.y + (this.eyeY || P.eye); k.t -= dt; k.k = Math.min(1, (k.k || 0) + dt * 1.6); const e = 1 - Math.exp(-3.4 * k.k * dt), d = Math.hypot(k.x - this.x, k.z - this.z); this.yaw += wrapA(Math.atan2(this.x - k.x, this.z - k.z) - this.yaw) * e; this.pitch += (clamp(Math.atan2(k.y - y, d), -1.2, k.max || 1.2) - this.pitch) * e; if (k.t <= 0) this.look = null; }
  // walk into a ladder to go up it, stop pushing and you slide down
  ladder(wx, wz) { const was = this.climb; this.climb = null; if (this.dead || this.dashT > 0 || !this.G.L.ladders) return; for (const q of this.G.L.ladders) { const dx = this.x - q.x, dz = this.z - q.z, out = dx * q.nx + dz * q.nz, side = Math.abs(dx * q.nz - dz * q.nx); if (side > .85 || out > 1.15 || out < -.2 || this.y > q.y1 - .02 || this.y < q.y0 - 1.2) continue; const into = -(wx * q.nx + wz * q.nz); if (into > 1.4) { this.climb = { up: 1 }; this.low = false; if (!was) sfx('jump'); if (this.G.t > (this.rung || 0)) { this.rung = this.G.t + .24; sfx('step'); } this.x -= q.nz * (dx * q.nz - dz * q.nx) * .14; this.z += q.nx * (dx * q.nz - dz * q.nx) * .14; } else if (!this.ground) this.climb = { up: 0 }; return; } }
  // keep to the ground you can walk on: hills push you back
  fence() { const L = this.G.L; if (L.isVoid) return; for (let i = 0; i < 2; i++) { const d = L.outside(this.x, this.z) - 1.9; if (d <= 0) return; const gx = L.outside(this.x + .5, this.z) - L.outside(this.x - .5, this.z), gz = L.outside(this.x, this.z + .5) - L.outside(this.x, this.z - .5), l = Math.hypot(gx, gz) || 1; this.x -= gx / l * Math.min(d, 1); this.z -= gz / l * Math.min(d, 1); } }
  // who your aim leans to: { yaw, pitch, k: how close to the middle, d, on: would a shot land }
  assist(dt) {
    const G = this.G, ex = this.x, ey = this.y + (this.eyeY || P.eye), ez = this.z, cp = Math.cos(this.pitch), fx = -Math.sin(this.yaw) * cp, fy = Math.sin(this.pitch), fz = -Math.cos(this.yaw) * cp, g = this.g, max = Math.min(g.d.range * 1.05, 95), cone = this.scope > .5 ? .055 : .13; let best = null, bs = 9;
    const look = (x, y, z, r, o) => { const dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz); if (d > max || d < .2) return; const dot = (dx * fx + dy * fy + dz * fz) / d; if (dot < .9) return; const a = Math.acos(Math.min(1, dot)), w = r / d, s = Math.max(0, a - w); if (s > cone || s + d * .0009 > bs) return; if (o.seen === undefined || o.seenT < G.t) { o.seen = L.sees(ex, ey, ez, x, y, z, o.box); o.seenT = G.t + .14 + Math.random() * .06; } if (!o.seen) return; bs = s + d * .0009; best = { yaw: Math.atan2(-dx, -dz), pitch: Math.asin(dy / d), k: 1 - s / cone, d, on: a < w * 1.15 + .008, o }; }, L = G.L;
    for (const f of G.foes.l) if (!f.side && f.hp > 0 && f.born <= 0) look(f.x, f.y + (g.k === 'catseye' || this.scope > .5 ? f.d.eye : f.d.eye * .62), f.z, f.d.r * .9, f);
    for (const t of G.turrets.l) if (!t.side && t.hp > 0) { const b = t.back(ex, ez) > .1; look(b ? t.kx : t.x, t.y + t.d.h, b ? t.kz : t.z, b ? .36 : .6, t); }
    for (const m of G.marks) if (m.live()) look(m.x, m.y, m.z, m.r * .8, m);
    this.tgt = best; return best;
  }
  shoot(dt) {
    const G = this.G, g = this.g, d = g.d, rage = G.dmgUp > 1; if (took('auto')) { const k = autoKey(); S.set[k] = S.set[k] ? 0 : 1; persist(); G.hud.say('Auto fire ' + (S.set[k] ? 'on' : 'off'), 1); sfx('ui'); } const auto = S.set[autoKey()] || G.bot; if (this.swapT > 0) { const was = this.swapT; this.swapT -= dt; if (was > .18 && this.swapT <= .18) { this.cur = this.nextGun; this.show(); } }
    if (took('swap')) this.swap((this.cur + 1) % this.guns.length); if (took('gun0')) this.swap(0); if (took('gun1')) this.swap(1); if (d.scope ? false : took('aim')) I.aim = I.touch ? false : I.aim; took('aim'); this.scope = damp(this.scope, I.aim && !this.dead && this.swapT <= 0 && g.re <= 0 ? 1 : 0, 13, dt);
    for (const q of this.guns) { q.cd -= dt; q.idle += dt; q.spin = q === g && this.firing ? Math.min(1, q.spin + dt / (d.spin || 1)) : Math.max(0, q.spin - dt * 1.6); }
    this.auto = false; const t = this.tgt; if (auto && t && t.on && !this.dead && t.d < (d.kind === 'spray' ? d.range * .9 : g.k === 'clapper' ? 15 : g.k === 'dunker' ? 38 : d.range) && d.kind !== 'bread' && (g.k !== 'catseye' || this.scope > .8 || t.d < 25)) this.auto = true;
    if (g.re > 0) { g.re -= dt * (rage ? 2 : 1) * (1 + this.up.rel); if (g.re <= 0) { g.ammo = g.mag; sfx('loaded'); } }
    const pull = (I.fire || this.auto) && !this.dead && this.swapT <= 0 && g.re <= 0 && !G.calm; this.firing = pull; if (!pull) this.held = false;
    if (took('reload') && g.ammo < g.mag && this.swapT <= 0) this.reload();
    if (!pull || g.cd > 0) return; if (!d.auto && this.held && !this.auto && !G.bot) return;
    if (g.ammo <= 0) { this.reload(); return; }
    this.held = true; const rate = d.rateMax ? lerp(d.rate, d.rateMax, g.spin) : d.rate; g.cd = 1 / (rate * (rage ? 1.3 : 1)); g.idle = 0; if (!rage) g.ammo--;
    G.guns.fire(this, g); if (g.lv >= GUN_MAX && Math.random() < .3) G.fx.put(this.tip.x, this.tip.y, this.tip.z, { k: 4, c: '#ffd75a', s: .05, life: .35, v: [rnd(-1, 1), rnd(0, 1.6), rnd(-1, 1)], spin: 6, hot: 2 });
  }
  idle(s) { return this.g.idle < s; } // did you fire in the last s seconds
  reload() { const g = this.g; if (g.re > 0) return; g.re = g.d.reload; I.aim = false; sfx('reload'); }
  camera(dt, rdt) {
    const G = this.G, C = G.gfx.cam, g = this.g, d = g.d; if (g.ammo <= 0 && g.re <= 0 && g.cd < 0 && this.swapT <= 0) this.reload();
    this.kickV += (-this.kick * 190 - this.kickV * 20) * dt; this.kick += this.kickV * dt; this.dips = damp(this.dips, 0, 9, dt); const st = S.set.steady ? 0 : 1, sh = this.shake * this.shake * S.set.shake * (st ? 1 : .3), b = Math.sin(this.bob * 2) * .032 * this.amp * (1 - this.scope) * st, t = G.t * 31; // steady camera: the world never bobs, rolls or zooms on its own, only the hands move
    const ly = this.dead ? .5 : lerp(P.eye, P.low, this.cr); this.eyeY = damp(this.eyeY || ly, ly, this.dead ? 6 : 18, rdt); C.position.set(this.x + Math.cos(this.yaw) * Math.sin(this.bob) * .025 * this.amp * st, this.y + this.eyeY + b - this.dips * (st ? 1 : .25), this.z); C.rotation.set(this.pitch + this.kick * (st ? .5 : .2) + Math.sin(t) * sh * .03, this.yaw + Math.sin(t * 1.3 + 1) * sh * .03, Math.sin(t * .9) * sh * .03 - (this.dead && st ? .5 : 0) - this.swayX * .06 * st);
    const base = (C.aspect < 1 ? 6 : 0) + S.set.fov, want = lerp(base + (this.dashT > 0 ? 9 * st : 0) + (G.fovUp || 0) * (st ? 1 : .3), d.scope || 52, smooth(0, 1, this.scope)); this.fov = damp(this.fov, want, 14, rdt); if (Math.abs(C.fov - this.fov) > .02) { C.fov = this.fov; C.updateProjectionMatrix(); } C.updateMatrixWorld();
    // hands
    const sw = this.swapT > 0 ? 1 - Math.abs(this.swapT / .18 - 1) : 0, re = g.re > 0 ? Math.sin(clamp(1 - g.re / d.reload) * Math.PI) : 0, wide = C.aspect < 1 ? .1 : .19, sc = smooth(0, 1, this.scope), k = this.kick; this.vm.visible = !(d.scope && sc > .82) && !this.dead && !G.noHands;
    this.vm.position.set(lerp(wide, 0, sc) - this.swayX * .25 + Math.cos(this.bob) * .009 * this.amp, lerp(-.17, -.105, sc) + this.swayY * .2 - Math.abs(Math.sin(this.bob)) * .012 * this.amp - sw * .3 - re * .1 - this.dips * .3 - clamp(this.vy * .004, -.03, .03), lerp(-.34, -.3, sc) + k * 1.3); this.vm.rotation.set(k * 2.2 - re * .55 - sw * .7 , this.swayX * .7 + lerp(.04, 0, sc), re * .5 + this.swayX * .8);
    if (g.k === 'gerald' || g.k === 'mixer') { this.spinA += (g.spin * 30 + (g.idle < .1 ? 6 : 0)) * dt; this.sm.rotation.z = this.spinA; } else { this.slide = damp(this.slide, 0, 13, dt); this.sm.position.set(0, this.q.up ? -this.slide : 0, this.q.up ? 0 : this.slide); if (g.k === 'dunker' || g.k === 'bread') this.sm.visible = g.ammo > 0 || g.re < .3 && g.re > 0; else this.sm.visible = true; } if (g.k === 'gerald' || g.k === 'mixer') { this.sm.visible = true; this.sm.position.set(0, 0, 0); } else this.sm.rotation.z = 0;
    if (g.k === 'gerald' || g.k === 'mixer') { const y = g.k === 'mixer' ? -.01 : 0; this.sm.position.y = y - y * Math.cos(this.spinA); this.sm.position.x = y * Math.sin(this.spinA); }
    this.vm.updateMatrixWorld(true); this.tip.set(...this.q.tip).applyMatrix4(this.vm.matrixWorld); C.getWorldDirection(this.fwd);
  }
  dispose() { this.G.gfx.cam.remove(this.vm); }
}
export { rnd };
