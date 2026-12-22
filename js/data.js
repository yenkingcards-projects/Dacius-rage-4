// Game data. Nearly all tuning lives here. Units: metres, seconds.

// ---- guns. kind: ray (hits at once) | ball | spray | bread ----
// auto: hold to keep firing. assist: how strongly touch aim pulls. up[]: what each upgrade adds (levels 2, 3, 4).
export const GUNS = {
  gerald: { name: 'Little Gerald', verb: 'Hold', desc: 'Spins up the longer you hold it. One very long belt.', kind: 'ray', auto: 1, dmg: 11, rate: 8, rateMax: 17, spin: 1.6, spread: .012, spreadMax: .034, mag: 80, more: 40, reload: 1.6, range: 70, head: 1.8, kick: .006, assist: 1, color: '#ff8a3a',
    up: ['+20% damage', '40 more on the belt', 'Solid gold. At full spin, shots burn'] },
  clapper: { name: 'Clapper', verb: 'Shove', desc: 'Two barrels and a thunderclap. Knocks ducks flat and swats shots out of the air.', kind: 'ray', dmg: 13, pellets: 9, rate: 2.6, mag: 2, more: 1, reload: 1.15, spread: .062, range: 22, head: 1.3, kick: .05, shove: 9, clap: 8, assist: .9, color: '#5a9aff',
    up: ['+20% damage', 'Third shell', 'Solid gold. The clap stuns turrets'] },
  catseye: { name: "Cat's Eye", verb: 'Pick', desc: 'One quiet shot. Hit the head or the key and you keep the round.', kind: 'ray', dmg: 95, rate: 1.25, mag: 5, reload: 1.7, spread: .02, spreadScope: 0, range: 160, head: 2.6, kick: .035, scope: 22, pierce: 1, assist: 1.25, color: '#ff3a4a',
    up: ['+20% damage', 'Goes through a line of ducks', 'Solid gold. Head hits fill Rage twice as fast'] },
  dunker: { name: 'Dunker', verb: 'Bank', desc: 'Basketballs. Every bounce hits harder and leans toward the nearest duck.', kind: 'ball', dmg: 46, rate: 2.1, mag: 6, reload: 1.5, spread: .004, speed: 34, bounces: 5, bounceMul: 1.5, splash: 2.2, range: 60, head: 1.5, kick: .025, assist: .8, color: '#ff8a1a',
    up: ['+20% damage', 'Two more bounces', 'Solid gold. The last bounce goes boom'] },
  mixer: { name: 'Paint Mixer', verb: 'Blind', desc: 'Slows ducks and makes them take more. Fill a turret with paint and it cannot see.', kind: 'spray', auto: 1, dmg: 6, rate: 15, mag: 75, more: 40, reload: 1.5, spread: .05, range: 17, head: 1, kick: .002, slow: .5, wet: 1.35, assist: .8, color: '#3ae0c0',
    up: ['+20% damage', 'A bigger can', 'Solid gold. Wet ducks take half as much again'] },
  bread: { name: 'Breadwinner', verb: 'Bait', desc: 'Ducks run to the loaf. They cannot help it. Then it is toast.', kind: 'bread', dmg: 170, rate: 1.1, mag: 2, more: 1, reload: 2.1, spread: 0, speed: 21, lure: 13, fuse: 2.1, splash: 6, range: 40, head: 1, kick: .04, assist: .5, color: '#ffd04a',
    up: ['+20% damage', 'Third slice', 'Solid gold. Leaves crumbs that heal your crew'] },
};
export const GUN_ORDER = ['gerald', 'clapper', 'catseye', 'dunker', 'mixer', 'bread'];
export const gunCost = lv => [0, 60, 140, 280][lv] || 0; // Bolts to go from level lv to lv + 1
export const GUN_MAX = 4; // a gun at this level is made of gold

