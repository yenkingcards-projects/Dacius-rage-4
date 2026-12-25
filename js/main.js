// Boot, the loop, and the road from one screen to the next.
import { Gfx, U } from './gfx.js';
import { buildLayout } from './layout.js';
import { World, LOOKS } from './world.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { shoot, FACE } from './faces.js';
import * as ui from './ui.js';
import { TALES, PROLOGUE, ENDING, TIPS } from './story.js';
import { opening } from './opening.js';
import { GUN_ORDER, CHAMP_ORDER } from './data.js';
import { S, persist, openTo } from './save.js';
import { I, initInput, took } from './input.js';
import { wake, music, hush } from './audio.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), load = $('#load'), step = k => load.style.setProperty('--k', k), rest = () => new Promise(r => setTimeout(r, 20));
let g, hud, W = null, G = null, paused = false, last = 0, sel = openTo(), cam = 0, busy = false, menuT = 0;

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const sideways = () => I.touch && g.h > g.w;
const recovery = $('#recover');
function recover(message) { recovery.querySelector('p').textContent = message; recovery.hidden = false; I.reset(); }
recovery.querySelector('button').addEventListener('click', () => { S.safe = { k: 2, n: 2, w: 'retry' }; persist(); location.reload(); });
function menuCam(dt = 0) {
  cam += dt * .05; const c = W.L.points[W.n === 5 ? 2 : 0], a = Math.sin(cam) * .7 + .5, R = 25;
  g.cam.position.set(c.x + Math.sin(a) * R, c.y + 6.5, c.z + Math.cos(a) * R);
  g.cam.position.y = Math.max(g.cam.position.y, W.L.height(g.cam.position.x, g.cam.position.z) + 3.4);
  g.cam.rotation.set(-.12, a + .34, 0); g.cam.updateMatrixWorld();
}
const guess = () => { const m = navigator.deviceMemory || 6, c = navigator.hardwareConcurrency || 4, t = matchMedia('(pointer: coarse)').matches; if (ios) return 1; /* Safari hides how strong an iPhone is; the speed governor sorts out old ones */ return t ? (m < 4 || c < 5 ? 0 : 1) : c < 5 ? 1 : 2; }, quality = () => Q.has('q') ? +Q.get('q') : S.set.q < 0 ? guess() : S.set.q;
// an outpost on screen: also the view behind the menus
function place(n, fresh) { if (W && W.n === n && !fresh && !W.used) return; if (W) W.w.dispose(); const L = buildLayout(n); W = { n, L, w: new World(g, L, LOOKS[n]) }; g.light(LOOKS[n]); }
function mode(play) { I.on = play; I.reset(); $('#pad').hidden = !play; if (!play) { document.exitPointerLock && document.exitPointerLock(); hud.stop(); } }

