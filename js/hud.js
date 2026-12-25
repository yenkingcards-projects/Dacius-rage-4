// What you see over the fight: health, ammo, the goal, the radio, hit marks, and pointers to things off screen.
import { WHO } from './story.js';
import { CHAMPS, GUN_MAX, RAGE_FULL } from './data.js';
import { autoKey } from './player.js';
import { S } from './save.js';
import { I } from './input.js';
import { FACE, GUNPIC } from './faces.js';
import { T } from './gfx.js';
import { sfx } from './audio.js';
import { clamp, wrapA, damp } from './math.js';
const $ = s => document.querySelector(s), txt = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, cls = (e, c, on) => { on = !!on; const k = '_' + c; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } }, sty = (e, p, v) => { const k = '$' + p; if (e[k] !== v) { e[k] = v; e.style.setProperty(p, v); } };
export class Hud {
  constructor() { this.e = {}; for (const i of ['hud', 'cross', 'hm', 'dirs', 'marks', 'goalt', 'bar', 'barf', 'state', 'hexes', 'hp', 'hpf', 'shf', 'ammo', 'gunpic', 'heat', 'radio', 'rface', 'rwho', 'rtext', 'banner', 'bt', 'bs', 'say', 'combo', 'goo', 'flash', 'fail', 'ultc', 'ultn', 'ultp', 'ultf', 'boss', 'bossf', 'rage', 'rager', 'ragef', 'scope', 'dashr', 'pagen', 'xpf', 'lv', 'autop', 'gun', 'bubs']) this.e[i] = $('#' + i); this.q = []; this.rT = 0; this.m = [...Array(16)].map(() => { const d = document.createElement('div'); d.className = 'mk'; d.innerHTML = '<i></i><b></b>'; this.e.marks.append(d); d.b = d.lastChild; d.i = d.firstChild; return d; }); this.v = new T.Vector3(); this.pool = [...Array(4)].map(() => { const d = document.createElement('div'); d.className = 'dir'; this.e.dirs.append(d); return d; }); this.di = 0; this.bb = [...Array(3)].map(() => { const d = document.createElement('div'); d.className = 'bub'; d.innerHTML = '<img alt=""><p></p>'; this.e.bubs.append(d); d.p = d.lastChild; d.i = d.firstChild; return d; }); }
  start(G) { this.G = G; this.q = []; this.rT = 0; const e = this.e; e.hud.hidden = false; for (const k of ['radio', 'banner', 'say', 'combo', 'fail', 'ultc', 'pagen']) e[k].classList.remove('on'), e[k]._on = false; for (const d of this.bb) { d.c = null; d.className = 'bub'; } for (const m of this.m) { m.id = null; m._c = m.className = 'mk'; } this.bars(0); e.boss.hidden = true; e.goo.style.opacity = e.flash.style.opacity = 0; this.gooT = 0; e.hexes.innerHTML = G.L.points.map(p => `<s><u></u><em>${p.name}</em></s>`).join(''); this.hx = [...e.hexes.children]; const c = CHAMPS[G.champId]; e.ragef.src = FACE[G.champId]; document.documentElement.style.setProperty('--ch', c.color); this.full(0); this.cap(0, 0, ''); this.gk = ''; }
  stop() { this.e.hud.hidden = true; this.G = null; }
  pop(k, ms) { const e = this.e[k]; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(e._to); if (ms) e._to = setTimeout(() => e.classList.remove('on'), ms); }
  dir(a) { const d = this.pool[this.di = (this.di + 1) % 4]; d.a = a; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  flash(c) { const f = this.e.flash; f.style.background = c; f.style.transition = 'none'; f.style.opacity = .8; void f.offsetWidth; f.style.transition = 'opacity .5s'; f.style.opacity = 0; }
  say(t, big) { txt(this.e.say, t); cls(this.e.say, 'big', big); this.pop('say', 1500); }
  mark(k) { const h = this.e.hm; h.className = ''; void h.offsetWidth; h.className = 'on ' + k; }
  // a teammate talks. The bubble stays over their head, or at the edge of the screen on their side
  bubble(c, t) { let d = this.bb.find(q => q.c === c) || this.bb.find(q => !q.c); if (!d) { d = this.bb[0]; for (const q of this.bb) if (q.u < d.u) d = q; } d.c = c; d.u = 1.7 + t.length * .055; d.i.src = FACE[c.k] || FACE.crew; d.p.textContent = t; d.w = 0; d.className = 'bub'; void d.offsetWidth; d.className = 'bub on' + (c.k === 'echo' ? ' ec' : ''); sfx(c.k === 'echo' ? 'etype' : 'talk', { x: c.x, z: c.z }); }
  talk(dt) { for (const d of this.bb) { if (!d.c) continue; d.u -= dt; if (d.u <= 0) { d.c = null; d.className = 'bub'; continue; } const c = d.c, v = this.v.set(c.x, c.y + 2.3 * (c.s || 1), c.z).project(this.G.gfx.cam), W = this.G.gfx.w, H = this.G.gfx.h; let X = v.x, Y = v.y; if (v.z > 1) { X = X > 0 ? -1 : 1; Y = -.1; } d.w = d.w || d.offsetWidth; d.h = d.h || d.offsetHeight; const m = d.w / 2 + 8; const th = I.touch ? 142 : 0; X = clamp((X * .5 + .5) * W, m + 6 + (S.set.lefty ? th : 0), W - m - (S.set.lefty ? 0 : th)); Y = clamp((-Y * .5 + .5) * H, H * .3, H * .62); for (const o of this.bb) if (o !== d && o.c && o.y !== undefined && this.bb.indexOf(o) < this.bb.indexOf(d) && Math.abs(o.x - X) < (o.w + d.w) / 2 && Math.abs(o.y - Y) < 46) Y = o.y - 48; d.x = X; d.y = Y; sty(d, 'transform', `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`); } }
  bars(on) { cls(this.e.hud, 'film', on); }
  level(n) { this.say('Level ' + n + '!', 1); }
  radio(w, t) { this.q.push([w, t]); }
  full(on) { cls(this.e.rage, 'full', on); const u = $('[data-b=ult]'); if (u) u.classList.toggle('full', !!on); if (on) this.say((CHAMPS[this.G.champId] || {}).name + ' is ready', 1); }
  combo(n) { txt(this.e.combo, n + (n > 7 ? ' BONKS!' : ' in a row')); this.pop('combo', 1300); }
  goo() { this.gooT = 1.6; }
  goal(t) { txt(this.e.goalt, t); this.pop('goalt'); }
  bar(k, t, c) { const e = this.e; cls(e.bar, 'on', k > 0 || t); sty(e.barf, 'transform', `scaleX(${k.toFixed(3)})`); sty(e.barf, 'background', c); txt(e.state, t || ''); }
  cap(i, k, t) { this.bar(k, t, /Ducks/.test(t) ? '#ff5a4a' : '#ffc02a'); }
  hold(k, t) { if (k < 0) { this.bar(0, ''); return; } this.bar(k, t, /Ducks|back/.test(t) ? '#ff5a4a' : '#b04aff'); }
  took(i) { this.hx[i].className = 'mine'; this.bar(0, ''); }
  banner(a, b) { txt(this.e.bt, a); txt(this.e.bs, b || ''); this.pop('banner', 2600); }
  boss(on) { this.e.boss.hidden = !on; this.bar(0, ''); }
  bossHp(b) { sty(this.e.bossf, 'transform', `scaleX(${(b.hp / b.max).toFixed(3)})`); cls(this.e.boss, 'open', b.out > .6); if (b.over) this.e.boss.hidden = true; }
  page(t) { txt(this.e.pagen, 'Lore page found: ' + t); this.pop('pagen', 3200); }
  fail() { txt(this.e.fail.firstElementChild, this.G.n === 5 ? 'AGAIN' : 'TUESDAY, AGAIN'); this.pop('fail', 2300); setTimeout(() => { if (this.G && !this.G.gone) { this.G.again(); this.flash('#f4ead2'); sfx('cuckoo'); } }, 1900); }
  ult(id) { const c = CHAMPS[id], e = this.e; if (c) { txt(e.ultn, c.name); txt(e.ultp, c.pname); e.ultf.src = FACE[id]; e.ultc.style.setProperty('--c', c.color); this.now = [id, c.shout[Math.floor(Math.random() * c.shout.length)]]; } else { txt(e.ultn, 'Everybody'); txt(e.ultp, 'ALL IN'); e.ultf.src = FACE.dacius; e.ultc.style.setProperty('--c', '#ffb02a'); } this.e.ultp.style.fontSize = `min(16vh, ${(46 / this.e.ultp.textContent.length).toFixed(1)}vw)`; this.pop('ultc', 1700); this.e.hud.classList.add('ulting'); setTimeout(() => this.e.hud.classList.remove('ulting'), 1700); if (this.now) { this.q.unshift(this.now); this.rT = Math.min(this.rT, .05); this.now = null; } }
  // a pointer on the world: at the thing if you can see it, at the edge if not. Each thing (id) keeps its own pointer, and a pointer glides: it never jumps
  put(id, x, y, z, k, t, edge) {
    let d = this.m.find(q => q.id === id && q.kd === k[0]) || null; const v = this.v.set(x, y, z).applyMatrix4(this.G.gfx.cam.matrixWorldInverse), a = Math.atan2(v.x, -v.z), ahead = v.z < -.1, was = d && !d.on; let X = 2, Y = 0; if (ahead) { v.applyMatrix4(this.G.gfx.cam.projectionMatrix); X = v.x; Y = v.y; }
    const e = was ? .07 : 0, on = ahead && Math.abs(X) < .9 - e && Y < .8 - e && Y > -.82 + e; if (!on && !edge) return; if (!d) { d = this.m.find(q => !q.id); if (!d) return; d.id = id; d.kd = k[0]; d.side = 0; d.X = undefined; }
    d.use = 1; d.on = on; if (!on) { if (ahead && Math.abs(X) < .86) { Y = Y > 0 ? .66 : -.6; } else { if (!d.side || Math.abs(a) < 2.7) d.side = a < 0 ? -1 : 1; X = .86 * d.side; Y = clamp(ahead ? Y : .1, -.05, .5); } } else d.side = 0;
    const dt = this.dt; if (d.X === undefined || d.sd && d.side && d.side !== d.sd) { d.X = X; d.Y = Y; d.gx = d.gy = 0; d.on2 = 9; d.f = 0; } else if (on) { if (!d.was) { d.gx = d.X - X; d.gy = d.Y - Y; d.on2 = 0; } d.on2 += dt; const q = 1 - clamp(d.on2 * 6); d.X = X + d.gx * q * q; d.Y = Y + d.gy * q * q; } else { d.X = damp(d.X, X, 14, dt); d.Y = damp(d.Y, Y, 14, dt); } d.was = on; d.sd = d.side; d.f = Math.min(1, d.f + dt * 6); // changed sides: fade in there, never slide across
    const W = this.G.gfx.w, H = this.G.gfx.h; sty(d, 'transform', `translate3d(${((d.X * .5 + .5) * W).toFixed(1)}px,${((-d.Y * .5 + .5) * H).toFixed(1)}px,0)`); sty(d, 'opacity', d.f.toFixed(2)); const c = 'mk ' + k + (on ? '' : ' off'); if (d._c !== c) { d._c = c; d.className = c; } sty(d.i, 'transform', on ? 'none' : `rotate(${(Math.atan2(d.X * W, d.Y * H)).toFixed(2)}rad)`); txt(d.b, t || '');
  }
  update(G, dt) {
    // A win can stop the HUD before the same game frame finishes. Do not animate a detached HUD.
    if (this.G !== G) return;
    const e = this.e, p = G.p, g = p.g, d = g.d; this.dt = dt; for (const m of this.m) m.use = 0;
    // radio
    this.rT -= dt; if (this.rT <= 0) { if (this.q.length) { const [w, t] = this.q.shift(); e.rface.src = FACE[w] || FACE.crew; txt(e.rwho, WHO[w]); this.full_ = t; this.tn = 0; this.rT = 1.6 + t.length * .052; cls(e.radio, 'echo', w === 'echo'); cls(e.radio, 'on', 1); sfx('type'); this.w = w; } else cls(e.radio, 'on', 0); } if (this.full_ && this.tn < this.full_.length) { const was = this.tn | 0; this.tn += dt * 46; txt(e.rtext, this.full_.slice(0, this.tn | 0)); if ((was / 4 | 0) !== (this.tn / 4 | 0)) sfx(this.w === 'echo' ? 'etype' : 'type'); }
    // you
    sty(e.hpf, 'transform', `scaleX(${clamp(p.hp / p.max).toFixed(3)})`); sty(e.shf, 'transform', `scaleX(${clamp(p.shield / 100).toFixed(3)})`); cls(e.hp, 'low', p.hp < 35); sty(e.xpf, 'transform', `scaleX(${clamp(G.loot.xp / G.loot.need).toFixed(3)})`); txt(e.lv, G.loot.lv); this.talk(dt); const sp = (d.spread * 900 + (g.spin * (d.spreadMax || 0) + Math.min(1, Math.hypot(p.vx, p.vz) / 8) * .008) * 700 + Math.abs(p.kick) * 300) * (1 - p.scope * .6) * (1 - p.cr * .3); sty(e.cross, '--s', Math.min(46, 7 + sp).toFixed(1) + 'px'); cls(e.cross, 'hot', p.tgt && p.tgt.on); cls(e.cross, 'none', p.dead || d.scope && p.scope > .7); cls(e.scope, 'on', d.scope && p.scope > .82 && !p.dead);
    if (this.gk !== g.k) { this.gk = g.k; e.gunpic.src = GUNPIC[g.k]; const s = $('[data-b=swap] img'); if (s) { const o = p.guns[(p.cur + 1) % p.guns.length]; s.src = GUNPIC[o.k]; $('[data-b=swap]').hidden = p.guns.length < 2; } $('[data-b=aim]').hidden = false; }
    const re = g.re > 0, lowA = !re && g.ammo <= Math.max(g.mag > 9 ? 12 : 0, g.mag > 3 && g.mag < 10 ? 1 : 0); txt(e.ammo, re ? 'Reload' : g.ammo + '/' + g.mag); cls(e.gun, 'low', lowA); cls(e.gun, 're', re); cls(e.gun, 'max', g.lv >= GUN_MAX); sty(e.heat, 'transform', `scaleX(${clamp(re ? 1 - g.re / d.reload : g.ammo / g.mag).toFixed(3)})`); sty(e.heat, 'background', re ? '#ffffff' : lowA ? '#ff3a2a' : g.lv >= GUN_MAX ? '#ffd04a' : d.color);
    const au = !!S.set[autoKey()]; cls(e.autop, 'on', au); cls(document.body, 'autof', au); cls(document.body, 'low', p.low);
    const rk = G.champ ? 1 - G.champ.t / G.champ.T : G.rage / RAGE_FULL; sty(document.documentElement, '--rage', rk.toFixed(3)); cls(e.rage, 'live', G.champ); sty(document.documentElement, '--dash', (1 - p.dashCd / 2.6).toFixed(2));
    this.gooT = Math.max(0, (this.gooT || 0) - dt); sty(e.goo, 'opacity', Math.min(1, this.gooT).toFixed(2)); for (const q of this.pool) if (q.a !== undefined) q.style.transform = `rotate(${-(wrapA(q.a - p.yaw))}rad)`;
    // pointers
    const c = G.L.points[Math.min(2, G.point)], dist = Math.round(Math.hypot(c.x - p.x, c.z - p.z)); if (!G.boss && G.st !== 'shut' && G.st !== 'anchor' && !G.calm && dist > 5) this.put('goal', c.x, c.y + 4.2, c.z, G.guide ? 'goal big' : 'goal', dist > 12 ? dist + 'm' : '', 1); for (const m of G.marks) if (m.live()) this.put(m, m.x, m.y + (m === (G.boss && G.boss.bird) ? 2.6 : 2), m.z, m === (G.boss && G.boss.bird) ? 'hit big' : 'hit', '', 1);
    for (const t of G.turrets.l) if (t.imm > G.t) this.put(t, t.x, t.y + t.d.h + .9, t.z, 'imm', 'IMMUNE', 0); if (G.turrets.hint > G.t) for (const a of G.turrets.amps) if (a.hp > 0 && a.p <= G.point) this.put(a, a.x, a.y + 3.6, a.z, 'hit big', 'Break this', 1);
    for (const t of G.turrets.l) if (!t.side && t.hp > 0 && t.tg === p && (t.st === 'wind' || t.st === 'fire')) this.put(t, t.x, t.y + t.d.h + 1.1, t.z, t.st === 'fire' ? 'warn fire' : 'warn', '', 1); if (G.reveal > 0) for (const f of G.foes.l) if (!f.side && f.hp > 0) this.put(f, f.x, f.y + f.d.eye + .6, f.z, 'duck', '', 0);
    for (const m of this.m) if (!m.use && m.id) { m.id = null; m._c = m.className = 'mk'; } this.hx.forEach((h, i) => { if (h.className !== 'mine') { const k = i === G.point ? 'now' : ''; if (h.className !== k) h.className = k; } });
  }
}
