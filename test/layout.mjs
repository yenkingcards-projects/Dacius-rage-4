// Every outpost can be finished: you can walk to each point, behind each turret, to each page, and gates really block the way.
import { buildLayout, MAPS, parseWave } from '../js/layout.js';
import { DUCKS, TURRETS } from '../js/data.js';
let bad = 0; const no = (...a) => { bad++; console.log('  FAIL', ...a); };
for (let n = 0; n < MAPS.length; n++) {
  const t0 = performance.now(), L = buildLayout(n), t1 = performance.now(), at = (f, x, z) => { let b = 65535; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (L.walkable(x + i, z + j)) { const o = {}; b = Math.min(b, L.steer(f, x + i, z + j, o)); } return b; };
  let f = L.flow(L.start.x, L.start.z);
  if (!L.walkable(L.start.x, L.start.z)) no(n, 'start blocked');
  if (at(f, L.points[0].x, L.points[0].z) > 999) no(n, 'A unreachable');
  if (at(f, L.points[1].x, L.points[1].z) < 65535) no(n, 'gate A leaks');
  L.remove(L.gates[0].box); f = L.flow(L.start.x, L.start.z);
  if (at(f, L.points[1].x, L.points[1].z) > 999) no(n, 'B unreachable');
  if (at(f, L.points[2].x, L.points[2].z) < 65535) no(n, 'gate B leaks');
  L.remove(L.gates[1].box); f = L.flow(L.start.x, L.start.z);
  if (at(f, L.points[2].x, L.points[2].z) > 999) no(n, 'C unreachable');
  L.turrets.forEach((t, i) => { if (!TURRETS[t.k]) no(n, 'turret kind', t.k); if (at(f, t.x, t.z - 2.2) > 999) no(n, 'no way behind turret', i, t.k); });
  L.amps.forEach((t, i) => { if (![[0, 2.4], [0, -2.4], [2.6, 0], [-2.6, 0]].some(([a, b]) => at(f, t.x + a, t.z + b) < 999)) no(n, 'amp', i); });
  L.tents.forEach((t, i) => { if (at(f, t.x, t.z) > 999) no(n, 'tent', i); });
  L.pages.forEach((t, i) => { if (at(f, t.x, t.z) > 999) no(n, 'page', i); });
  if (L.pages.length !== 3) no(n, 'pages', L.pages.length);
  for (const w of [...MAPS[n].waves.flat(), ...MAPS[n].surge.split('|')]) for (const k of parseWave(w)) if (!DUCKS[k]) no(n, 'duck', k);
  const c = L.points.map(p => L.boxes.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < p.r && b.k !== 'turret').length);
  const t2 = performance.now(); for (let i = 0; i < 2000; i++) L.ray(i % 40 - 20, L.points[0].y + 9, 50, Math.sin(i), -.05, Math.cos(i), 80);
  console.log(`outpost ${n + 1}: build ${(t1 - t0).toFixed(0)} ms, 2000 rays ${(performance.now() - t2).toFixed(1)} ms, props ${L.props.length}, boxes ${L.boxes.length}, cover ${c}, tents ${L.tents.length}, C steps ${at(f, L.points[2].x, L.points[2].z)}`);
}
console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
