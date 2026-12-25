// Progress on this device. New fields get their default from fresh(), so old saves keep loading.
const KEY = 'dr4-save-v1';
const fresh = () => ({ v: 1, seen: {}, done: [0, 0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0, 0], guns: { gerald: 1 }, kit: ['gerald', 'gerald'], champ: 'dacius', troop: 'skater', bolts: 0, pages: {}, level: 'mid', gear: 0, safe: 0, set: { sens: 1, auto: 1, assist: 1, invert: 0, music: .7, sfx: 1, q: -1, shake: 1, lefty: 0, gyro: 0, autoKey: 0, steady: 1, fov: 78 }, stats: { ducks: 0, turrets: 0, ults: 0, tuesdays: 0 }, tips: 0 });
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; return a; };
export const S = fresh();
try { const t = localStorage.getItem(KEY); if (t) merge(S, JSON.parse(t)); } catch { /* a broken save starts over */ }
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: play without saving */ } };
export const wipe = () => { for (const k in S) delete S[k]; Object.assign(S, fresh()); persist(); };
export const gunLv = k => S.guns[k] || 0;
export const cleared = n => S.done[n] > 0;
export const openTo = () => { let n = 0; while (n < 5 && S.done[n]) n++; return n; };
