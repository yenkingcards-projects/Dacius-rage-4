// Every model builds, and none of them is too heavy for a phone.
import * as M from '../js/models.js'; import { PROPS } from '../js/layout.js'; import { DUCKS, TURRETS, GUNS, CHAMPS } from '../js/data.js';
let bad = 0; const tri = g => g.index.count / 3, chk = (n, g, max) => { const t = tri(g); for (const v of g.attributes.position.array) if (!isFinite(v)) { bad++; console.log('NaN', n); break; } if (t > max) { bad++; console.log('heavy', n, t); } return t; };
const row = (o, max) => Object.entries(o).map(([k, f]) => k + ' ' + chk(k, f(), max)).join(', ');
console.log('ducks', row(M.DUCK_GEO, 8600)); console.log('people', row(M.PEOPLE, 22000)); console.log('turrets', row(M.TURRET_GEO, 5200)); console.log('props', row(M.PROP_GEO, 14000));
for (const k in PROPS) if (!M.PROP_GEO[k]) { bad++; console.log('no model for prop', k); }
for (const k in DUCKS) if (!M.DUCK_GEO[k]) bad++; for (const k in TURRETS) if (!M.TURRET_GEO[k]) bad++; for (const k in CHAMPS) if (!M.PEOPLE[k]) bad++;
for (const k in GUNS) { const g = M.GUN_GEO[k](); chk(k, g.body, 5000); chk(k, g.move, 5000); } for (const k in M.SHOT_GEO) chk(k, M.SHOT_GEO[k](), 2000); const c = M.clockGeo(); for (const k in c) chk(k, c[k], 12000);
console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
