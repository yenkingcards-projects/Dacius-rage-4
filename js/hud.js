// What you see over the fight: health, ammo, the goal, the radio, hit marks, and pointers to things off screen.
import { WHO } from './story.js';
import { CHAMPS, GUNS, RAGE_FULL } from './data.js';
import { FACE, GUNPIC } from './faces.js';
import { T } from './gfx.js';
import { sfx } from './audio.js';
import { clamp, wrapA } from './math.js';
const $ = s => document.querySelector(s), txt = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, cls = (e, c, on) => { on = !!on; const k = '_' + c; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } }, sty = (e, p, v) => { const k = '$' + p; if (e[k] !== v) { e[k] = v; e.style.setProperty(p, v); } };
export class Hud {
  constructor() { this.e = {}; for (const i of ['hud', 'cross', 'hm', 'dirs', 'marks', 'goalt', 'bar', 'barf', 'state', 'hexes', 'hp', 'hpf', 'shf', 'ammo', 'gunpic', 'heat', 'radio', 'rface', 'rwho', 'rtext', 'banner', 'bt', 'bs', 'say', 'combo', 'goo', 'flash', 'fail', 'ultc', 'ultn', 'ultp', 'ultf', 'boss', 'bossf', 'rage', 'rager', 'ragef', 'scope', 'dashr', 'pagen']) this.e[i] = $('#' + i); this.q = []; this.rT = 0; this.m = [...Array(16)].map(() => { const d = document.createElement('div'); d.className = 'mk'; d.innerHTML = '<i></i><b></b>'; this.e.marks.append(d); d.b = d.lastChild; return d; }); this.v = new T.Vector3(); this.pool = [...Array(4)].map(() => { const d = document.createElement('div'); d.className = 'dir'; this.e.dirs.append(d); return d; }); this.di = 0; }
  start(G) { this.G = G; this.q = []; this.rT = 0; const e = this.e; e.hud.hidden = false; for (const k of ['radio', 'banner', 'say', 'combo', 'fail', 'ultc', 'pagen']) e[k].classList.remove('on'), e[k]._on = false; e.boss.hidden = true; e.goo.style.opacity = e.flash.style.opacity = 0; this.gooT = 0; e.hexes.innerHTML = G.L.points.map(p => `<s><u></u><em>${p.name}</em></s>`).join(''); this.hx = [...e.hexes.children]; const c = CHAMPS[G.champId]; e.ragef.src = FACE[G.champId]; document.documentElement.style.setProperty('--ch', c.color); this.full(0); this.cap(0, 0, ''); this.gk = ''; }
  stop() { this.e.hud.hidden = true; this.G = null; }
  pop(k, ms) { const e = this.e[k]; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(e._to); if (ms) e._to = setTimeout(() => e.classList.remove('on'), ms); }
  dir(a) { const d = this.pool[this.di = (this.di + 1) % 4]; d.a = a; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  flash(c) { const f = this.e.flash; f.style.background = c; f.style.transition = 'none'; f.style.opacity = .8; void f.offsetWidth; f.style.transition = 'opacity .5s'; f.style.opacity = 0; }
  say(t, big) { txt(this.e.say, t); cls(this.e.say, 'big', big); this.pop('say', 1500); }
  mark(k) { const h = this.e.hm; h.className = ''; void h.offsetWidth; h.className = 'on ' + k; }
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
  page(t) { txt(this.e.pagen, 'Page found: ' + t); this.pop('pagen', 3200); }
  fail() { txt(this.e.fail.firstElementChild, this.G.n === 5 ? 'AGAIN' : 'TUESDAY, AGAIN'); this.pop('fail', 2300); setTimeout(() => { if (this.G && !this.G.gone) { this.G.again(); this.flash('#f4ead2'); sfx('cuckoo'); } }, 1900); }
  ult(id) { const c = CHAMPS[id], e = this.e; if (c) { txt(e.ultn, c.name); txt(e.ultp, c.pname); e.ultf.src = FACE[id]; e.ultc.style.setProperty('--c', c.color); this.now = [id, c.shout[Math.floor(Math.random() * c.shout.length)]]; } else { txt(e.ultn, 'Everybody'); txt(e.ultp, 'ALL IN'); e.ultf.src = FACE.dacius; e.ultc.style.setProperty('--c', '#ffb02a'); } this.e.ultp.style.fontSize = `min(16vh, ${(46 / this.e.ultp.textContent.length).toFixed(1)}vw)`; this.pop('ultc', 1700); this.e.hud.classList.add('ulting'); setTimeout(() => this.e.hud.classList.remove('ulting'), 1700); if (this.now) { this.q.unshift(this.now); this.rT = Math.min(this.rT, .05); this.now = null; } }
  // a pointer on the world: at the thing if you can see it, at the edge if not
  put(x, y, z, k, t, edge) { const d = this.m[this.mi++]; if (!d) return; const v = this.v.set(x, y, z).project(this.G.gfx.cam), W = innerWidth, H = innerHeight; let on = v.z < 1 && Math.abs(v.x) < .92 && Math.abs(v.y) < .82, X = v.x, Y = v.y; if (!on) { if (!edge) { this.mi--; return; } if (v.z > 1) { X = -X; Y = -Y; } const m = Math.max(Math.abs(X) / .86, Math.abs(Y) / .66, .001); X /= m; Y /= m; } sty(d, 'transform', `translate(${((X * .5 + .5) * W).toFixed(1)}px,${((-Y * .5 + .5) * H).toFixed(1)}px)`); const c = 'mk ' + k + (on ? '' : ' off'); if (d._c !== c) { d._c = c; d.className = c; } if (!on) d.firstChild.style.transform = `rotate(${Math.atan2(X * W, Y * H)}rad)`; else if (d.firstChild.style.transform) d.firstChild.style.transform = ''; txt(d.b, t || ''); }
  update(G, dt) {
    const e = this.e, p = G.p, g = p.g, d = g.d; this.mi = 0;
    // radio
    this.rT -= dt; if (this.rT <= 0) { if (this.q.length) { const [w, t] = this.q.shift(); e.rface.src = FACE[w] || FACE.crew; txt(e.rwho, WHO[w]); this.full_ = t; this.tn = 0; this.rT = 1.6 + t.length * .052; cls(e.radio, 'echo', w === 'echo'); cls(e.radio, 'on', 1); sfx('type'); this.w = w; } else cls(e.radio, 'on', 0); } if (this.full_ && this.tn < this.full_.length) { const was = this.tn | 0; this.tn += dt * 46; txt(e.rtext, this.full_.slice(0, this.tn | 0)); if ((was / 4 | 0) !== (this.tn / 4 | 0)) sfx(this.w === 'echo' ? 'etype' : 'type'); }
    // you
    sty(e.hpf, 'transform', `scaleX(${clamp(p.hp / 100).toFixed(3)})`); sty(e.shf, 'transform', `scaleX(${clamp(p.shield / 100).toFixed(3)})`); cls(e.hp, 'low', p.hp < 35); const sp = (d.spread * 900 + (g.spin * (d.spreadMax || 0) + Math.min(1, Math.hypot(p.vx, p.vz) / 8) * .008) * 700 + Math.abs(p.kick) * 300) * (1 - p.scope * .6); sty(e.cross, '--s', Math.min(46, 7 + sp).toFixed(1) + 'px'); cls(e.cross, 'hot', p.tgt && p.tgt.on); cls(e.cross, 'none', p.dead || d.scope && p.scope > .7); cls(e.scope, 'on', d.scope && p.scope > .82 && !p.dead);
    if (this.gk !== g.k) { this.gk = g.k; e.gunpic.src = GUNPIC[g.k]; const s = $('[data-b=swap] img'); if (s) { const o = p.guns[(p.cur + 1) % p.guns.length]; s.src = GUNPIC[o.k]; $('[data-b=swap]').hidden = p.guns.length < 2; } $('[data-b=aim]').hidden = false; }
    txt(e.ammo, d.heat ? '' : d.tank ? Math.round(g.ammo) + '' : g.re > 0 ? '...' : g.ammo + ' / ' + g.mag); const hk = d.heat ? g.heat : d.tank ? g.ammo / g.tank : g.re > 0 ? 1 - g.re / d.reload : 0; sty(e.heat, 'transform', `scaleX(${clamp(hk).toFixed(3)})`); sty(e.heat, 'background', g.hot ? '#ff3a2a' : d.heat ? (g.heat > .7 ? '#ff7a2a' : '#ffc02a') : d.color);
    const rk = G.champ ? 1 - G.champ.t / G.champ.T : G.rage / RAGE_FULL; sty(document.documentElement, '--rage', rk.toFixed(3)); cls(e.rage, 'live', G.champ); sty(document.documentElement, '--dash', (1 - p.dashCd / 2.6).toFixed(2));
    this.gooT = Math.max(0, (this.gooT || 0) - dt); sty(e.goo, 'opacity', Math.min(1, this.gooT).toFixed(2)); for (const q of this.pool) if (q.a !== undefined) q.style.transform = `rotate(${-(wrapA(q.a - p.yaw))}rad)`;
    // pointers
    const c = G.L.points[Math.min(2, G.point)], dist = Math.round(Math.hypot(c.x - p.x, c.z - p.z)); if (!G.boss && G.st !== 'shut' && G.st !== 'anchor' && !G.calm && dist > 5) this.put(c.x, c.y + 4.2, c.z, 'goal', dist > 12 ? dist + 'm' : '', 1); for (const m of G.marks) if (m.live()) this.put(m.x, m.y + (m === (G.boss && G.boss.bird) ? 2.6 : 2), m.z, m === (G.boss && G.boss.bird) ? 'hit big' : 'hit', '', 1);
    for (const t of G.turrets.l) if (!t.side && t.hp > 0 && t.tg === p && (t.st === 'wind' || t.st === 'fire')) this.put(t.x, t.y + t.d.h + 1.1, t.z, t.st === 'fire' ? 'warn fire' : 'warn', '', 1); if (G.reveal > 0) for (const f of G.foes.l) if (!f.side && f.hp > 0) this.put(f.x, f.y + f.d.eye + .6, f.z, 'duck', '', 0);
    for (let i = this.mi; i < this.m.length; i++) if (this.m[i]._c !== 'mk') { this.m[i]._c = 'mk'; this.m[i].className = 'mk'; } this.hx.forEach((h, i) => { if (h.className !== 'mine') { const k = i === G.point ? 'now' : ''; if (h.className !== k) h.className = k; } });
  }
}
