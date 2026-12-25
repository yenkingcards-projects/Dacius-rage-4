// The picture can never stay black. A postage stamp copy of each picture is checked now and then: did the world get drawn, and did the
// light passes keep it? If not, twice running, the picture steps down by itself until the world is back.
// Steps: 0 the full look, 1 no smooth edges, mist, corner shade or reflections, 2 drawn straight to the screen, 3 plain paint and a plain sky.
import * as T from '../lib/three.min.js';
import { S, persist } from './save.js';

export const PW = 24, PH = 14;
// what went wrong in a stamp (4 bytes a cell: seen, drawn, was anything drawn there, is something right against the eye), or '' if all is well
export function judge(px, fade = 0) {
  let n = 0, none = 0, lit = 0, lost = 0, dark = 0;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    if (x > PW * .42 && y < PH * .6) continue; // your own hands and gun live there
    const i = (y * PW + x) * 4, seen = px[i], raw = px[i + 1]; n++; if (px[i + 2] < 128) none++; if (raw < 6) dark++; else if (raw > 40) { lit++; if (seen < 6) lost++; }
  }
  if (none > n * .5) return 'world'; if (fade > .05) return ''; if (lit > n * .2 && lost > lit * .85) return 'light'; return dark > n * .96 ? 'dark' : '';
}

export class Guard {
  constructor(g) { this.g = g; this.t = 0; this.next = 0; this.bad = 0; this.log = []; this.rt = new T.WebGLRenderTarget(PW, PH, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); this.px = new Uint8Array(PW * PH * 4); this.fix = null; }
  // look hard for a while: a run starts, the gear or the size changed
  soon() { this.next = 0; this.t = 0; this.id = (this.id || 0) + 1; this.bad = 0; }
  // once a picture, after it is drawn
  tick(dt) {
    if (this.g.lost) return; this.t += dt; this.next -= dt; const c = this.g.cam; if (!(Math.abs(c.position.x + c.position.y + c.position.z + c.rotation.x + c.rotation.y) < 1e5)) this.mend('lost'); if (this.busy && (this.wait += dt) > 1) { this.busy = false; this.slow = true; this.id++; } /* the quiet way of reading never answered: ask outright */ if (this.next > 0 || this.busy) return; this.next = this.bad ? .12 : this.t < 3 ? .3 : this.t < 12 ? 1 : 4;
    if (this.g.F.uFade.value > .05) return; if (this.g.safe > 1) return this.say(this.screen()); this.stamp(); const r = this.g.r, id = this.id, px = this.px, fade = this.g.F.uFade.value;
    if (!this.slow) { this.busy = true; this.wait = 0; let p; try { p = r.readRenderTargetPixelsAsync(this.rt, 0, 0, PW, PH, px); } catch (e) { p = Promise.reject(e); } Promise.resolve(p).then(() => { if (id !== this.id) { if (!this.slow) this.busy = false; return; } this.busy = false; this.say(judge(px, fade)); }, () => { this.busy = false; this.slow = true; this.next = 0; }); return; }
    r.readRenderTargetPixels(this.rt, 0, 0, PW, PH, px); this.say(judge(px, fade));
  }
  stamp() { const g = this.g, r = g.r, F = g.F; r.setRenderTarget(this.rt); r.clear(); F.uPb.value = 1; g.draw(g.mFin, this.rt); F.uPb.value = 0; r.setRenderTarget(null); }
  // right now, before anybody sees it: draw, look, step down until the world is there
  now(focus) {
    let w = 'dark';
    for (let i = 0; i < 8; i++) {
      if (!this.g.render(focus)) break;
      try {
        if (this.g.safe > 1) w = this.screen();
        else { this.stamp(); this.g.r.readRenderTargetPixels(this.rt, 0, 0, PW, PH, this.px); w = judge(this.px, this.g.F.uFade.value); }
      } catch { w = 'read'; }
      if (!w) { this.soon(); return true; }
      if (i % 2) this.down(w);
    }
    this.soon(); return false;
  }
  // with no light passes there is no stamp to check, so ask the screen itself at a few spots
  screen() { const gl = this.g.r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, q = new Uint8Array(4); if (!W || !H || gl.isContextLost()) return 'world'; let d = 0; this.g.r.setRenderTarget(null); for (let i = 0; i < 15; i++) { gl.readPixels(W * (.08 + (i % 5) * .21) | 0, H * (.38 + (i / 5 | 0) * .26) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); if (Math.max(q[0], q[1], q[2]) < 5) d++; } return d === 15 ? 'dark' : ''; }
  say(w) { if (!w) { this.bad = 0; return; } this.bad++; if (this.bad === 1) this.mend(w); if (this.bad > (w === 'dark' ? 3 : 1)) this.down(w); }
  down(w) { const g = this.g; if (g.safe > 2) { g.onDark?.(); return; } this.log.push([w, g.safe, +this.t.toFixed(1)]); this.bad = 0; g.safeTo(g.safe + 1); this.mend(w); S.safe = { k: g.safe, n: (S.safe && S.safe.n || 0) + 1, w }; persist(); }
  mend(w) { try { if (this.fix) this.fix(w); } catch (e) { console.error(e); } }
  // the plainest paint there is: nothing of ours in it that a phone could trip over
  paint() {
    const g = this.g, P = this.P || (this.P = { a: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), b: new T.MeshLambertMaterial({ color: '#8a8478', side: T.DoubleSide }), c: new T.MeshLambertMaterial({ color: '#66704e', side: T.DoubleSide }) }); g.scene.background = P.bg || (P.bg = new T.Color()); P.bg.copy(g.skyMid()); g.scene.environment = null; g.hemi.intensity = Math.max(1.4, g.hemi.intensity);
    g.scene.traverse(o => { if (!o.isMesh || o.userData.plain) return; o.userData.plain = 1; const m = o.material; if (o === g.sky || m.transparent) { if (o === g.sky || !m.isMeshBasicMaterial) o.layers.disableAll(); return; } o.material = o.userData.flat ? new T.MeshLambertMaterial({ color: o.userData.flat, side: T.DoubleSide }) : m.isShaderMaterial ? P.c : o.geometry.attributes.color ? P.a : P.b; });
  }
}