function title() { place(sel); ui.title(() => { wake(); full(); music(0, sel); if (!S.seen.pro) film(() => ui.story(PROLOGUE, () => ui.troops(() => { S.seen.pro = 1; persist(); yard(); }, S.troop, 1))); else yard(); }, () => ui.settings(title, setO(1)), () => { wake(); full(); film(title); }); }
function film(then) { busy = true; music(2, 7); opening(() => { busy = false; music(0, sel); then(); }); }
const setO = w => ({ q: quality(), setQ: q => { S.gear = 0; S.safe = 0; /* a new pick: try the full look again next time */ g.setQ(q); if (!G) place(W.n, 1); }, wipe: w });
function yard() { if (sel > openTo()) sel = openTo(); place(sel); music(0, sel); ui.yard(sel, { go: () => intro(sel), pick: v => { if (v === sel) return; sel = v; yard(); if (v <= openTo()) place(v); }, guns: () => ui.guns(yard), troop: () => ui.troops(yard), champ: () => ui.champs(yard), pages: () => ui.pages(yard), set: () => ui.settings(yard, setO(1)) }); }
const full = () => { const e = document.documentElement; if (I.touch && !document.fullscreenElement && e.requestFullscreen && !navigator.standalone) e.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); };
function intro(n) { full(); const t = TALES[n], go = () => ui.day(t.day, t.place, () => play(n)); if (!S.done[n]) { S.champ = CHAMP_ORDER[n]; persist(); } if (S.seen['in' + n]) go(); else ui.story(t.intro, () => { S.seen['in' + n] = 1; persist(); go(); }); }
export function play(n, at) {
  ui.clear(); place(n, W && W.used); W.used = 1; mode(true); const kit = [...new Set(S.kit)].filter(k => S.guns[k]); if (!I.touch) lock();
  G = new Game(g, { n, L: W.L, world: W.w, look: LOOKS[n], kit: kit.length ? kit : ['gerald'], champ: S.champ, level: S.level, hud, at, onWin: win, onPick: pick }); g.r.compile(g.scene, g.cam); hud.start(G); hud.goalNow = G.obj(); hud.q = []; paused = false; $('[data-b=ult] img').src = FACE[S.champ]; if (S.gear && !g.pace.t0) g.gear(S.gear - 1); g.pace.t0 = 1; g.pace.rest = 2; g.guard.fix = () => G && G.mend(); if (!g.guard.now(G.p) && !g.lost) recover('The picture did not load. Retry with the compatible picture.'); /* start near what this phone managed last time */
  if (!S.tips) { S.tips = 1; persist(); (I.touch ? ['Left thumb walks. Right thumb looks.', 'Look at a duck and Gerald does the rest', 'The down arrow hides you behind things'] : ['WASD walks. Mouse looks. Space jumps. Shift dashes.', 'Hold the button and Gerald does the rest', 'C crouches. R reloads. T fires by itself.']).forEach((t, i) => G.later(2.2 + i * 4, () => hud.say(t, 1))); }
}
// a level-up: the fight waits while you choose
function pick(l, done, lv) { if (paused || !G) return done(l[0]); paused = true; mode2(false); ui.perks(l, G.loot.got, lv, p => { paused = false; mode2(true); if (!I.touch) lock(); done(p); }); }
const lock = () => { try { const p = g.r.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* the next click will do it */ } };
function pause() { if (!G || paused || G.over || DEBUG && Q.has('bot')) return; paused = true; mode2(false); hush(true); ui.pause({ go: () => { ui.clear(); paused = false; mode2(true); hush(false); if (!I.touch) lock(); }, set: () => ui.settings(() => { paused = false; pause(); }, { q: quality(), setQ: q => g.setQ(q) }), quit: () => { hush(false); drop(); yard(); } }, TIPS[Math.floor(Math.random() * TIPS.length)]); }
const mode2 = on => { I.on = on; I.reset(); $('#pad').hidden = !on; if (!on && document.exitPointerLock) document.exitPointerLock(); };
function drop() { mode(false); if (G) { G.dispose(); G = null; } g.cam.fov = 60; g.cam.updateProjectionMatrix(); g.guard.fix = null; place(sel, 1); }
function win(R) {
  const n = R.n, t = TALES[n], first = !S.done[n], gun = first && GUN_ORDER[n + 1], clean = R.count.down === 0, all = [0, 1, 2].every(i => S.pages[n * 3 + i]), stars = [['Taken', 1], ['Never once Tuesday', clean], ['Every page', all]]; const bolts = R.bolts + (first ? 60 : 20); mode(false);
  S.done[n]++; S.best[n] = Math.max(S.best[n], stars.filter(s => s[1]).length); S.bolts += bolts; S.stats.ducks += R.count.ducks; S.stats.turrets += R.count.turrets; if (n === 5) S.seen.friend = 1; if (gun && !S.guns[gun]) { S.guns[gun] = 1; S.kit = [S.kit[0], gun]; } persist();
  const home = () => { drop(); sel = openTo(); if (n === 5 && first) ui.day(ENDING.day, 'All six nails are free', () => { S.seen.orange = 1; persist(); ui.story(ENDING.lines, () => ui.credits(yard), { echoNamed: true, orange: true }); }, 1); else yard(); }, after = () => ui.results({ place: t.place, stars, gun, bolts }, home);
  music(0, n === 5 ? 6 : n); if (first) ui.story(t.outro, after); else after();
}
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; if (dt <= 0) return; if (!G || paused) { menuT += dt; if (dt < .03) return; } last = now; if (document.hidden || g.lost || !recovery.hidden || !g.size()) return; if (sideways()) { I.reset(); return; } const real = dt; dt = Math.min(dt, .1);
  if (G && took('pause')) pause();
  if (G && !paused) { if (!G.over && !(DEBUG && __.stop)) G.update(dt); if (G) { g.render(G.p); g.guard.tick(real); } if (I.on && g.govern(real)) { S.gear = g.pace.gear; persist(); } } else if (W && !busy) {
    if (G) { g.render(G.p); return; } // paused: hold the picture
    menuCam(dt); U.uTime.value += dt; W.w.update(dt, g.cam.position); g.render(g.cam.position); g.guard.tick(real);
  }
}
async function boot() {
  document.body.classList.toggle('lefty', !!S.set.lefty); await rest(); performance.mark('gfx0'); g = new Gfx($('#c'), quality(), ios && !Q.has('q')); performance.mark('gfx');
  if (S.safe && S.safe.n > 1 && S.safe.k > g.safe) g.safeTo(S.safe.k);
  g.onDark = () => { if (!busy) recover('The picture did not load. Retry with the compatible picture.'); };
  g.onLost = () => recover('The graphics connection was interrupted. Waiting to reconnect…');
  g.onRestore = () => {
    g.safeTo(Math.max(g.safe, 2)); g.size(true); if (G) G.mend(); else if (W) menuCam();
    if (W && g.guard.now(G ? G.p : g.cam.position)) { recovery.hidden = true; last = performance.now(); I.reset(); }
    else recover('The graphics connection did not return. Retry with the compatible picture.');
  }; g.cam.fov = 60; step(.35); await rest(); initInput($('#c'), document.body); hud = new Hud(); place(sel); performance.mark('place'); step(.7); await rest(); shoot(g); performance.mark('faces'); step(.9); await rest();
  // Draw and inspect the title world before uncovering it (not only when a
  // battle begins). No black first frame while the GPU compiles its shaders.
  menuCam(); if (!g.guard.now(g.cam.position)) recover('The picture did not load. Retry with the compatible picture.');
  step(1); await rest();
  const resize = () => { const old = g.w + ':' + g.h; g.size(); if (old !== g.w + ':' + g.h) I.reset(); };
  for (const e of ['resize', 'orientationchange', 'pageshow']) addEventListener(e, resize);
  document.addEventListener('fullscreenchange', resize); window.visualViewport?.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('#c'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G && !paused && !G.over) pause(); hush(true); } else { resize(); last = performance.now(); if (!paused) hush(false); } }); document.addEventListener('pointerdown', wake, { capture: true }); document.addEventListener('keydown', wake, { capture: true });
  last = performance.now(); requestAnimationFrame(frame); load.classList.add('off'); setTimeout(() => load.remove(), 500);
  if (DEBUG) { window.__times = [...performance.getEntriesByType('mark')].map(m => [m.name, Math.round(m.startTime)]); window.__ = { get G() { return G; }, g, S, I, play, yard, win: () => G.win(), stop: 0, sim: (s, dt = 1 / 40) => { for (let t = 0; t < s && G && !G.over; t += dt) G.update(dt); } }; if (Q.has('n')) { if (Q.has('kit')) { S.kit = Q.get('kit').split(','); for (const k of S.kit) S.guns[k] = S.guns[k] || 1; } if (Q.has('champ')) S.champ = Q.get('champ'); play(+Q.get('n'), Q.has('at') ? +Q.get('at') : 0); G.god = Q.has('god'); if (Q.has('rage')) G.rage = 100; if (Q.has('bot')) import('./bot.js').then(m => { G.bot = m.bot(G); }); return; } }
  title();
}
boot().catch(e => { console.error(e); load.classList.add('off'); recover('The game could not start. Retry with the compatible picture. Your progress is saved.'); });
if ('serviceWorker' in navigator && (!/^(localhost|127\.)/.test(location.hostname) || Q.has('sw'))) {
  const sw = navigator.serviceWorker, was = !!sw.controller;
  // A new complete offline copy can take over while an installed app is
  // loading. Reload the title once, before starting a run; never interrupt play.
  sw.addEventListener('controllerchange', () => { if (was && !G && !busy) { try { if (sessionStorage.getItem('dr4-refreshed')) return; sessionStorage.setItem('dr4-refreshed', '1'); } catch { return; } location.reload(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}

