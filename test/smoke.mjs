// Plays the real game from index.html in a pretend phone: every screen, all six outposts, a win, the ending, saves, a lost picture.
//   node test/smoke.mjs          everything, about half a minute, no install (NO_PIXELS=1 works too)
//   node test/smoke.mjs menus    one part, with its notes
// Stops with 1 on a thrown error, console.error, a complaint from the graphics, a blank screen, a stuck screen or a bad save.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const KEY = 'dr4-save-v1', PARTS = ['menus', 'posts 0 1', 'posts 2 3', 'posts 4 5', 'saves', 'looks'], [,, part, ...more] = process.argv;

if (!part) {
  const t0 = Date.now(), todo = [...PARTS]; let bad = 0;
  const one = async () => { while (todo.length) { const p = todo.shift(), t = Date.now(); const [code, out] = await new Promise(r => { let o = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...p.split(' ')], { env: process.env }), stop = setTimeout(() => { o += '\nstill not done after 100 s'; c.kill(); }, 1e5); c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { o += d; }); c.on('close', k => { clearTimeout(stop); r([k, o]); }); }); if (code) bad++; console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${p.padEnd(10)} ${((Date.now() - t) / 1000).toFixed(1)} s${code === 0 ? '' : '\n' + out.trim().slice(0, 3000)}`); } };
  await Promise.all([one(), one(), one()]); console.log(`${bad ? bad + ' parts FAILED' : 'all good'}, ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
}

const { boot } = await import('./minidom.mjs'), { fakeGL } = await import('./fakegl.mjs');
let page, gl, given; const fail = m => { throw new Error(m); }, $ = s => document.querySelector(s), ui = () => $('#ui');
// open the game and wait for it to uncover itself
async function start(o = {}) {
  given = o.save?.[KEY];   page = await boot({ search: '?debug', ...o }); page.gl = (c, k, p) => k === 'webgl2' ? (gl = c._gl ||= fakeGL(c, p)) : null; await page.open();
  let s = 0; while ((!globalThis.__ || !ui().textContent.trim() && !globalThis.__.G) && s < 15) { await page.run(.25); s += .25; } if (s >= 15) fail('loading never ends: ' + whatBroke()); await page.run(.7); if ($('#load') && !$('#load').classList.contains('off')) fail('the loading picture stays'); check('start');
}
const whatBroke = () => [...page.errors.map(e => e.stack || String(e)), ...page.logs, ...(gl ? gl.fake.errors : []).map(e => `graphics (${e.n} times): ${e.msg}\n${e.stack || ''}`)].slice(0, 4).join('\n').slice(0, 2500);
const numbers = (v, at) => { if (typeof v === 'number' && !Number.isFinite(v)) fail('bad number at ' + at); if (v && typeof v === 'object') for (const k in v) numbers(v[k], at + '.' + k); };
const saved = () => { const t = localStorage.getItem(KEY); if (!t || t === given) return null; const s = JSON.parse(t); if (!Array.isArray(s.done) || s.done.length !== 6 || s.done.some(x => typeof x !== 'number') || typeof s.bolts !== 'number' || s.bolts < 0 || !s.guns.gerald) fail('the save lost something: ' + t); return s; };
function check(where) { const b = whatBroke(); if (b) fail(where + ': ' + b); numbers(__.S, 'save'); saved(); if (!$('#recover').hidden) fail(where + ': the "picture did not load" card is up'); }
// the game has to draw a world: clear black would show if it drew nothing. All of it goes to the screen in the end
async function world(where, tris = 20000) { gl.fake.zero(); await page.run(.12); const c = gl.fake.count, px = new Uint8Array(4 * 64); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); if (c.draws < 25 || c.tris < tris || !px.some(v => v > 8)) fail(`${where}: blank screen (${c.draws} draws, ${c.tris} triangles)`); check(where); }
const btn = (a, v) => [...ui().querySelectorAll(`[data-a="${a}"]`)].find(b => v === undefined || b.dataset.v === String(v)) || fail(`no button "${a}" on: ${ui().textContent.trim().slice(0, 120) || 'an empty screen'}`);
async function tap(a, v, secs = .4) { page.tap(btn(a, v)); await page.run(secs); check('after ' + a); if (!__.G && !ui().textContent.trim() && !ui().querySelector('canvas')) fail('empty screen after ' + a); }
const until = async (f, what, secs = 12) => { for (let s = 0; s < secs; s += .25) { if (f()) return; await page.run(.25); } fail('stuck waiting for ' + what + ': ' + ui().textContent.trim().slice(0, 100) + ' ' + whatBroke()); };
const alive = () => { const G = __.G, p = G.p; for (const [k, l] of [['you', [p]], ['ducks', G.foes.l], ['squad', G.crew.l], ['Pim', G.crew.pim ? [G.crew.pim] : []], ['turrets', G.turrets.l]]) for (const o of l) for (const q of ['x', 'y', 'z', 'hp']) if (q in o && o[q] !== undefined && !Number.isFinite(o[q])) fail(`${k}: ${q} is ${o[q]}`); if (!Number.isFinite(G.rage + G.t)) fail('the clock or the rage is not a number'); };
const bot = async () => { __.G.bot = (await import('../js/bot.js')).bot(__.G); };

