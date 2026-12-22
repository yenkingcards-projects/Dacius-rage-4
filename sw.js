// Plays with no signal, and saves mobile data: the first visit saves the whole game, after that it runs from the phone.
// Each visit asks for one tiny header. Every file of a GitHub Pages deploy carries the same Last-Modified date, give or take a few seconds, so a new date
// on index.html means a new version, and everything is fetched once more. No version number to bump.
const GAME = 'dr4-game', FONTS = 'dr4-fonts', HOME = self.registration.scope, STAMP = new URL('__stamp', HOME).href, LOCAL = /^(localhost|127\.)/.test(self.location.hostname);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fresh().catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const stampOf = r => r.headers.get('last-modified') || '', same = (a, b) => a === b || Math.abs(Date.parse(a) - Date.parse(b)) < 45000;
// fetch the page and everything it names (index.html lists every module), then swap the old copy out
async function fresh() {
  const res = await fetch(HOME, { cache: 'reload' }); if (!res.ok) return res;
  const st = stampOf(res), html = await res.clone().text(), list = [...new Set([...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map(m => new URL(m[1], HOME).href))].filter(u => u.startsWith(HOME) && u !== HOME);
  const got = await Promise.all(list.map(async u => { try { const r = await fetch(u, { cache: 'no-cache' }); return r.ok && (LOCAL || same(stampOf(r), st)) ? [u, r] : null; } catch { return null; } }));
  await caches.delete(GAME); const c = await caches.open(GAME); await c.put(HOME, res.clone()); await c.put(STAMP, new Response(st));
  await Promise.all(got.filter(Boolean).map(([u, r]) => c.put(u, r))); return res;
}
async function page() {
  const c = await caches.open(GAME), hit = await c.match(HOME), old = await c.match(STAMP);
  if (hit && old) {
    let now = null;
    try { now = stampOf(await fetch(HOME, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(2500) })); } catch { /* no signal: play the saved copy */ }
    if (!now || same(now, await old.text())) return hit;
  }
  try { const r = await fresh(); return r.ok ? r : hit || r; } catch (err) { if (hit) return hit; throw err; }
}
async function file(req, name) {
  const c = await caches.open(name), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req, name === GAME ? { cache: 'no-cache' } : {}), st = name === GAME && await c.match(STAMP);
  // right after a deploy the CDN can still hand out an old file: use it, but do not keep it
  if ((res.ok || res.type === 'opaque') && (name === FONTS || (st && (LOCAL || same(await st.text(), stampOf(res)))))) await c.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(file(e.request, FONTS));
  if (!u.href.startsWith(HOME) || /\/(docs|test|tools)\//.test(u.pathname)) return;
  e.respondWith(e.request.mode === 'navigate' ? page() : file(e.request, GAME));
});
