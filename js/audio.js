// All sound is made here: no files. sfx(name, {x, z, v}) places a sound around you. music(mood) layers a tune that follows the fight.
import { S } from './save.js';
let C = null, out, mus, sfxG, nb, rev, ears = { x: 0, z: 0, yaw: 0 }; const last = {};
export const listen = (x, z, yaw) => { ears.x = x; ears.z = z; ears.yaw = yaw; };
export function wake() {
  if (C) { if (C.state !== 'running') C.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A({ latencyHint: 'interactive' });
  const cp = C.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = .003; cp.release.value = .16; out = C.createGain(); out.gain.value = .85; out.connect(cp); cp.connect(C.destination);
  mus = C.createGain(); sfxG = C.createGain(); mus.connect(out); sfxG.connect(out); vols();
  nb = C.createBuffer(1, C.sampleRate * 1.5, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  rev = C.createConvolver(); const ir = C.createBuffer(2, C.sampleRate * 1.3, C.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) * .5; } rev.buffer = ir; const rg = C.createGain(); rg.gain.value = .22; rev.connect(rg); rg.connect(out); amps();
}
export const vols = () => { if (C) { mus.gain.value = S.set.music * .62; sfxG.gain.value = S.set.sfx; } };
export const hush = b => { if (C) b ? C.suspend() : C.resume(); };
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
let dst = null;
function tone(f0, f1, d, v, type = 'sine', at = 0, a = .004) { const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, a, d, v); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + a + .03); }
function nz(f, q, d, v, type = 'lowpass', at = 0, f1 = 0, a = .002) { const t = C.currentTime + at, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; env(g, t, a, d, v); s.connect(b); b.connect(g); g.connect(dst); s.start(t, Math.random()); s.stop(t + d + a + .03); }
function quack(p, v, at = 0, long = 1) { const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(), b = C.createBiquadFilter(), b2 = C.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.25, t); o.frequency.exponentialRampToValueAtTime(p * .8, t + .15 * long); b.type = 'bandpass'; b.frequency.setValueAtTime(p * 3.2, t); b.frequency.linearRampToValueAtTime(p * 6, t + .05 * long); b.frequency.linearRampToValueAtTime(p * 3, t + .15 * long); b.Q.value = 3.5; b2.type = 'highpass'; b2.frequency.value = 240; env(g, t, .008, .15 * long, v * 2.4); o.connect(b); b.connect(b2); b2.connect(g); g.connect(dst); o.start(t); o.stop(t + .24 * long); }
const r = (a, b) => a + (b - a) * Math.random();
const F = {
  gerald: () => { nz(2600, .8, .06, .5, 'bandpass'); tone(210, 70, .06, .4, 'square'); nz(500, .7, .09, .34); }, clapper: () => { nz(1400, .5, .22, 1, 'lowpass', 0, 240); tone(170, 42, .24, .9); nz(3200, 1.6, .05, .6, 'bandpass'); nz(3000, 1.6, .06, .4, 'bandpass', .035); }, catseye: () => { nz(5200, .7, .1, .5, 'highpass'); tone(900, 90, .16, .5, 'triangle'); nz(900, .6, .38, .5, 'lowpass', .01, 140); },
  dunker: () => { tone(120, 260, .09, .7); nz(700, 1, .1, .4); }, bounce: () => tone(r(150, 180), 80, .1, .55, 'sine'), mixer: () => nz(r(1600, 2600), 1.3, .09, .2, 'bandpass'), splat: () => { nz(700, 1.4, .1, .3, 'lowpass', 0, 200); }, bread: () => { tone(240, 480, .1, .5, 'square'); nz(1200, 1, .1, .4); }, ding: () => { tone(1568, 1560, .5, .4); tone(2093, 2080, .6, .3, 'sine', .07); },
  empty: () => nz(3000, 3, .03, .3, 'bandpass'), reload: () => { nz(2200, 3, .04, .4, 'bandpass'); nz(1500, 3, .05, .45, 'bandpass', .16); }, loaded: () => { nz(2600, 3, .04, .5, 'bandpass'); tone(500, 760, .05, .22, 'square', .02); }, hiss: () => nz(4200, .6, .9, .3, 'highpass', 0, 2000), swap: () => nz(1800, 2, .06, .26, 'bandpass'), scope: () => tone(900, 1400, .05, .12, 'sine'),
  hit: () => tone(1300, 900, .035, .22, 'square'), head: () => { tone(1900, 2500, .07, .3, 'triangle'); tone(2600, 3100, .08, .22, 'sine', .03); }, plate: () => { tone(r(500, 640), 420, .05, .2, 'square'); nz(4200, 4, .04, .22, 'bandpass'); }, key: () => { tone(1240, 1660, .08, .32, 'square'); tone(2480, 2480, .12, .16, 'sine', .02); }, no: () => tone(220, 180, .1, .25, 'square'),
  bonk: () => { tone(r(520, 640), 150, .12, .55); nz(900, 2, .05, .3, 'bandpass'); }, quack: () => quack(r(210, 300), .3), quacks: () => { quack(250, .3); quack(250, .3, .17); }, die: () => { quack(r(280, 380), .32, 0, 1.4); nz(5000, .5, .2, .12, 'highpass', .05); }, honk: () => { quack(110, .8, 0, 3.4); quack(82, .7, .02, 3.6); nz(300, .6, .5, .5); }, inhale: () => nz(500, 3, .8, .3, 'bandpass', 0, 1500, .3), pop: () => { nz(1800, 1, .05, .3, 'bandpass'); tone(400, 200, .05, .2, 'square'); }, toss: () => tone(300, 620, .16, .16),
  wind: () => tone(140, 640, .8, .22, 'sawtooth', 0, .2), tgun: () => { nz(1800, .8, .06, .4, 'bandpass'); tone(150, 60, .07, .35, 'square'); }, tclap: () => { nz(900, .5, .3, .9, 'lowpass', 0, 120); tone(120, 34, .4, .9); }, laserup: () => { tone(260, 1500, 1.6, .16, 'sawtooth', 0, .5); tone(263, 1510, 1.6, .12, 'square', 0, .5); }, laser: () => { tone(1700, 130, .34, .5, 'sawtooth'); nz(3400, .8, .24, .4, 'highpass'); }, rocket: () => { nz(900, .8, .7, .34, 'bandpass', 0, 2600); }, whistle: () => tone(1700, 500, .8, .13, 'sine', 0, .1), paint: () => nz(r(900, 1500), 1.6, .08, .22, 'bandpass'),
  boom: () => { nz(900, .5, .6, 1, 'lowpass', 0, 80); tone(110, 28, .6, 1); nz(3000, .6, .1, .5, 'bandpass'); }, thud: () => { tone(90, 34, .3, .9); nz(400, .6, .2, .6); }, power: () => { tone(420, 60, .7, .4, 'sawtooth'); }, step: () => nz(r(380, 620), 1, .05, .09), jump: () => nz(700, 1, .1, .16, 'bandpass', 0, 1400), land: () => { nz(420, .8, .1, .28); tone(90, 50, .08, .25); }, dash: () => nz(900, 1.1, .24, .4, 'bandpass', 0, 3200),
  hurt: () => { tone(200, 90, .14, .5, 'square'); nz(900, .8, .1, .4); }, down: () => { tone(300, 50, 1.4, .5, 'sawtooth'); }, heal: () => [523, 659, 784].forEach((f, i) => tone(f, f, .2, .18, 'triangle', i * .06)), cap: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, .3, .26, 'square', i * .09)), tick: () => tone(740, 740, .03, .1, 'square'), full: () => { [330, 415, 494, 659].forEach((f, i) => tone(f, f * 1.01, .4, .24, 'sawtooth', i * .07)); }, page: () => { nz(3000, .8, .3, .2, 'highpass'); [880, 1109, 1319].forEach((f, i) => tone(f, f, .5, .14, 'sine', .08 + i * .09)); }, coin: () => { tone(1180, 1180, .06, .16, 'square'); tone(1570, 1570, .12, .16, 'square', .05); },
  ult: () => { nz(200, .7, 1, .8, 'lowpass', 0, 3000, .6); [110, 165, 220, 330, 440].forEach((f, i) => tone(f, f * 1.02, 1.1, .3, 'sawtooth', .1 + i * .05)); tone(60, 30, 1.2, .9, 'sine', .5); }, clap: () => { for (let i = 0; i < 3; i++) nz(1500, .7, .12, 1, 'bandpass', i * .012); tone(80, 26, .9, 1); nz(500, .5, .9, .8, 'lowpass', .02, 60); }, sweep: () => { tone(330, 220, .3, .16, 'sawtooth'); }, mini: () => { nz(2200, .8, .05, .32, 'bandpass'); tone(170, 60, .05, .3, 'square'); }, hack: () => { for (let i = 0; i < 9; i++) tone(r(500, 2400), r(500, 2400), .04, .16, 'square', i * .055); }, fly: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, .5, .12, 'sine', i * .08)),
  crack: () => { nz(3000, .8, .16, .7, 'highpass'); tone(60, 30, .7, .8); nz(700, 1, .5, .5, 'bandpass', .05, 100); }, hole: () => { tone(48, 30, 3.4, 1, 'sine', 0, .6); tone(72, 40, 3.4, .5, 'sawtooth', 0, 1.2); nz(200, .8, 3.4, .7, 'lowpass', 0, 900, 1.6); }, shut: () => { nz(3000, .7, 1.1, .8, 'bandpass', 0, 120, .7); tone(400, 24, 1.3, .8, 'sine', 0, .4); }, tock: () => { nz(1700, 8, .05, .9, 'bandpass'); tone(330, 280, .05, .3, 'square'); }, tickk: () => { nz(2500, 8, .04, .8, 'bandpass'); }, cuckoo: () => { tone(784, 770, .26, .7, 'triangle'); tone(622, 610, .42, .7, 'triangle', .36); }, gem: () => { const p = r(1180, 1500); tone(p, p * 1.5, .07, .13, 'triangle'); }, level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .24, .2, 'square', i * .055)), talk: () => { for (let i = 0; i < 3; i++) { const p = r(190, 330); tone(p, p * r(.8, 1.3), .06, .14, 'sawtooth', i * .075); } }, bell: () => [262, 524, 786, 1100].forEach((f, i) => tone(f, f, 2.4 - i * .4, .4 / (i + 1), 'sine')), ui: () => tone(620, 820, .05, .18, 'square'), back: () => tone(520, 380, .06, .16, 'square'), buy: () => [523, 784, 1047].forEach((f, i) => tone(f, f, .14, .2, 'square', i * .06)), type: () => tone(r(480, 560), 500, .018, .05, 'square'), etype: () => tone(r(180, 210), 190, .06, .08, 'sine'),
};
const GAP = { quack: .12, die: .05, hit: .03, plate: .05, tgun: .04, mini: .035, splat: .06, step: .1, gem: .035, gerald: .02, bounce: .04, paint: .05, sweep: .12, pop: .03 };
export function sfx(n, o = {}) {
  if (!C || C.state !== 'running' || !F[n]) return; const t = C.currentTime; if (last[n] && t - last[n] < (GAP[n] || .015)) return; last[n] = t;
  let v = o.v === undefined ? 1 : o.v, pan = 0; if (o.x !== undefined) { const dx = o.x - ears.x, dz = o.z - ears.z, d = Math.hypot(dx, dz); v *= 1 / (1 + d * d * .0035 + d * .03); if (v < .02) return; const c = Math.cos(ears.yaw), s = Math.sin(ears.yaw); pan = Math.max(-.85, Math.min(.85, (dx * c - dz * s) / (d + 3))); }
  const g = C.createGain(); g.gain.value = v; dst = g; if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfxG); if (v > .25) p.connect(rev); } else { g.connect(sfxG); if (/clapper|catseye|boom|clap|honk|laser|bell|cuckoo|ult|crack/.test(n)) g.connect(rev); } F[n](); setTimeout(() => g.disconnect(), 4200);
}
// ---- music: a pop punk band. Two distorted guitars, bass, drums, a lead that sings and a crowd that goes "whoa" ----
// mood: 0 quiet (clean guitar), 1 walking (palm mutes), 2 fight (the whole band), 3 the big moment (chorus, double time, the crowd). key: which song.
// v and c: verse and chorus, one chord a bar, in half steps above the root. hook: eighth notes, 1-9 = steps of the major scale, . = keep still, - = hold
const SONGS = [
  { bpm: 172, root: 73.42, v: [0, 7, 9, 5], c: [5, 7, 0, 9], hook: '5.5653-.1.2.3-..5.5686-.5.3.2-..' }, // Honk Hollow
  { bpm: 160, root: 82.41, v: [9, 5, 0, 7], c: [0, 7, 9, 5], hook: '3-3.2.1-5-..3.2.3-3.2.1-2-1-....' }, // Bolt Flats
  { bpm: 178, root: 98.0, v: [9, 9, 5, 7], c: [9, 5, 0, 7], hook: '6.6.5.3-..2.3-..6.6.8.6-5-3-....' }, // Lantern Keep
  { bpm: 186, root: 87.31, v: [0, 5, 0, 7], c: [5, 0, 7, 0], hook: '1.3.5-5.6.5.3-..1.3.5-5.4.3.2-..' }, // Supper Pier
  { bpm: 190, root: 82.41, v: [9, 7, 5, 7], c: [5, 7, 9, 0], hook: '6-6.7.8-..7.6.5-6-6.7.8-9-8-....' }, // the Emperor's Seat
  { bpm: 168, root: 92.5, v: [9, 5, 9, 4], c: [9, 5, 0, 4], hook: '3-..6-..5.3.2-..3-..6-..7-8-6-..' }, // the Void
  { bpm: 158, root: 98.0, v: [0, 5, 9, 7], c: [0, 7, 5, 5], hook: '3.5-..6.5-3-....3.5-..8.6-5-....' }, // Wednesday
  { bpm: 182, root: 110 * .75, v: [0, 7, 9, 5], c: [0, 7, 9, 5], hook: '8.8.7.5-..5.6-..8.8.9.8-6-5-....' }, // the opening film
], MAJ = [0, 2, 4, 5, 7, 9, 11];
let M = { on: false, step: 0, next: 0, mood: 0, key: 0, bar: 0, hit: 1 }, timer = 0, B = null;
// guitars go through a wave shaper (that is the crunch) and then a speaker (a low-pass)
function amps() {
  const curve = k => { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const q = i / 512 - 1; c[i] = Math.tanh(q * k) * .9; } return c; }, bus = (drive, lo, hi, vol, pan, to = mus) => { const i = C.createGain(), h = C.createBiquadFilter(), s = C.createWaveShaper(), l = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); h.type = 'highpass'; h.frequency.value = lo; s.curve = curve(drive); l.type = 'lowpass'; l.frequency.value = hi; l.Q.value = .8; g.gain.value = vol; if (p.pan) p.pan.value = pan; i.connect(h); h.connect(s); s.connect(l); l.connect(g); g.connect(p); p.connect(to); return i; };
  const vox = C.createGain(), vg = C.createGain(); vg.gain.value = 1.3; for (const [f, q] of [[480, 5], [900, 6], [2500, 7]]) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; vox.connect(b); b.connect(vg); } vg.connect(mus); vg.connect(rev);
  B = { l: bus(9, 90, 3900, .2, -.75), r: bus(11, 100, 3500, .2, .75), bass: bus(2.6, 38, 900, .42, 0), lead: bus(5, 220, 4600, .17, .12), clean: bus(1.2, 120, 5200, .5, -.1), vox }; const d = C.createDelay(.5), fb = C.createGain(); d.delayTime.value = .26; fb.gain.value = .24; B.lead.connect(d); d.connect(fb); const q = C.createGain(); q.gain.value = .3; fb.connect(q); q.connect(mus);
}
// one string: hold for d, then let go
function str(to, f, d, v, at, type = 'sawtooth', det = 0, ring = .05) { const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .005); g.gain.setTargetAtTime(v * .55, t + .02, d * .7); g.gain.setTargetAtTime(.0001, t + d, ring); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + ring * 6); return o; }
function chord(f, d, at, mute) { for (const [to, a] of [[B.l, -7], [B.r, 8]]) { if (mute) { str(to, f, .035, .34, at, 'triangle', a, .022); str(to, f * 1.4983, .03, .16, at, 'triangle', a, .02); } else for (const m of [1, 1.4983, 2]) str(to, f * m, d, m === 2 ? .13 : .22, at, 'sawtooth', a + m * 2); } }
export function music(mood, key) { if (key !== undefined && key !== M.key) { M.key = key; M.bar = 0; M.step = 0; } if (mood !== M.mood) { M.hit = 1; if (mood === 3) M.bar = 8; } M.mood = mood; if (!C) return; if (!timer) { M.next = C.currentTime + .1; timer = setInterval(sched, 50); } }
export const stopMusic = () => { clearInterval(timer); timer = 0; };
const kick = at => { tone(165, 44, .12, .8, 'sine', at); nz(3000, .8, .012, .22, 'bandpass', at); }, snare = (at, v = 1) => { nz(2100, .6, .13, .42 * v, 'bandpass', at); nz(6500, .6, .1, .2 * v, 'highpass', at); tone(240, 150, .07, .32 * v, 'triangle', at); }, hat = (at, o) => nz(9000, .8, o ? .13 : .03, o ? .1 : .075, 'highpass', at), crash = at => { nz(5200, .4, 1.3, .24, 'highpass', at); nz(8800, .5, .8, .12, 'highpass', at); }, tom = (at, f) => tone(f, f * .5, .16, .6, 'sine', at);
function sched() {
  if (C.state !== 'running') { M.next = C.currentTime + .1; return; } if (M.next < C.currentTime - .5) M.next = C.currentTime + .05;
  while (M.next < C.currentTime + .2) {
    const at = M.next - C.currentTime, q = SONGS[M.key] || SONGS[0], s = M.step, bar = M.bar % 16, m = M.mood, ch = m === 3 || bar > 7, c = (ch ? q.c : q.v)[bar % 4], next = (ch ? q.c : q.v)[(bar + 1) % 4], f = q.root * Math.pow(2, (c > 6 && q.root > 80 ? c - 12 : c) / 12), sp = 15 / q.bpm, e = s >> 1, on8 = s % 2 === 0, save = dst, turn = bar % 8 === 7; dst = mus;
    const deg = (n, o) => q.root * o * Math.pow(2, (MAJ[(n - 1) % 7] + 12 * Math.floor((n - 1) / 7)) / 12);
    if (!s && M.hit) { if (m > 1) crash(at); M.hit = 0; } else if (!s && bar % 8 === 0 && m > 1) crash(at);
    if (m === 0) { // on your own in a bedroom with a clean guitar
      if (on8) { const n = [1, 2, 3, 4, 3, 4, 2, 3][e], z = f * [1, 1.4983, 2, 2.52, 2.9966][n]; str(B.clean, (c === 9 || c === 4) && n === 3 ? f * 2.3784 : z, sp * 3, .17, at, 'triangle', 0, .2); if (!e) str(B.bass, f, sp * 14, .16, at, 'triangle', 0, .1); } if (bar > 7 && s % 4 === 0) hat(at);
      if (on8 && bar > 7) hook(.05, 2, B.clean, 'triangle');
    } else {
      const chug = m === 1 || !ch;
      if (on8) {
        if (chug) { const acc = m > 1 && (e === 0 || e === 3 && bar % 2 || e === 6 && turn); chord(f, sp * (acc ? 3.4 : 1), at, !acc); } else if ([0, 2, 3, 5, 6, 7].includes(e)) chord(e === 7 ? q.root * Math.pow(2, (next > 6 && q.root > 80 ? next - 12 : next) / 12) : f, sp * (e === 0 || e === 3 ? 3.7 : 1.8), at);
        str(B.bass, e === 7 && !chug ? f * 1.4983 : f, sp * 1.75, m === 1 ? .3 : .42, at, 'sawtooth', 0, .02);
      }
      if (m === 1) { if (!s || s === 10) kick(at); if (s === 8) snare(at, .7); if (s % 4 === 0) hat(at); }
      else if (turn && s > 7) { if (s % 2 === 0 || s > 11) s > 13 ? tom(at, 110) : s > 11 ? tom(at, 150) : snare(at, .6 + s * .03); } // fill
      else if (m === 3) { if (s % 4 === 0) kick(at); if (s % 4 === 2) snare(at); if (on8) hat(at, 1); } // skate-punk beat
      else { if (s === 0 || s === 6 || s === 10 || (s === 14 && bar % 2)) kick(at); if (s === 4 || s === 12) snare(at); if (on8) hat(at, ch); }
      if (on8 && m > 1 && (ch || bar > 3)) hook(m === 3 ? .3 : ch ? .27 : .15, 4, B.lead, 'sawtooth', ch);
      if (on8 && ch && m === 3) { const w = '5---6---5---3-2-'[(bar % 2) * 8 + e]; if (w !== '-') { const n = +w, d = sp * 2 * (e > 3 && bar % 2 ? 1.8 : 3.6); for (const [h, dt] of [[1, -14], [1, 12], [2, 5], [.5, 0]]) str(B.vox, deg(n, 2) * h, d, .13, at, 'sawtooth', dt, .08); } }
    }
    function hook(v, o, to, ty, oct) { const i = (bar % 4) * 8 + e, n = q.hook[i]; if (!n || n === '.' || n === '-') return; let l = 1; while (q.hook[i + l] === '-') l++; str(to, deg(+n, o), sp * 2 * l * .92, v, at, ty, 4, .04); if (oct) str(to, deg(+n, o / 2), sp * 2 * l * .92, v * .8, at, ty, -6, .04); }
    dst = save; M.step = (s + 1) % 16; if (!M.step) M.bar++; M.next += sp;
  }
}
