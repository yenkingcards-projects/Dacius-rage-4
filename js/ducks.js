// The ducks: the Echo's flock, and Pim. Everything faces north (-z). Parts: 0 body, 1 head, 2 and 3 feet, 4 and 5 wings (see RIG in gfx.js).
// These come in crowds, so each stays under about 8500 triangles.
import { kit, on } from './geo.js';
const PI = Math.PI, INK = '#1c1d26', STEEL = '#8f9bab', WOOD = '#9a6a3c', WOOD2 = '#6d4526', BRASS = '#e0a83c', BILL = '#ff9420', BILL2 = '#d8621a', PURP = '#8a2ae0', GLOW = '#d070ff', both = f => { f(-1); f(1); };
// skins to hang things on: the body, then a head that sits nk higher
const BODY = nk => [[.17, .1, .13, 0, .05], [.24, .28, .34, 0, .05], [.38, .41, .48, 0, .04], [.56, .45, .5, 0, .02], [.72, .4, .43, 0, -.02], [.86, .29, .32, 0, -.09], [.97, .205, .22, 0, -.15], [1.06 + nk, .175, .175, 0, -.17]];
const HEAD = h => [[h - .27, .1, .1, 0, -.17], [h - .19, .235, .22, 0, -.18], [h - .06, .315, .29, 0, -.2], [h + .08, .305, .295, 0, -.19], [h + .2, .22, .22, 0, -.18], [h + .28, .1, .1, 0, -.17], [h + .3, .02, .02, 0, -.17]];
// one feather from a to b, w wide, bent by up in the middle
const plume = (k, a, b, w, c, up = 0, o = {}) => k.tube([a, [(a[0] + b[0]) / 2 + (o.out || 0), (a[1] + b[1]) / 2 + up, (a[2] + b[2]) / 2], b], [w * .55, w, w * .16], c, { seg: 5, sub: 2, fl: .24, axis: 1, ...o });
function duck(k, o) {
  const c = o.c, w = o.w || c, tip = o.tip || w, hc = o.head || c, bl = o.belly || c, nk = o.neck || 0, hy = 1.14 + nk, B = BODY(nk), H = HEAD(hy);
  k.made('feather').part(0).loft(B, c, 0, 0, 0, { seg: 18, sub: 2 });
  // a soft bib, its edge cut into feathers
  k.wrap(B, a => .24 + .05 * a * a, a => .84 - .22 * a * a, .016, bl, { a0: -1.02, a1: 1.02, seg: 14, rows: 4 });
  // tail: a fan with a curl on top
  k.sph(.2, c, 0, .56, .42, { sx: 1.05, sy: .72, sz: 1.15, rx: -.5, seg: 10, rows: 7 });
  for (let i = -2; i <= 2; i++) k.tube([[i * .055, .57, .46], [i * .12, .73 - Math.abs(i) * .02, .66], [i * .165, .93 - Math.abs(i) * .07, .77]], [.075, .1, .03], i % 2 ? tip : w, { seg: 6, sub: 2, fl: .26, ref: [i * .18, .8, -.6] }); if (!o.noCurl) k.tube([[0, .66, .5], [0, .86, .56], [0, .98, .48], [0, .93, .4]], [.05, .045, .034, .012], hc, { seg: 5, sub: 2 });
  // head: skull, crest, bill, eyes
  k.part(1, 0, hy - .12, -.16).loft(H, hc, 0, 0, 0, { seg: 16, sub: 2 }); if (o.cheek) both(s => k.sph(.1, o.cheek, s * .2, hy - .08, -.36, { sz: .5, sy: .8, ry: -s * .5, seg: 9, rows: 6 }));
  if (!o.bald) for (const [x, z, l] of [[0, -.24, .2], [-.05, -.17, .16], [.05, -.16, .18]]) plume(k, [x, hy + .26, z], [x * 2.4, hy + .27 + l, z + .14], .05, hc, .04);
  k.made('gloss').frame(0, hy - .07, -.43, -PI / 2 + .06); // the bill: forward is up in this frame
  k.loft([[-.06, .13, .1, 0, .015], [.05, .125, .07, 0, .012], [.14, .13, .042, 0, -.006], [.23, .145, .034, 0, -.004], [.29, .105, .026, 0, .008], [.31, .03, .012, 0, .012]], o.bill || BILL, 0, 0, 0, { seg: 12, sub: 2 });
  const gape = o.nice ? .1 : .3; k.frame(0, hy - .115, -.41, -PI / 2 - gape).loft([[-.04, .1, .035], [.08, .1, .028], [.19, .115, .022], [.245, .07, .016], [.26, .02, .008]], o.bill2 || BILL2, 0, 0, 0, { seg: 10, sub: 1 }).loft([[0, .07, .02], [.1, .07, .018], [.19, .05, .01]], '#c03a5a', 0, 0, .028, { seg: 7, sub: 1 }).frame();
  both(s => k.made('paint').sph(.014, '#5a2408', s * .042, hy + .005, -.535, { sz: 1.5, seg: 5, rows: 4 }));
  both(s => {
    const p = on(H, s * .5, hy + .085, -.022), m = o.nice ? -.5 : o.mood === undefined ? 1 : o.mood, r = o.eyeR || 1; k.frame(p[0], p[1], p[2], .08, -s * .36, 0, r, s);
    k.made('eye').sph(.102, '#ffffff', 0, 0, 0, { sy: 1.14, sz: .5, seg: 13, rows: 9 }).sph(.062, o.eye || GLOW, -.012, -.012, -.033, { sz: .36, seg: 11, rows: 6, em: o.nice ? 0 : .6 }).sph(.034, '#0a0612', -.013, -.012, -.05, { sz: .3, seg: 8, rows: 6 }).sph(.014, '#ffffff', .012, .02, -.058, { sz: .4, em: .9, seg: 6, rows: 4 });
    if (!o.noLid) k.made('feather').sph(.111, hc, 0, o.nice ? .062 : .04, .004, { sy: o.nice ? .6 : .78, sz: .56, rz: m * .42, seg: 11, rows: 7 });
    if (!o.noBrow) k.made('hair').tube([[-.1, .075 - m * .035, -.05], [0, .12, -.06], [.12, .125 + m * .055, -.03]], [.022, .032, .008], o.brow || '#2c1a10', { seg: 5, sub: 2, fl: .8 }); k.frame();
  });
  // legs and webbed feet
  if (!o.noFeet) both(s => { const x = s * .19; k.made('gloss').part(s < 0 ? 2 : 3, x, .34, 0).tube([[x, .36, .03], [x, .2, .045], [x, .05, .02]], [.05, .036, .045], BILL2, { seg: 6, sub: 1 }).sph(.045, BILL, x, .2, .04, { seg: 6, rows: 5 }); for (const t of [-1, 0, 1]) k.tube([[x, .055, .03], [x + t * .07, .045, -.12], [x + t * .13, .03, -.25 + Math.abs(t) * .05]], [.036, .034, .03], BILL, { seg: 5, sub: 1 }); k.frame(x, .026, -.08).loft([[-.018, .115, .13], [.012, .1, .115]], BILL, 0, 0, 0, { seg: 7, sub: 1 }).frame(); });
  // wings: a folded one, or an arm that holds something at [x, y, z]
  k.made('feather'); both(s => {
    const h = s > 0 ? o.right : o.left; k.part(s < 0 ? 5 : 4, s * .4, .78, 0);
    if (h) {
      const [x, y, z] = h, e = [s * (Math.abs(x) + .05), y - .06, z * .3 + .06]; k.tube([[s * .32, .8, -.03], e, [x, y, z + .05]], [.13, .12, .085], w, { seg: 8, sub: 2 });
      for (let i = 0; i < 4; i++) { const t = i / 3, a = [e[0] + (x - e[0]) * (1 - t) * .8, e[1] + .02 + (y - e[1]) * (1 - t) * .8, e[2] + (z - e[2]) * (1 - t) * .7]; plume(k, a, [a[0] + s * .05, a[1] - .24 - t * .04, a[2] + .16 + t * .16], .085, i % 2 ? tip : w, 0, { out: s * .03 }); }
      for (let i = 0; i < 3; i++) k.tube([[x + s * .07, y + .05 - i * .055, z + .06], [x + s * .075, y + .05 - i * .055, z - .03], [x - s * .03, y + .04 - i * .055, z - .075]], [.036, .038, .026], tip, { seg: 5, sub: 1 });
    } else {
      k.sph(.235, w, s * .405, .7, -.03, { sx: .42, sy: .92, sz: 1.15, seg: 11, rows: 8 });
      for (let i = 0; i < 5; i++) plume(k, [s * .46, .73 - i * .055, .02], [s * (.44 - i * .012), .7 - i * .1, .56 - i * .075], .085, i % 2 ? w : tip, -.03, { out: s * .06 });
      for (let i = 0; i < 4; i++) plume(k, [s * .485, .82 - i * .07, -.1], [s * .515, .72 - i * .085, .2 - i * .025], .075, w, 0, { out: s * .03 });
    }
  });
  k.made(null); return { B, H, hy };
}
const scarf = (k, c, c2, tail = 1, y = .99) => { k.made('cloth').part(0).tor(.225, .07, c, 0, y, -.155, { rx: PI / 2 + .1, seg: 18 }).tor(.24, .055, c2, 0, y - .07, -.16, { rx: PI / 2 + .16, seg: 18 }); if (tail) k.tube([[.13, y - .05, -.34], [.17, y - .22, -.47], [.16, y - .42, -.56]], [.05, .07, .06], c, { seg: 6, sub: 2, fl: .3 }).tube([[.16, y - .36, -.545], [.16, y - .42, -.565]], .068, c2, { seg: 6, sub: 1, fl: .34 }); };
const done = (k, ao = .5) => k.done({ ao });
export const DUCK_GEO = {
  // a duckling in a big tin hat, with a club
  waddler() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#ffcf33', belly: '#fff0a8', w: '#f7b51e', tip: '#ffdf6a', right: [.56, .62, -.3], bald: 1 });
    k.part(1, 0, 1.02, -.16).made('metal').wrap(H, a => hy + .08 - .035 * Math.cos(a), hy + .3, .055, '#6a7890', { dome: 1, seg: 18, rows: 4 }).tor(.35, .03, '#8b9ab2', 0, hy + .1, -.19, { rx: PI / 2 + .1, sy: .96, seg: 20 }).made('gloss').tube([[0, hy + .2, -.47], [0, hy + .4, -.32], [0, hy + .43, -.12], [0, hy + .3, .08]], [.02, .05, .055, .025], PURP, { seg: 5, sub: 2, em: .35 }); both(s => k.made('metal').sph(.028, BRASS, s * .33, hy + .14, -.2, { seg: 6, rows: 4 }));
    k.made('cloth').part(0).tube([-2.6, -1.4, -.5, .5, 1.5, 2.7].map((a, i) => on(B, a, [.72, .6, .5, .62, .76, .8][i], .035)), .036, '#5a3a22', { seg: 5, sub: 2, fl: .4, axis: 1 }).made('gloss'); const q = on(B, .02, .55, .045); k.sph(.05, GLOW, ...q, { em: .7, sz: .6 }).made('metal').tor(.056, .014, BRASS, ...q, { seg: 12 });
    k.part(4, .4, .78, 0).made('wood').tube([[.56, .4, -.16], [.56, .62, -.3], [.56, .84, -.45], [.56, 1.02, -.57]], [.034, .036, .085, .1], WOOD, { seg: 8, sub: 2 }).made('metal').tube([[.56, .8, -.42], [.56, .84, -.447]], .098, STEEL, { seg: 9, sub: 1 }).tube([[.56, .95, -.523], [.56, .99, -.55]], .108, STEEL, { seg: 9, sub: 1 }); return done(k);
  },
  // a grey goose with a beret, dark glasses pushed up, and a pop gun
  gunner() {
    const k = kit({ lean: 1 }), { B, hy } = duck(k, { c: '#8b98aa', belly: '#e4eaf2', head: '#6c7b92', w: '#59677c', tip: '#8494aa', neck: .24, right: [.5, .72, -.24], left: [-.3, .74, -.5], cheek: '#dfe6ee', bald: 1 });
    k.part(1, 0, 1.26, -.16).made('cloth').loft([[-.05, .27, .27], [0, .3, .3], [.07, .36, .34, .05, .02], [.13, .27, .25, .08, .03], [.16, .06, .06, .09, .03]], '#a02038', 0, hy + .23, -.17, { rz: -.16, seg: 14, sub: 1 }).tor(.275, .03, INK, 0, hy + .19, -.17, { rx: PI / 2, ry: -.16, seg: 18 }).made('metal').sph(.055, BRASS, .15, hy + .28, -.45, { sz: .4, em: .15 }).made('gloss').sph(.028, GLOW, .15, hy + .28, -.475, { em: .8, seg: 6, rows: 4 });
    scarf(k, '#a02038', '#701428', 0, 1); k.made('cloth').tube([-2.4, -1.2, -.4, .4, 1.3, 2.5].map((a, i) => on(B, a, [.8, .74, .62, .48, .42, .5][i], .02)), .05, '#4a3424', { seg: 5, sub: 2, fl: .4, axis: 1 }).made('metal'); for (let i = 0; i < 5; i++) { const q = on(B, -.75 + i * .33, .68 - i * .058, .045); k.cyl(.024, .024, .1, BRASS, ...q, { seg: 6 }).sph(.024, GLOW, q[0], q[1] + .055, q[2], { em: .6, seg: 6, rows: 4 }); }
    k.part(4, .4, .78, 0).made('gloss').box(.12, .17, .46, '#3a4252', .5, .82, -.3, { b: .035 }).box(.125, .05, .3, '#a02038', .5, .85, -.3, { b: .02 }).made('wood').box(.09, .15, .3, WOOD, .5, .78, .02, { rx: -.2, b: .03 }).made('metal').cyl(.05, .05, .5, '#4c5668', .5, .84, -.7, { rx: PI / 2 }).cyl(.095, .055, .16, BRASS, .5, .84, -.95, { rx: -PI / 2, open: 1 }).tor(.06, .014, BRASS, .5, .84, -.62, { seg: 12 }).tor(.06, .014, BRASS, .5, .84, -.74, { seg: 12 }).made('gloss').box(.08, .22, .11, GLOW, .5, .66, -.34, { em: .55, rx: .15, b: .025 }).sph(.045, GLOW, .5, .84, -.95, { em: .9, seg: 7, rows: 5 }); return done(k);
  },
  // the officer: a cocked hat, gold shoulders and a horn as big as its chest
  honker() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#fbf6ea', belly: '#ffffff', w: '#fbf6ea', tip: '#5b2a8a', brow: '#5a1010', bald: 1, neck: .05 });
    k.part(0).made('cloth').wrap(B, .4, a => .93 - .03 * Math.abs(a), .03, '#4a2080', { a0: .75, a1: 5.53, seg: 18, rows: 3 }).wrap(B, .36, .43, .042, BRASS, { a0: .7, a1: 5.58, seg: 18, rows: 1 }).tor(.24, .06, BRASS, 0, .97, -.14, { rx: PI / 2 + .1, seg: 16 }); both(s => { k.made('metal').sph(.14, BRASS, s * .37, .86, -.04, { sy: .45, seg: 11, rows: 7 }); for (let i = 0; i < 5; i++) k.cyl(.018, .014, .1, '#ffd36a', s * (.45 + .02 * Math.sin(i * .8)), .8, -.13 + i * .045, { seg: 5 }); });
    k.made('metal').frame(0, .7, -.42, -PI / 2).loft([[-.1, .06, .06], [.1, .07, .07], [.24, .13, .13], [.34, .26, .26], [.36, .29, .29]], '#ffc23a', 0, 0, 0, { seg: 18, open: 1, sub: 2 }).loft([[.02, .02, .02], [.33, .235, .235]], '#7a3aa8', 0, 0, 0, { seg: 16, sub: 1, em: .25 }).tor(.29, .025, '#ffe08a', 0, .36, 0, { rx: PI / 2, seg: 22 }).sph(.09, GLOW, 0, .26, 0, { em: .9 }).frame().tube([[0, .7, -.38], [.24, .62, -.44], [.36, .74, -.22], [.3, .9, -.2]], .035, BRASS, { seg: 6 });
    k.part(1, 0, 1.02, -.16).made('cloth').loft([[-.02, .33, .22, 0, 0], [.03, .43, .24, 0, 0], [.13, .3, .19], [.24, .15, .12], [.27, .04, .03]], '#4a2080', 0, hy + .2, -.16, { seg: 16, sub: 2 }).made('metal').tube([[-.42, hy + .24, -.2], [-.2, hy + .21, -.38], [0, hy + .24, -.41], [.2, hy + .21, -.38], [.42, hy + .24, -.2]], .022, BRASS, { seg: 5 }).made('gloss').sph(.05, GLOW, 0, hy + .31, -.375, { em: .8, sz: .5 }); plume(k.made('feather'), [.08, hy + .36, -.16], [.3, hy + .72, .06], .09, '#ff5a8a', .1, { out: -.06 }); return done(k);
  },
  // the flyer: a mallard with lit goggles, a rotor pack and two guns
  drake() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#7d6a58', belly: '#dcd3c2', head: '#0f8f56', w: '#5c5148', tip: '#3a6ad8', noFeet: 1, noLid: 1, noBrow: 1, cheek: '#1aa868', bill: '#ffc21e', bill2: '#c98a14' });
    k.part(0).made('feather').tor(.215, .04, '#ffffff', 0, .955, -.145, { rx: PI / 2 + .1, seg: 16 }); both(s => { k.made('gloss').tube([[s * .15, .24, .1], [s * .17, .16, .26], [s * .18, .12, .4]], [.045, .036, .03], BILL2, { seg: 5, sub: 1 }); for (const t of [-1, 0, 1]) k.tube([[s * .18, .12, .38], [s * .18 + t * .07, .06, .5]], [.03, .026], BILL, { seg: 5, sub: 1 }); });
    k.part(1, 0, 1.02, -.16).made('cloth').wrap(H, a => hy + .06 + .02 * Math.cos(a), a => hy + .14 + .02 * Math.cos(a), .02, '#4a3020', { seg: 16, rows: 1 }); both(s => { const p = on(H, s * .5, hy + .09, .0); k.frame(p[0], p[1], p[2], .05, -s * .38, 0); k.made('metal').cyl(.128, .115, .1, BRASS, 0, 0, -.02, { rx: PI / 2, seg: 14 }).made('gloss').sph(.105, '#ff5ad0', 0, 0, -.06, { sz: .45, em: .65, seg: 12, rows: 7 }).sph(.024, '#ffffff', .03, .04, -.105, { em: .9, seg: 6, rows: 4 }).frame(); });
    k.part(0).made('cloth').wrap(B, .42, .9, .025, '#5a3a24', { a0: 1.1, a1: 5.18, seg: 14, rows: 3 }).made('gloss').box(.42, .4, .24, '#3b465a', 0, .78, .5, { b: .07 }).box(.3, .07, .26, '#ff8a1e', 0, .84, .51, { b: .02 }).made('metal'); both(s => k.cyl(.075, .09, .3, STEEL, s * .2, .66, .62, { seg: 9 }).cyl(.07, .02, .1, '#ff7ae0', s * .2, .47, .62, { em: .8, seg: 8 }));
    k.cyl(.028, .035, .68, STEEL, 0, 1.24, .5, { seg: 7 }).sph(.055, BRASS, 0, 1.6, .5, { seg: 8, rows: 6 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.made('gloss').box(.62, .016, .11, '#c8d2e0', Math.cos(a) * .33, 1.58, .5 - Math.sin(a) * .33, { ry: a, rx: .16, b: 0 }).box(.07, .02, .115, '#ff5ad0', Math.cos(a) * .6, 1.58, .5 - Math.sin(a) * .6, { ry: a, rx: .16, b: 0, em: .6 }); }
    both(s => k.made('metal').box(.1, .12, .3, '#4a5468', s * .32, .42, -.3, { b: .03 }).cyl(.05, .05, .34, INK, s * .32, .43, -.52, { rx: PI / 2, seg: 8 }).tor(.055, .014, BRASS, s * .32, .43, -.6, { seg: 10 }).sph(.046, GLOW, s * .32, .43, -.69, { em: .9, seg: 7, rows: 5 })); return done(k, .3);
  },
  // the baker: a tall hat, an apron and a basket of long loaves
  tosser() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#dcb887', belly: '#fdf0d6', w: '#c39a62', tip: '#e8cd9c', right: [.55, .7, -.34], bald: 1, brow: '#4a2a14' });
    k.part(1, 0, 1.02, -.16).made('cloth').wrap(H, a => hy + .13, hy + .24, .03, '#ffffff', { seg: 16, rows: 1 }).tor(.262, .03, '#e04a5a', 0, hy + .19, -.18, { rx: PI / 2, seg: 18 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.sph(.17, '#ffffff', Math.cos(a) * .16, hy + .4, -.17 + Math.sin(a) * .15, { sy: .95, seg: 9, rows: 7 }); } k.sph(.17, '#ffffff', 0, hy + .5, -.17, { seg: 9, rows: 6 }).made('hair'); both(s => k.tube([[s * .03, hy - .015, -.66], [s * .12, hy - .02, -.68], [s * .2, hy + .035, -.6]], [.03, .03, .006], '#4a2a14', { seg: 5, sub: 2 }));
    k.part(0).made('cloth').wrap(B, a => .26 + .05 * a * a, .74, .03, '#ffffff', { a0: -.72, a1: .72, seg: 14, rows: 4 }).wrap(B, .56, .61, .042, '#e04a5a', { seg: 18, rows: 1 }).box(.2, .13, .03, '#f0e6d8', 0, .45, -.505, { b: .012, rx: -.1 }); scarf(k, '#e04a5a', '#b83246', 0);
    k.made('wood').frame(0, .5, .52).loft([[0, .22, .14, 0, 0, 3], [.28, .29, .19, 0, .02, 3], [.4, .31, .2, 0, .03, 3]], WOOD, 0, 0, 0, { seg: 14, sub: 1 }).frame(); for (const y of [.58, .72, .86]) k.tube([[-.3, y, .52], [-.24, y, .72], [.24, y, .72], [.3, y, .52]], .022, WOOD2, { seg: 5, sub: 2 });
    for (let i = 0; i < 4; i++) { const x = -.2 + i * .13, z = .5 + (i % 2) * .09, t = (i - 1.5) * .1; k.made('gloss').tube([[x, .8, z], [x + t * .6, 1.12, z + .02], [x + t * 1.4, 1.44 - (i % 2) * .08, z + .04]], [.07, .078, .04], i % 2 ? '#e09a42' : '#c97a2c', { seg: 7, sub: 2 }); for (let j = 0; j < 2; j++) k.made('paint').tube([[x + t * .6 - .05, 1.1 + j * .13, z - .065], [x + t * .6 + .05, 1.15 + j * .13, z - .065]], .014, '#ffe0a0', { seg: 4, sub: 1 }); }
    k.part(4, .4, .78, 0).made('gloss').sph(.17, '#d98a34', .56, .78, -.42, { sx: .85, sy: .8, sz: 1.4, seg: 12, rows: 9 }).made('paint'); for (let i = 0; i < 3; i++) k.tube([[.48, .895, -.52 + i * .1], [.56, .925, -.5 + i * .1], [.64, .895, -.48 + i * .1]], .016, '#ffe3a8', { seg: 4, sub: 1 }); return done(k);
  },
  // the knight: a full helm with a lit slit, a plume, plates and a big shield
  knight() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#f2ece0', belly: '#f2ece0', w: '#8e9ab0', tip: '#c2ccdc', bald: 1, noBrow: 1, noLid: 1, right: [.58, .74, -.26], left: [-.46, .72, -.46] });
    k.part(0).made('metal').wrap(B, a => .36 + .03 * Math.cos(a * 2), .92, .035, '#b4c0d2', { seg: 20, rows: 4 }).wrap(B, .34, .41, .055, BRASS, { seg: 20, rows: 1 }).tor(.25, .05, BRASS, 0, .95, -.14, { rx: PI / 2 + .1, seg: 18 }).tube([on(B, 0, .88, .05), on(B, 0, .65, .06), on(B, 0, .44, .055)], [.02, .035, .02], '#e6edf8', { seg: 5, sub: 2 }); both(s => k.sph(.17, '#c8d2e2', s * .4, .82, -.03, { sy: .6, seg: 12, rows: 8 }).tor(.16, .02, BRASS, s * .42, .8, -.03, { rx: PI / 2, ry: -s * .3, seg: 14 }));
    k.part(1, 0, 1.02, -.16).wrap(H, a => hy - .2 + .06 * Math.cos(a), hy + .3, .055, '#c2cddd', { dome: 1, seg: 18, rows: 5 }).made('paint').wrap(H, a => hy + .03 + .03 * Math.abs(a), a => hy + .13 + .05 * Math.abs(a), .06, '#0c0614', { a0: -.95, a1: .95, seg: 12, rows: 1 }); both(s => { const p = on(H, s * .42, hy + .09, .066); k.made('gloss').tube([[p[0] - .06, p[1] - s * .018, p[2] + (s < 0 ? .02 : -.01)], [p[0] + .06, p[1] + s * .018, p[2] + (s < 0 ? -.01 : .02)]], .024, GLOW, { seg: 5, sub: 1, em: 1 }); });
    k.made('metal').tube([[0, hy + .34, -.2], [0, hy + .2, -.5], [0, hy + .04, -.56]], .024, BRASS, { seg: 5, sub: 2 }).wrap(H, a => hy - .235 + .06 * Math.cos(a), a => hy - .18 + .06 * Math.cos(a), .07, BRASS, { seg: 18, rows: 1 }); for (let i = 0; i < 5; i++) plume(k.made('feather'), [0, hy + .33 - i * .01, -.26 + i * .07], [(i % 2 - .5) * .08, hy + .74 - i * .09, -.02 + i * .15], .075, i % 2 ? '#a44af0' : PURP, .08);
    k.part(5, -.4, .78, 0).made('metal').frame(-.14, .72, -.66, 0, .1).loft([[-.68, .03, .03, 0, 0], [-.52, .24, .035, 0, .0, 3], [-.2, .43, .04, 0, 0, 4], [.3, .47, .045, 0, 0, 5], [.55, .46, .04, 0, 0, 5], [.62, .4, .03, 0, 0, 4]], BRASS, 0, 0, 0, { seg: 16, sub: 1 }).loft([[-.62, .02, .03, 0, -.02], [-.48, .2, .04, 0, -.02, 3], [-.18, .385, .045, 0, -.02, 4], [.29, .425, .05, 0, -.02, 5], [.51, .41, .045, 0, -.02, 5], [.565, .36, .03, 0, -.02, 4]], '#5a3a9a', 0, 0, 0, { seg: 16, sub: 1, m: 'gloss' }).box(.1, 1.02, .04, '#e8c060', 0, .02, -.07, { b: .014 }).box(.8, .1, .04, '#e8c060', 0, .17, -.07, { b: .014 }).made('gloss').sph(.13, GLOW, 0, .17, -.09, { em: .55, sz: .5, seg: 12, rows: 8 }).made('metal').tor(.14, .025, '#ffe08a', 0, .17, -.09, { seg: 16 }); both(s => [.42, -.12].forEach(y => k.sph(.035, '#ffe08a', s * .3, y, -.07, { seg: 7, rows: 5 }))); k.frame();
    k.part(4, .4, .78, 0).made('wood').tube([[.6, .16, .06], [.59, .74, -.26], [.58, 1.36, -.6]], .032, WOOD, { seg: 6, sub: 1 }).made('metal').tube([[.58, 1.32, -.58], [.58, 1.42, -.635], [.58, 1.74, -.81]], [.045, .09, .006], '#dfe8f6', { seg: 5, sub: 1, fl: .4 }).tor(.05, .02, BRASS, .58, 1.31, -.575, { rx: PI / 2 - .5, seg: 10 }); return done(k);
  },
  pim() {
    const k = kit({ lean: 1 }); duck(k, { c: '#f3e8cf', belly: '#ffffff', w: '#e2d2ae', tip: '#fff6e0', nice: 1, eye: '#38a8ff', brow: '#b09a70', cheek: '#ffc6b0', eyeR: 1.12, right: [.5, .72, -.36] }); scarf(k, '#9aa0aa', '#787f8b');
    k.part(4, .4, .78, 0).made('gloss').cyl(.042, .042, .42, '#4a90ff', .5, .74, -.36, { rx: PI / 2 }).cyl(.044, .044, .05, '#ffffff', .5, .74, -.5, { rx: PI / 2 }).cyl(.042, .012, .1, '#ffe3b8', .5, .74, -.62, { rx: PI / 2 }).sph(.06, '#ffe08a', .5, .74, -.68, { em: .8 }); k.part(0).made('cloth').tube([[-.2, .88, -.25], [-.38, .62, -.18], [-.42, .44, .02]], .026, '#8a5a34', { seg: 5, fl: .4, axis: 1 }).box(.1, .24, .28, '#a86c3c', -.45, .42, .1, { b: .04 }).box(.115, .1, .29, '#c98a52', -.455, .5, .1, { b: .03 }); return done(k);
  },
  quack() {
    const k = kit({ lean: 1 }), { hy } = duck(k, { c: '#ffd23f', belly: '#fff2b0', w: '#f7b51e', tip: '#ffe27a', nice: 1, eye: '#38a8ff', brow: '#8a6a2a', bald: 1, cheek: '#ffb05a', eyeR: 1.12 });
    k.part(1, 0, 1.02, -.16).made('metal').loft([[.13, .33, .32], [.2, .325, .315], [.56, .27, .26], [.58, .25, .24]], '#a8b6c8', 0, hy, -.18, { seg: 18, sub: 1 }).tor(.335, .028, '#dbe5f2', 0, hy + .14, -.18, { rx: PI / 2, seg: 20 }).tor(.27, .02, '#7a8798', 0, hy + .56, -.18, { rx: PI / 2, seg: 18 }).tube([[-.33, hy + .2, -.18], [-.3, hy - .02, .1], [0, hy - .16, .16], [.3, hy - .02, .1], [.33, hy + .2, -.18]], .016, '#6a7684', { seg: 5 }); return done(k);
  },
  count() {
    const k = kit({ lean: 1 }), { B, H, hy } = duck(k, { c: '#efeaf6', belly: '#ffffff', w: '#2a1a3a', tip: '#46305e', eye: '#ff3a4a', brow: '#141018', bald: 1, mood: .7 });
    k.part(0).made('cloth').wrap(B, .3, .9, .04, '#1c1226', { a0: .9, a1: 5.38, seg: 18, rows: 4 }).frame(0, .9, -.02, .1).loft([[0, .24, .22], [.2, .4, .34], [.42, .52, .4, 0, .06]], '#1c1226', 0, 0, 0, { seg: 18, open: 1, sub: 2 }).loft([[.02, .2, .18], [.2, .37, .31], [.41, .49, .375, 0, .06]], '#c01a34', 0, 0, 0, { seg: 18, sub: 2 }).frame().made('gloss').sph(.06, '#ff2a44', 0, .88, -.4, { em: .5 }).made('metal').tor(.065, .016, BRASS, 0, .88, -.4, { seg: 12 });
    k.part(1, 0, 1.02, -.16).made('hair').wrap(H, a => { const q = Math.abs(a); return hy + .24 - .11 * Math.max(0, 1 - q * 3) - .2 * Math.min(1, Math.max(0, q - .5)); }, hy + .3, .03, '#17101f', { dome: 1, seg: 24, rows: 4 }); both(s => k.made('gloss').cyl(.022, 0, .1, '#ffffff', s * .07, hy - .13, -.66, { seg: 6 })); return done(k);
  },
  orange() { const k = kit({ lean: 1 }); duck(k, { c: '#f3e8cf', belly: '#ffffff', w: '#e2d2ae', tip: '#fff6e0', nice: 1, eye: '#38a8ff', brow: '#b09a70', cheek: '#ffc6b0', eyeR: 1.12 }); scarf(k, '#ff8a1a', '#ffb347'); return done(k); },
};
