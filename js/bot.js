// A bot that plays an outpost, for testing: ?debug&bot in the browser, or test/play.mjs without one.
import { I } from './input.js';
import { wrapA, clamp } from './math.js';
export function bot(G, skill = 1) {
  const L = G.L, f = new Uint16Array(L.flow(L.start.x, L.start.z).length), o = {}; let at = '', T = 0, str = 1, sT = 0, stuck = 0, lx = 0, lz = 0, side = 0;
  return dt => {
    const p = G.p, c = L.points[Math.min(2, G.point)]; T -= dt; sT -= dt; if (sT < 0) { sT = .8 + Math.random(); str = Math.random() < .5 ? -1 : 1; } let gx = c.x, gz = c.z;
    const key = gx.toFixed(1) + gz.toFixed(1) + L.gates.map(g => g.shut).join(''); if (key !== at) { at = key; L.flow(gx, gz, f); }
    let e = p.tgt; const near = G.foes.l.some(q => !q.side && Math.hypot(q.x - p.x, q.z - p.z) < 7), look = (x, y, z) => ({ yaw: Math.atan2(p.x - x, p.z - z), pitch: Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)), d: Math.hypot(x - p.x, z - p.z) }); const mk = !near && G.marks.find(m => m.live() && L.sees(p.x, p.y + 1.6, p.z, m.x, m.y, m.z)); if (mk) e = look(mk.x, mk.y, mk.z);
    // turrets: run round the back while they look somewhere else
    const tu = !mk && G.turrets.l.find(t => !t.side && t.hp > 0 && t.p <= G.point && Math.hypot(t.x - p.x, t.z - p.z) < 16 && !G.turrets.guarded(t)); if (tu && p.hp > 50) { gx = tu.x + Math.sin(tu.yaw) * 5; gz = tu.z + Math.cos(tu.yaw) * 5; if (!near && L.sees(p.x, p.y + 1.6, p.z, tu.kx, tu.y + tu.d.h, tu.kz) && tu.back(p.x, p.z) > .1) e = look(tu.kx, tu.y + tu.d.h, tu.kz); }
    if (e) { const k = clamp(dt * (5 + 6 * skill)); p.yaw += wrapA(e.yaw - p.yaw) * k; p.pitch += (e.pitch - p.pitch) * k; } else { let best = null, bd = 60; for (const q of [...G.foes.l, ...G.turrets.l, ...G.marks.filter(m => m.live())]) if (!q.side && q.hp !== 0 && !(q.p > G.point)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && L.sees(p.x, p.y + 1.6, p.z, q.x, q.y + (q.d ? q.d.h || q.d.eye * .7 : 0), q.z, q.box)) { bd = d; best = q; } } if (best) { const d = Math.hypot(best.x - p.x, best.z - p.z); p.yaw += wrapA(Math.atan2(p.x - best.x, p.z - best.z) - p.yaw) * clamp(dt * 6); p.pitch += (Math.atan2(best.y + (best.d ? best.d.h || best.d.eye * .7 : 0) - p.y - 1.6, d) - p.pitch) * clamp(dt * 6); } }
    L.steer(f, p.x, p.z, o); let wx = o.x, wz = o.z; if (tu && p.hp > 50) { const l = Math.hypot(gx - p.x, gz - p.z) || 1; wx = (gx - p.x) / l; wz = (gz - p.z) / l; } const d = Math.hypot(gx - p.x, gz - p.z); if (d < 4) { const a = G.t * .7; wx = Math.cos(a) * .8 + (gx - p.x) * .2; wz = Math.sin(a) * .8 + (gz - p.z) * .2; } if (p.hp < 45 && d > 7) { wx *= -.5; wz *= -.5; } if (e && d > 5 && p.hp > 45) { wx = wx * .5 + Math.cos(p.yaw) * str * .7; wz = wz * .5 - Math.sin(p.yaw) * str * .7; }
    if (!e && !G.foes.foes) p.yaw += wrapA(Math.atan2(-wx, -wz) - p.yaw) * clamp(dt * 4);
    const s = Math.sin(p.yaw), k = Math.cos(p.yaw); I.mx = wx * k - wz * s; I.my = wx * s + wz * k; I.aim = p.g.k === 'catseye' && !!e && e.d > 18;
    stuck = Math.hypot(p.x - lx, p.z - lz) < dt * 1.2 ? stuck + dt : 0; lx = p.x; lz = p.z; if (stuck > .5) { I.press.jump = 1; side = Math.random() < .5 ? 1 : -1; if (stuck > 1.2) { p.vx += k * side * 6; p.vz -= s * side * 6; } }
    if (T < 0) { T = .3; if (Math.random() < .12 * skill) I.press.dash = 1; if (G.turrets.rings.some(r => !r.side && Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - r.r) < 5) && Math.random() < .8 * skill) I.press.jump = 1; if (G.rage >= 100 && (G.foes.foes > 3 || G.st !== 'push')) I.press.ult = 1; if (Math.random() < .04) I.press.swap = 1; }
  };
}
