import assert from 'node:assert/strict';
import { SPRAWL, LEFT, OPENING, PROLOGUE, TALES, PAGES, ENDING, WHO, chronicleEntries } from '../js/story.js';
assert.equal(SPRAWL, 60); assert.equal(LEFT, 6);
assert.equal(OPENING.length, 10); assert(OPENING.every(([_, sec, words]) => words.length / sec <= 15));
const cueOrder = [
  'echo echo start turret capA rage champ capB flag hold win',
  'echo echo start amp ampdown capA rage capB flag hold win',
  'echo echo start capA rage capB flag hold holdB win',
  'echo echo start paint capA rage capB flag hold holdB win',
  'echo echo start amp capA rage capB flag hole1 hole2 hole3 hole4 jump',
  'start capA rage pim pim2 capB flag boss1 boss2 boss3 allin boss4'
];
assert.equal(TALES.length, LEFT);
for (const [i, t] of TALES.entries()) {
  assert.equal(t.radio.map(x => x[0]).join(' '), cueOrder[i]);
  assert(t.radio.every(x => x[2].length <= 115), 'radio readable');
}
const scenes = [PROLOGUE, ...TALES.flatMap(t => [t.intro, t.outro]), ENDING.lines];
for (const scene of scenes) for (const [who, words] of scene) {
  assert(who === 'you' || WHO[who], 'speaker');
  assert(words.length && words.length <= 150 && !words.includes('—'), 'short player-facing lines');
}
const titles = [
  'The Day That Was Put Back','On Copying a Gerald','The Saw at Honk Hollow',
  'What Rust Is','The Silver Sedan','The Amp Stack','The Second Light',
  'Laser Post, Night Shift','The Black Cat Goes Out','A Brisket Out of Time',
  'From Under the Pier','Seating Plan','Why He Would Not Get Up','The Roll','A Lesson Plan',
  'The Kettle','How It Built the Clock','A Blank Page'
];
assert.deepEqual(PAGES.map(p => p[0]), titles, 'collectible index stability');
assert(PAGES.every(([_, __, verses]) => verses.length >= 4 && verses.every(t => !t.includes('—'))));
const newSave = { seen: { pro: 1, in0: 1 }, done: [0,0,0,0,0,0] }, before = JSON.stringify(newSave);
assert.deepEqual(chronicleEntries(newSave).filter(e => e.open).map(e => e.id), ['prologue','in0']);
assert.equal(JSON.stringify(newSave), before);
const oldSave = { seen: {}, done: [1,1,0,0,0,0] };
assert.deepEqual(chronicleEntries(oldSave).filter(e => e.open).map(e => e.id), ['prologue','in0','out0','in1','out1']);
assert.equal(chronicleEntries({ done:[1,1,1,1,1,1] }).filter(e => e.open).length, 14);
assert.equal(chronicleEntries().filter(e => e.open).length, 0);
assert(TALES[5].outro.some(([w,t])=>w==='echo' && t==='What happens next?'));
assert(TALES[5].outro.some(([w,t])=>w==='pim' && t.startsWith('Orange.')));
assert(TALES[5].outro.some(([w,t])=>w==='echo' && t.includes('I would like to be Echo.')));
assert.equal(ENDING.day,'WEDNESDAY');
console.log('Story: 10 captions, 6 chapters, 18 stable lore pages, preserved radio cues, 14 gated replay scenes, old saves compatible');