// ---- ducks. r: body radius. eye: head height. gait: how fast the feet go. score: Rage it gives ----
export const DUCKS = {
  waddler: { name: 'Waddler', hp: 55, dmg: 8, range: 1.7, rate: .9, spd: 5.1, s: 1, r: .5, eye: 1.18, score: 4, bolts: 1 },
  gunner:  { name: 'Goose Gunner', hp: 70, dmg: 5, range: 32, rate: 1.9, burst: 3, spd: 3.3, s: 1.08, r: .5, eye: 1.42, score: 5, bolts: 1, keep: 15, shot: 22 },
  honker:  { name: 'Honk Brute', hp: 420, dmg: 24, range: 8, rate: 3.4, spd: 2.6, s: 1.9, r: .95, eye: 2.25, score: 14, bolts: 4, wind: .9 },
  drake:   { name: 'Drake Drone', hp: 60, dmg: 7, range: 26, rate: 2.2, burst: 2, spd: 6, s: .92, r: .5, eye: 1.05, score: 6, bolts: 2, fly: 6, shot: 24 },
  tosser:  { name: 'Bread Tosser', hp: 75, dmg: 24, range: 26, rate: 3.2, spd: 3, s: 1.05, r: .5, eye: 1.25, score: 6, bolts: 2, keep: 14, splash: 3 },
  knight:  { name: 'Duck Knight', hp: 240, dmg: 16, range: 2.2, rate: 1.3, spd: 3, s: 1.35, r: .65, eye: 1.6, score: 11, bolts: 3, shield: .12 },
};
export const DUCK_ORDER = ['waddler', 'gunner', 'honker', 'drake', 'tosser', 'knight'];

// ---- turrets. All copies of something from the Yard. key: hits from behind do this much more; plate: hits on the front do this much ----
export const TURRETS = {
  gerald: { name: 'Gerald Copy', hp: 620, range: 44, turn: 1.35, dmg: 3.8, rate: 9, wind: .85, burst: 2.6, rest: 1.7, h: 1.6, key: 3, plate: .4, spread: .028 },
  clap:   { name: 'Clap Cannon', hp: 760, range: 24, turn: 1.1, dmg: 18, wind: 1.1, rest: 2.6, h: 1.5, key: 3, plate: .4 },
  laser:  { name: 'Laser Post', hp: 560, range: 78, turn: .85, dmg: 27, wind: 1.7, rest: 2.4, h: 2.9, key: 3, plate: .55 },
  paint:  { name: 'Paint Sprayer', hp: 520, range: 19, turn: 2, dmg: 2.4, rate: 12, wind: .45, burst: 2.2, rest: 1.5, h: 1.4, key: 3, plate: .5, spread: .07 },
  rack:   { name: 'Firework Rack', hp: 600, range: 62, turn: .8, dmg: 21, wind: 1.2, rest: 4, shots: 5, h: 1.75, key: 3, plate: .5, splash: 3.4 },
};
export const TURRET_ORDER = ['gerald', 'clap', 'laser', 'paint', 'rack'];

