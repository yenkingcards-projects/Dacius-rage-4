// Touch, mouse, keyboard and gamepad, all turned into one set of wishes: move, look, fire, and single presses.
import { S } from './save.js';
import { clamp } from './math.js';
export const I = { mx: 0, my: 0, lx: 0, ly: 0, fire: false, aim: false, touch: false, on: false, press: {}, keys: {}, stick: null, lock: false, reset() {} };
export const took = k => { const v = I.press[k]; I.press[k] = false; return v; };
const hit = k => { I.press[k] = true; };
let el = null, joy = null, knob = null;
const KEY = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'swap', KeyF: 'ult', KeyR: 'reload', KeyE: 'ult', Digit1: 'gun0', Digit2: 'gun1', Escape: 'pause', KeyP: 'pause', KeyC: 'crouch', KeyT: 'auto' };
export function initInput(canvas, ui) {
  el = canvas; joy = ui.querySelector('#joy'); knob = joy.firstElementChild; const T = {};
  const setTouch = () => { if (!I.touch) { I.touch = true; document.body.classList.add('touch'); } };
  if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && /iPhone|iPad|Android|Mac/.test(navigator.userAgent) && !matchMedia('(pointer: fine)').matches) setTouch();
  const pad = ui.querySelector('#pad');
  // Left half: a stick appears under your thumb. Right half: slide to look. Every action button can also be slid to look.
  pad.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; setTouch(); e.preventDefault(); const b = e.target.closest('[data-b]'), box = pad.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, left = S.set.lefty ? x > box.width * .55 : x < box.width * .42; try { pad.setPointerCapture(e.pointerId); } catch { /* gone already */ }
    if (b) { const k = b.dataset.b; b.classList.add('on'); T[e.pointerId] = { look: true, b, k, x: e.clientX, y: e.clientY }; if (k === 'fire') I.fire = true; else if (k === 'aim') { I.aim = !I.aim; hit('aim'); } else hit(k); return; }
    if (left && !Object.values(T).some(t => t.stick)) { T[e.pointerId] = { stick: true, x: e.clientX, y: e.clientY }; joy.style.transform = `translate(${x}px,${y}px)`; joy.classList.add('on'); knob.style.transform = ''; return; }
    T[e.pointerId] = { look: true, x: e.clientX, y: e.clientY, t: performance.now(), v: 0 };
  });
  pad.addEventListener('pointermove', e => {
    const t = T[e.pointerId]; if (!t) return; e.preventDefault();
    if (t.stick) { let dx = e.clientX - t.x, dy = e.clientY - t.y; const l = Math.hypot(dx, dy), m = 58; if (l > m * 1.5) { t.x += dx * (1 - m * 1.5 / l); t.y += dy * (1 - m * 1.5 / l); const box = pad.getBoundingClientRect(); joy.style.transform = `translate(${t.x - box.left}px,${t.y - box.top}px)`; dx = e.clientX - t.x; dy = e.clientY - t.y; } const k = Math.min(1, Math.hypot(dx, dy) / m), a = Math.atan2(dy, dx), q = k < .12 ? 0 : (k - .12) / .88; I.mx = Math.cos(a) * q; I.my = Math.sin(a) * q; knob.style.transform = `translate(${Math.cos(a) * k * m}px,${Math.sin(a) * k * m}px)`; return; }
    const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [], p = l.length ? l[l.length - 1] : e, dx = p.clientX - t.x, dy = p.clientY - t.y; t.x = p.clientX; t.y = p.clientY; const sp = Math.hypot(dx, dy), acc = 1 + clamp((sp - 5) / 26, 0, .9), z = 420 / Math.max(360, Math.min(pad.clientWidth, pad.clientHeight)); I.lx += dx * .0052 * z * acc; I.ly += dy * .0044 * z * acc;
  });
  const up = e => { const t = T[e.pointerId]; if (!t) return; delete T[e.pointerId]; if (t.stick) { I.mx = I.my = 0; joy.classList.remove('on'); } if (t.b) { t.b.classList.remove('on'); if (t.k === 'fire') I.fire = Object.values(T).some(q => q.k === 'fire'); } };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('lostpointercapture', up); pad.addEventListener('contextmenu', e => e.preventDefault());
  I.reset = () => { for (const k in T) { if (T[k].b) T[k].b.classList.remove('on'); delete T[k]; } I.mx = I.my = I.lx = I.ly = 0; I.fire = I.aim = false; I.press = {}; I.keys = {}; joy.classList.remove('on'); };
  // desktop
  pad.addEventListener('mousedown', e => { if (I.touch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; if (!I.on) return; if (!document.pointerLockElement && canvas.requestPointerLock) { I.touch = false; document.body.classList.remove('touch'); const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } if (e.button === 0) I.fire = true; if (e.button === 2) { I.aim = true; hit('aim'); } });
  addEventListener('mouseup', e => { if (e.button === 0) I.fire = false; if (e.button === 2) I.aim = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement !== canvas) return; I.lx += e.movementX * .0022; I.ly += e.movementY * .0022; });
  addEventListener('wheel', e => { if (I.on) hit('swap'); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { const was = I.lock; I.lock = document.pointerLockElement === canvas; if (was && !I.lock && I.on) hit('pause'); });
  addEventListener('keydown', e => { if (e.repeat) return; I.keys[e.code] = true; if (!I.on) return; if (KEY[e.code]) { hit(KEY[e.code]); e.preventDefault(); } });
  addEventListener('keyup', e => { I.keys[e.code] = false; }); addEventListener('blur', () => { I.reset(); if (I.on) hit('pause'); });
  for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
}
const GP = {};
export function poll(dt) {
  const k = I.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0); let mx = I.mx + x, my = I.my + y;
  const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected && p.axes.length > 3);
  if (g) { const dz = v => Math.abs(v) < .16 ? 0 : Math.sign(v) * (Math.abs(v) - .16) / .84, c = v => v * Math.abs(v); mx += dz(g.axes[0]); my += dz(g.axes[1]); I.lx += c(dz(g.axes[2])) * dt * 3.6; I.ly += c(dz(g.axes[3])) * dt * 2.6; const b = (i, n) => { const v = g.buttons[i] && g.buttons[i].pressed; if (v && !GP[i]) hit(n); GP[i] = v; }; b(0, 'jump'); b(1, 'dash'); b(2, 'reload'); b(3, 'swap'); b(5, 'ult'); b(9, 'pause'); b(11, 'crouch'); b(4, 'auto'); const f = g.buttons[7] && g.buttons[7].value > .3; if (f !== GP.f) { I.fire = f; GP.f = f; } const a = g.buttons[6] && g.buttons[6].value > .3; if (a !== GP.a) { I.aim = a; GP.a = a; if (a) hit('aim'); } I.pad = true; } else I.pad = false;
  const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } return [mx, my];
}
export const buzz = ms => { if (I.touch && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(ms); } catch { /* not allowed yet */ } };
