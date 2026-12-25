// The game must never boot a half-old/half-new shader bundle. Stage and validate
// a complete deploy in a separate cache, then switch one pointer to it. Keep
// the previous bundle when a phone goes offline or the CDN is mid-deploy.
const META = 'dr4-cache-v2', PREFIX = 'dr4-game-v2-', LEGACY = 'dr4-game', FONTS = 'dr4-fonts', HOME = self.registration.scope, ACTIVE = new URL('__active', HOME).href, STAMP = new URL('__stamp', HOME).href, LOCAL = /(^|\.)(localhost)$|^127\./.test(self.location.hostname);
const RELEASE = '2026-12-25-picture-2'; // the first release with the atomic cache; later deploys also use exact CDN validators
let pending;
const stampOf = r => r.headers.get('etag') || r.headers.get('last-modified') || '';
const published = r => r.headers.get('last-modified') || '';
const sameDeploy = (a, b) => a && b && (a === b || Math.abs(Date.parse(a) - Date.parse(b)) < 45000);
async function active() { const m = await (await caches.open(META)).match(ACTIVE); return m ? m.text() : LEGACY; }
async function cached() { return caches.open(await active()); }
async function refresh() {
  const res = await fetch(HOME, { cache: 'reload' });
  if (!res.ok) throw Error('Page unavailable');
  const html = await res.clone().text(), stamp = stampOf(res), modified = published(res);
  if (!html.includes('name="dr4-build" content="' + RELEASE + '"')) throw Error('Waiting for the new picture release');
  const files = [...new Set([...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map(m => new URL(m[1], HOME).href))].filter(u => u.startsWith(HOME) && u !== HOME);
  const stage = PREFIX + Date.now() + '-' + Math.random().toString(36).slice(2, 8), prev = await active();
  try {
    const got = await Promise.all(files.map(async url => {
      // An explicit cache-buster beats previously cached CDN resources,
      // including a stale Safari home-screen launch.
      const origin = new URL(url); origin.searchParams.set('dr4', stamp || stage);
      const r = await fetch(origin.href, { cache: 'reload' });
      if (!r.ok || (!LOCAL && modified && !sameDeploy(published(r), modified))) throw Error('Deploy not yet complete');
      return [url, r];
    }));
    const c = await caches.open(stage);
    await c.put(HOME, res.clone()); await c.put(STAMP, new Response(stamp));
    await Promise.all(got.map(([url, r]) => c.put(url, r)));
    await (await caches.open(META)).put(ACTIVE, new Response(stage));
    // Keep one older complete copy; it may still serve another open tab.
    const names = await caches.keys();
    await Promise.all(names.filter(k => k.startsWith(PREFIX) && k !== stage && k !== prev).map(k => caches.delete(k))).catch(() => {});
    return res;
  } catch (err) { await caches.delete(stage); throw err; }
}
function fresh() { if (!pending) pending = refresh().finally(() => { pending = null; }); return pending.then(r => r.clone()); }
self.addEventListener('install', e => e.waitUntil(fresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function head() {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 2500);
  try { const res = await fetch(HOME, { method: 'HEAD', cache: 'no-store', signal: ac.signal }); return res.ok ? stampOf(res) : ''; } catch { return ''; } finally { clearTimeout(timer); }
}
async function page() {
  const c = await cached(), hit = await c.match(HOME), old = await c.match(STAMP);
  if (hit && old) { const now = await head(); if (!now || now === await old.text()) return hit; }
  try { return await fresh(); } catch (err) { if (hit) return hit; return fetch(HOME, { cache: 'no-cache' }); }
}
async function file(req, name) {
  const c = name === FONTS ? await caches.open(FONTS) : await cached(), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req, name === FONTS ? {} : { cache: 'no-cache' });
  if (name === FONTS && (res.ok || res.type === 'opaque')) await c.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(file(e.request, FONTS));
  if (!u.href.startsWith(HOME) || /\/(docs|test|tools)\//.test(u.pathname)) return;
  e.respondWith(e.request.mode === 'navigate' ? page() : file(e.request));
});