// ---- champions. look comes from Dacius Rage 2 (HEROES), so everyone wears their own colours ----
export const CHAMPS = {
  dacius:      { name: 'Dacius', color: '#ff4a2a', trim: '#e3a83a', hair: '#2a1610', a: '#b8241a', hi: '#ec4a36', skin: '#eba57c', style: 'short', beard: 'stub', stub: '#9a6a52', boots: '#2a1a1c', gun: 'mini', t: 10, pname: 'RAGE', pdesc: 'Gerald opens up. You hit twice as hard and never run out.', shout: ['RAAAGE!', 'Good morning, ducks!', 'Gerald. Say hello.'] },
  twobeard:    { name: 'Twobeard', color: '#4a9aff', trim: '#e3a83a', hair: '#5a3418', a: '#2a5ac8', hi: '#5a9aff', skin: '#eba57c', style: 'short', beard: 'two', stub: '#b8401a', boots: '#1a2a3a', gun: 'none', t: 7, pname: 'CLAP', pdesc: 'One clap. Every turret and duck in the outpost is stunned and takes double.', shout: ['Round of applause!', 'Both beards. Both hands.'] },
  wheresscuba: { name: 'Wheresscuba', color: '#c04aff', trim: '#e8e8ee', hair: '#141414', a: '#2a2a30', hi: '#5a5a66', skin: '#e8b88a', style: 'mullet', boots: '#d8303a', gun: 'smg', t: 14, pname: 'HACK', pdesc: 'The nearest turrets change sides, and you can see every duck through the walls.', shout: ['I have the keys.', 'Turn around, little guy.'] },
  barnold:     { name: 'Barnold', color: '#4aff6a', trim: '#e8e8e8', hair: '#141010', a: '#2a8a3a', hi: '#4ac85a', skin: '#7a4a2a', style: 'buzz', beard: 'stache', stub: '#141010', boots: '#1a1a1a', gun: 'saber', t: 7, pname: 'LASER SWEEP', pdesc: 'A green beam goes right round the outpost. Keep your head down. He will.', shout: ['Bless this mess.', 'Heads down, everybody.'] },
  thrillhouse: { name: 'Thrillhouse', color: '#5ad8ff', trim: '#5ad8ff', hair: '#5a3a20', a: '#a0a8b4', hi: '#e0e6ee', skin: '#eba57c', style: 'bald', beard: 'stub', stub: '#8a6a52', boots: '#3a3a44', gun: 'staff', t: 6, pname: 'PALS', pdesc: 'Five friends turn up and stay until they drop.', shout: ['I brought some people!', 'Class is in session!'] },
  bbear:       { name: 'BBear', color: '#ff9a2a', trim: '#ff8a1a', hair: '#f4d35e', a: '#3a6ab0', hi: '#6a9ad8', skin: '#f0c09a', style: 'short', boots: '#6a4a2a', wings: 1, gun: 'brush', t: 10, pname: 'BUTTERFLIES', pdesc: 'You and the crew are healed and shielded. Ducks the butterflies land on sit down and stop fighting.', shout: ['Everybody be nice!', 'Look! They like you!'] },
};
export const CHAMP_ORDER = ['dacius', 'twobeard', 'wheresscuba', 'barnold', 'thrillhouse', 'bbear'];

// ---- the troops. You are one of them and three of the others come with you. Looks come from the crew in Dacius Rage 2 ----
// perk: what being this one does for you. as a teammate: hp, spd, and act (how they fight, see crew.js)
export const TROOPS = {
  hooper:  { name: 'Hooper', a: '#ff8a1a', hi: '#ffa94a', trim: '#ffffff', skin: '#8a5a3a', hair: '#1a1210', pants: '#ffffff', boots: '#ffffff', band: '#d8303a', style: 'short', gun: 'ball', color: '#ffffff', perk: 'You jump much higher.', hp: 95, spd: 5.2, act: 'ball', range: 30 },
  skater:  { name: 'Skate Kid', a: '#2ab0a0', hi: '#4ad0c0', trim: '#1a1a22', skin: '#eba57c', hair: '#c89a4a', pants: '#3a4a7a', boots: '#d8303a', style: 'mullet', gun: 'smg', color: '#ff5ab0', perk: 'You run faster and dash more often.', hp: 80, spd: 6.4, act: 'burst', range: 26 },
  sniper:  { name: 'Cat Sniper', a: '#2a2a30', hi: '#4a4a56', trim: '#ff5a6a', skin: '#e8b88a', hair: '#141414', pants: '#22222a', boots: '#141418', style: 'buzz', gun: 'rifle', color: '#ff3a4a', perk: 'Your head hits do a third more.', hp: 70, spd: 4.4, act: 'snipe', range: 58 },
  medic:   { name: 'Snack Medic', a: '#6ac04a', hi: '#8ad86a', trim: '#ffffff', skin: '#f0c09a', hair: '#8a4a22', pants: '#ffffff', boots: '#3a6a2a', style: 'short', gun: 'snack', color: '#ff5a6a', perk: 'You and your team heal faster.', hp: 100, spd: 5, act: 'medic', range: 20 },
  bruiser: { name: 'Bruiser', a: '#8a5a32', hi: '#a8743f', trim: '#e3a83a', skin: '#d9a07a', hair: '#5a3418', pants: '#4a4038', boots: '#2a2018', style: 'none', beard: 'stub', stub: '#8a5a3a', gun: 'fists', color: '#ff8a2a', big: 1, perk: 'You have a third more health.', hp: 190, spd: 5.4, act: 'punch', range: 15 },
  balloon: { name: 'Balloon Lobber', a: '#e8c040', hi: '#ffe07a', trim: '#4a9ae0', skin: '#b87a4a', hair: '#2a1810', pants: '#4a6aa0', boots: '#ffffff', band: '#4a9ae0', style: 'short', gun: 'balloon', color: '#4ad0ff', perk: 'You reload much faster.', hp: 85, spd: 4.8, act: 'lob', range: 28 },
};
export const TROOP_ORDER = ['skater', 'hooper', 'sniper', 'medic', 'bruiser', 'balloon'];
// who turns up at each outpost, best fit first. Whoever you are is skipped
export const SQUADS = [['hooper', 'medic', 'sniper', 'skater'], ['hooper', 'bruiser', 'balloon', 'medic'], ['sniper', 'hooper', 'medic', 'skater'], ['balloon', 'hooper', 'sniper', 'bruiser'], ['hooper', 'bruiser', 'medic', 'sniper'], ['hooper', 'sniper', 'balloon', 'medic']];