const RUN = {
  // a first evening: opening, story, who are you, the yard and all its rooms, a day, pause, quit
  async menus() {
    await start({ dpr: 1 }); await world('title'); await tap('set'); for (const k of ['q', 'q', 'q', 'lefty', 'lefty', 'invert', 'steady', 'auto']) await tap('tog', k); await tap('wipe'); await tap('no'); await tap('back');
    await tap('go'); const cv = ui().querySelector('canvas'); if (!cv) fail('no opening film'); const seen = new Set(); for (let i = 0; i < 60 && ui().querySelector('canvas') === cv; i++) { seen.add(ui().querySelector('.cap').textContent); await page.run(i ? .45 : 1.5); if (cv.shown && !(cv.shown() > .5)) fail('the film is blank at ' + [...seen].pop()); page.tap(ui().querySelector('.cap')); } if (seen.size < 5) fail('the film did not go on'); check('film');
    await until(() => ui().querySelector('.story'), 'the first story'); for (let i = 0; i < 200 && ui().querySelector('.story'); i++) { page.tap(ui().querySelector('.box')); await page.run(.05); } check('story'); page.tap(ui().querySelectorAll('[data-a=pick]')[2]); await tap('ok');
    await world('yard'); for (const a of ['guns', 'champ', 'troop']) { await tap(a); for (const b of [...ui().querySelectorAll('[data-a=pick]')].map(b => b.dataset.v)) { const q = btn('pick', b); if (!q.disabled) { page.tap(q); await page.run(.05); } } await tap('back'); }
    __.S.bolts = 900; await tap('guns'); page.tap(ui().querySelector('[data-a=pick]')); await tap('up'); await tap('back'); if (saved().guns.gerald !== 2) fail('the upgrade was not saved'); __.S.pages[0] = 1; await tap('pages'); await tap('read', 0); await tap('ok'); await tap('story'); await tap('back'); await tap('back'); for (let i = 0; i < 3; i++) await tap('level'); await tap('pick', 3); if (!btn('pick', 0).classList.contains('sel')) fail('a shut outpost can be picked');
    await tap('go'); await tap('skip'); await until(() => __.G, 'the first day'); await page.run(4); await world('first outpost', 1e5); alive();
    page.key('Escape'); await page.run(.3); const t = __.G.t; await page.run(1); if (__.G.t !== t) fail('the pause does not pause'); await tap('set'); await tap('tog', 'q'); await tap('back'); await tap('go'); await page.run(1); if (!(__.G.t > t)) fail('stuck after the pause');
    page.hide(true); await page.run(2); page.hide(false); await page.run(.3); await tap('go'); for (const [w, h] of [[390, 844], [844, 390], [0, 0], [844, 390]]) { page.size(w, h); await page.run(.3); } await world('after turning the phone', 1e5);
    __.G.p.damage(1e6); await page.run(3.5); if (__.G.p.dead || !(__.G.p.hp > 0)) fail('you do not get back up'); page.key('Escape'); await page.run(.3); await tap('quit'); await world('yard again');
  },
  // each outpost with the bot: the start, the siege or the boss, the win, the results
  async posts(a, b) {
    await start({ save: { [KEY]: JSON.stringify({ seen: { pro: 1 }, done: [1, 1, 1, 1, 1, 0], guns: { gerald: 2, clapper: 1 }, kit: ['clapper', 'gerald'], tips: 1 }) } });
    for (const n of [+a, +b]) for (const at of [0, 3]) {
      __.play(n, at); await bot(); __.G.god = 1; if (at) __.G.rage = 100; for (let i = 0; i < 3; i++) { await page.run(1.7); alive(); check(`outpost ${n} at ${at}`); if (at && i === 1 && !__.G.champ) __.G.ult(); } await world(`outpost ${n} at ${at}`, 1e5); if (!at) { page.key('Escape'); __.G.bot = null; await page.run(.3); if (!ui().querySelector('[data-a=quit]')) page.key('Escape'), await page.run(.3); await tap('quit'); continue; }
      const had = __.S.done[n], bolts = __.S.bolts;
      if (n === 5) { const B = __.G.boss; if (!B) fail('no Cuckoo'); __.G.bot = null; B.end(); __.G.god = 0; __.G.p.hp = 1; __.G.turrets.ring(__.G.p.x + 6, __.G.p.y, __.G.p.z, 30, 90, 0); for (let i = 0; i < 24 && !__.G.over; i++) { await page.run(.5); if (__.G.p.dead) fail('knocked down after the Cuckoo was beaten'); } if (__.G.over !== 'win') fail('beating the Cuckoo does not win'); } else __.win(); await page.run(.5);
      while (ui().querySelector('.story')) await tap('skip'); await page.run(2); if (saved().done[n] !== had + 1 || !(saved().bolts > bolts)) fail('the win was not saved'); await tap('ok', undefined, 1); if (n === 5) { await page.run(5); if (ui().querySelector('.story')) await tap('skip', undefined, 2); } await until(() => ui().textContent.trim(), 'the way home'); check('home');
    }
  },
  // old, broken and full saves; then play on them. A second tab
  async saves() {
    await start({ save: { [KEY]: '{"done":[1,1,0,0,0,0],"bolts":-5,"kit":"gerald","guns":null,"set":{"q":"x"},"champ":"nobody","pages":[1]' + '}' } }); if (__.S.done[1] !== 1 || __.S.bolts !== 0) fail('an odd save lost its progress'); await tap('go'); if (ui().querySelector('canvas')) page.key('Escape'); await page.run(.5);
    localStorage.full = true; __.play(1, 0); await page.run(2); __.win(); await page.run(1); check('full storage'); localStorage.full = false; while (ui().querySelector('.story')) await tap('skip'); await page.run(1.5); await tap('ok', undefined, 1); await tap('level'); const s = saved(); if (s.done[1] !== 2) fail('the win is gone after the storage was full');
    const other = JSON.stringify({ ...s, bolts: 777 }); localStorage.setItem(KEY, other); page.hide(true); await page.run(.2); page.hide(false); await page.run(.2); await tap('level'); if (saved().bolts !== 777) fail('this tab wrote over the other one');
    // the same save again, from the start
    const again = localStorage.getItem(KEY); await new Promise((r, j) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), 'again', Buffer.from(again).toString('base64')], { env: process.env }); let o = ''; c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { o += d; }); c.on('close', k => k ? j(new Error('opening the save again: ' + o)) : r()); });
  },
  async again(b) { const t = Buffer.from(b, 'base64').toString(); await start({ save: { [KEY]: t } }); await world('title again'); const was = JSON.parse(t); if (__.S.bolts !== was.bolts || __.S.done.join() !== was.done.join()) fail('the save did not come back'); await tap('go'); check('yard'); },
  // every picture quality, the simple pictures it falls back to, and the phone taking the graphics away
  async looks() {
    await start({ search: '?debug&n=0&q=2' }); __.G.god = 1; await page.run(1.5); for (const q of [2, 1, 0]) { __.g.setQ(q); await page.run(.5); await world('quality ' + q); } __.play(3, 0); __.G.god = 1; await page.run(1); await world('fog and water'); __.g.safeTo(1); await page.run(.5); await world('simple picture 1'); gl.fake.lose(); await page.run(1); if ($('#recover').hidden) fail('no word about the lost picture'); if (!gl.fake.restore()) fail('the game does not ask for the picture back'); await page.run(1); await world('picture given back'); if (__.g.safe !== 2) fail('expected the plain picture after that'); __.g.safeTo(3); await page.run(.5); await world('simple picture 3');
  },
};
try { await RUN[part](...more); if (!/^again/.test(part)) console.log('ok', page.frames, 'frames'); process.exit(0); } catch (e) { console.log(e.stack?.split('\n').filter(l => !/node:internal/.test(l)).slice(0, 14).join('\n') || e); process.exit(1); }
