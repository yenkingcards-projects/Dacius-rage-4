// Pictures for the menus and story, taken once from the real models: faces, guns, ducks. Nothing to download.
import { T, U, skin, instanced } from './gfx.js';
import { DUCK_GEO, PEOPLE, GUN_GEO } from './models.js';
export const FACE = {}, GUNPIC = {};
export function shoot(gfx) {
  const r = gfx.r, W = 256, rt = new T.WebGLRenderTarget(W, W, { type: T.HalfFloatType, samples: 4 }), sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .05, 30), k = new T.DirectionalLight('#fff0d8', 3.6), b = new T.DirectionalLight('#9a7aff', 3), h = new T.HemisphereLight('#cfe0ff', '#8a6a5a', 1.3); k.position.set(-2, 3, -4); b.position.set(3, 2, 3); sc.add(k, b, h); sc.environment = gfx.scene.environment;
  const fog = U.uFogK.value.x, w = U.uHole.value.w; U.uFogK.value.x = 0; U.uHole.value.w = 0; const px = new Uint16Array(W * W * 4), F = T.DataUtils ? T.DataUtils.fromHalfFloat : hf, cv = document.createElement('canvas'); cv.width = cv.height = W; const cx = cv.getContext('2d'), im = cx.createImageData(W, W);
  const snap = (geo, mat, rig, set) => { const m = instanced(geo, mat, 1, false, rig); m.count = 1; m.setMatrixAt(0, new T.Matrix4()); if (rig) { geo.attributes.iB.setX(0, 0); geo.attributes.iB.setZ(0, 1); } sc.add(m); set(); cam.updateMatrixWorld(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, W, W, px); sc.remove(m); m.dispose(); geo.dispose();
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = ((W - 1 - y) * W + x) * 4, j = (y * W + x) * 4, a = F(px[i + 3]); for (let c = 0; c < 3; c++) { const v = F(px[i + c]) / Math.max(.001, a) * .85, t = Math.min(1, (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14)); im.data[j + c] = 255 * (t < .0031 ? t * 12.92 : 1.055 * Math.pow(t, 1 / 2.4) - .055); } im.data[j + 3] = 255 * Math.min(1, a); } cx.putImageData(im, 0, 0); return cv.toDataURL('image/webp', .9); };
  const pm = skin({ rig: 2 }), dm = skin({ rig: 1 }), gm = skin({ rough: .45, metal: .25, env: 1.1 });
  for (const id in PEOPLE) FACE[id] = snap(PEOPLE[id](), pm, true, () => { cam.fov = 26; cam.position.set(-.75, 1.72, -2.5); cam.lookAt(.02, 1.55, 0); cam.updateProjectionMatrix(); });
  for (const id in DUCK_GEO) FACE[id] = snap(DUCK_GEO[id](), dm, true, () => { cam.fov = 30; cam.position.set(-.9, 1.35, -2.5); cam.lookAt(0, .98, -.1); cam.updateProjectionMatrix(); });
  for (const id in GUN_GEO) { const q = GUN_GEO[id](); q.move && sc.add(q._m = new T.Mesh(q.move, gm)); GUNPIC[id] = snap(q.body, gm, false, () => { cam.fov = 24; cam.position.set(-1.35, .5, -.75); cam.lookAt(0, .0, -.16); cam.updateProjectionMatrix(); }); if (q._m) { sc.remove(q._m); q.move.dispose(); } }
  // the Echo has no face: a dark place with two lights in it
  cx.clearRect(0, 0, W, W); const g = cx.createRadialGradient(128, 130, 10, 128, 130, 122); g.addColorStop(0, '#05010c'); g.addColorStop(.55, '#0e0322'); g.addColorStop(.78, '#7a2ae0'); g.addColorStop(.86, '#e0a8ff'); g.addColorStop(1, 'rgba(120,40,220,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(128, 130, 122, 0, 7); cx.fill(); cx.fillStyle = '#f0e0ff'; for (const x of [98, 158]) { cx.beginPath(); cx.ellipse(x, 122, 9, 13, 0, 0, 7); cx.fill(); } FACE.echo = cv.toDataURL('image/png');
  r.setRenderTarget(null); rt.dispose(); pm.dispose(); dm.dispose(); gm.dispose(); U.uFogK.value.x = fog; U.uHole.value.w = w;
}
const hf = v => { const s = v >> 15 ? -1 : 1, e = v >> 10 & 31, f = v & 1023; return e === 0 ? s * f * 5.96e-8 : e === 31 ? s * 65504 : s * Math.pow(2, e - 15) * (1 + f / 1024); };