// ---- XP: ducks drop it, and every level lets you pick one of three. They last until the outpost is yours ----
export const xpNeed = lv => 34 + lv * 24;
export const PERKS = [
  { id: 'dmg', name: 'Louder', desc: '+15% damage', c: '#ff5a3a', max: 5, on: p => { p.up.dmg += .15; } },
  { id: 'mag', name: 'Deep pockets', desc: '+30% ammo', c: '#ffc02a', max: 3, on: p => { p.up.mag += .3; for (const g of p.guns) g.mag = p.magOf(g); } },
  { id: 'rel', name: 'Quick hands', desc: 'Reload 25% faster', c: '#5ad8ff', max: 3, on: p => { p.up.rel += .25; } },
  { id: 'hp', name: 'Second breakfast', desc: '+25 health, and full now', c: '#4adf7a', max: 4, on: p => { p.max += 25; p.heal(999); } },
  { id: 'spd', name: 'New shoes', desc: 'Move 8% faster', c: '#3ae0c0', max: 3, on: p => { p.up.spd += .08; } },
  { id: 'dash', name: 'Skip a beat', desc: 'Dash back 25% sooner', c: '#8a9aff', max: 3, on: p => { p.up.dash += .25; } },
  { id: 'head', name: 'Hat trick', desc: 'Head and key hits +25%', c: '#ff4ab0', max: 3, on: p => { p.up.head += .25; } },
  { id: 'crew', name: 'Band practice', desc: 'Your team hits 40% harder', c: '#ff8a1a', max: 3, on: p => { p.up.crew += .4; } },
  { id: 'rage', name: 'Turn it up', desc: 'Rage fills 25% faster', c: '#ff3a4a', max: 3, on: p => { p.up.rage += .25; } },
  { id: 'eat', name: 'Snack break', desc: 'Every bonk heals you a bit', c: '#6ac04a', max: 2, on: p => { p.up.eat += 3; } },
  { id: 'pull', name: 'Magnet', desc: 'XP flies to you from far away', c: '#b04aff', max: 1, on: p => { p.up.pull = 3; } },
];

// ---- how hard. hurt: damage you take. hp: enemy health. n: how many ducks at once ----
export const LEVELS = {
  easy:  { name: 'Coffee first', hurt: .55, hp: .8, n: .8, desc: 'For the story.' },
  mid:   { name: 'Rager', hurt: 1.1, hp: 1.15, n: 1.1, desc: 'As it was meant.' },
  hard:  { name: 'Full Rage', hurt: 1.6, hp: 1.3, n: 1.35, desc: 'The turrets had a good breakfast.' },
};

export const PLAYER = { hp: 100, speed: 6.6, sprint: 1.32, jump: 6.6, g: 17, eye: 1.62, low: .98, r: .42, regenWait: 4.2, regen: 24, dash: 15, dashT: .2, dashCd: 2.6 };
export const RAGE_FULL = 100;
