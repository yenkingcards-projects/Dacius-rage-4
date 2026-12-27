// Progress on this device. New fields get their default from fresh(), so old saves keep loading.
import { CHAMPS, TROOPS, LEVELS } from './data.js';
const KEY = 'dr4-save-v1';
const fresh = () => ({ v: 1, seen: {}, done: [0, 0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0, 0], guns: { gerald: 1 }, kit: ['gerald', 'gerald'], champ: 'dacius', troop: 'skater', bolts: 0, pages: {}, level: 'mid', gear: 0, safe: 0, set: { sens: 1, auto: 1, assist: 1, invert: 0, music: .7, sfx: 1, q: -1, shake: 1, lefty: 0, gyro: 0, autoKey: 0, steady: 1, fov: 78 }, stats: { ducks: 0, turrets: 0, ults: 0, tuesdays: 0 }, tips: 0 });
// Only take from a save what fits: a field of the wrong kind (an old shape, a half-written one) keeps its default instead of breaking a screen.
const fits = (v, d) => v !== null && typeof v === typeof d && Array.isArray(v) === Array.isArray(d) && (typeof v !== 'number' || Number.isFinite(v)), plain = v => typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => { for (const k in b) if (!(k in a)) a[k] = b[k]; else if (k === 'safe' ? !fits(b[k], 0) && !fits(b[k], {}) : !fits(b[k], a[k])) continue; else if (Array.isArray(a[k])) a[k] = a[k].map((d, i) => fits(b[k][i], d) ? b[k][i] : d); else if (plain(a[k])) merge(a[k], b[k]); else a[k] = b[k]; return a; };
const read = t => { const s = merge(fresh(), JSON.parse(t)), f = fresh(); for (const [k, l] of [['champ', CHAMPS], ['troop', TROOPS], ['level', LEVELS]]) if (!l[s[k]]) s[k] = f[k]; s.bolts = Math.max(0, s.bolts); s.gear = Math.max(0, Math.min(7, s.gear | 0)); return s; };
export const S = fresh(); let last = null; // the text we last read or wrote
// Also called when another tab saves, or this one comes back: take the newer progress, so two open tabs cannot undo each other.
const load = () => { let t = null; try { t = localStorage.getItem(KEY); if (t && t !== last) { last = t; Object.assign(S, read(t)); } } catch { if (t) try { localStorage.setItem(KEY + '-broken', t); } catch { /* full */ } } };
load(); if (globalThis.addEventListener) { addEventListener('storage', e => { if (e.key === KEY) load(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); }
export const persist = () => { try { const t = JSON.stringify(S); localStorage.setItem(KEY, t); last = t; } catch { /* private mode: play without saving */ } };
export const wipe = () => { for (const k in S) delete S[k]; Object.assign(S, fresh()); persist(); };
export const gunLv = k => S.guns[k] || 0;
export const cleared = n => S.done[n] > 0;
export const openTo = () => { let n = 0; while (n < 5 && S.done[n]) n++; return n; };
