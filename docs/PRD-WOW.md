# PRD: the wow pass

Goal: someone who picks up the phone on Christmas Day says "wait, this runs in a browser?" in the first ten seconds, and keeps finding things to point at.
Dacius Rage 4 first and deepest. 1, 2 and 3 follow with their own smaller passes in their own repos.

## Must hold
- Smooth on a real iPhone beats any single effect. Every effect has a quality step, and the governor may switch it off.
- No downloads added: every texture is drawn by the game itself at start. No new libraries.
- Rules in CLAUDE.md stay true (telegraphs readable, steady view respected, family friendly, own art only).
- The game is playable after every commit. `bash test/all.sh` and `node test/offline.mjs` pass before anything goes live.

## Who sees what first
1. Title and menu: orbiting view of an outpost. Needs light, sky and depth.
2. The first gunshot: muzzle flash, smoke, shell, impact, decal, sound.
3. The first duck pop, the first turret blowing up, the sky tearing open.

## The work, most visible first
| # | Item | Done when |
|---|---|---|
| 1 | Real materials: wood, stone, metal, cloth, feathers, bark, leaves, rock, grass, dirt, snow. Bumps, wear and shine, not flat plastic | crates read as wood and guns as metal at phone size |
| 2 | Gun fire that looks good: shaped flash, no white blowout, smoke, shells | the crate beside you keeps its colour when you fire |
| 3 | Depth: contact shade, ambient occlusion, shade under props, shadowed grass | nothing floats |
| 4 | Air: floating pollen, dust, snow, fireflies, ash, void sparks for each place. Cloud shadows moving over the land | a still view is never still |
| 5 | Impacts: bullet marks, chips that match the material, dust, lit explosions with fire, smoke and embers | blowing up a turret is the best moment on the screen |
| 6 | Sky: deeper clouds, northern lights on the snow level, nebula in the void, lens flare | the sky is worth looking up at |
| 7 | Water, flowers, pebbles, puddles | ground is worth looking down at |
| 8 | Finish: sharper picture, richer colour per level | side by side the old one looks foggy |

## The loop
Pick the most visible weak spot, change it, render all six outposts at phone size, look, fix what looks wrong, measure, test, commit. Repeat.

## Progress
(newest last)
- Loop 1: real materials on everything (12 drawn at start: wood, stone, metal, cloth, feather, bark, leaf, turf, dirt, rock, snow, paint), soft shade in corners and under props, cloud shadows, settled snow and moss, leafy trees and pines, thicker grass that takes shadows, flowers, floating pollen, snow, embers and fireflies, northern lights, a nebula, deeper clouds, sun flare, star shaped gun flash, brass casings, bullet marks, dust and splinters, fire that rolls and smokes, six guns built again with real parts. All six outposts still winnable by the bot.
- Loop 2: things burn (`fx.burn`: dead turrets, amps, some oil drums; smokers and car stacks smoke), champion landings with shock rings and sparks, no more seam in the nebula, no thin bright cracks on cliffs, tyres stay clean black, capture ring no longer blinds you up close, iPhones start one step higher and the speed governor takes it from there, and one bad pixel can no longer white out the glow. All six outposts won by the bot, all six looked at on a phone-sized screen.
- Loop 2b: the speed governor now has seven gears (`js/pace.js`): sharpness first, then corner shade, smooth edges, half the grass and sparks, shadows every other frame; holds a steady 30 on phones that cannot reach 60; remembers the last gear. Checked with pretend phones (`test/pace.mjs`) and pictures at the lowest gear.
- Loop 3: things that glow light up what is round them (`js/glow.js`): lamps, windows, crystals, smokers, burning drums and wrecks, tents, shots, gems, blasts, and turrets go red as they wind up. Light from what never moves is worked out once into the ground's shade map, with shadows, so it costs nothing per frame; the strongest six (three on a slow phone) reach ducks, crew, props and grass, and shine back off puddles. It replaced two full point lights. Soft haze round lamps and crystals. The junkyard got a cool sky so its shade reads blue, the fifth outpost got a real sunset, the void got wet mirror ground. Working it out takes under 50 ms at load. All six outposts won by the bot.
- Loop 4: wild ducks cross the sky in a V, shooting stars on the starry outposts, warmer sun and clearer air on the first and fourth outposts, and a blast right beside you no longer whites out the screen. All six outposts won by the bot.
- Loop 5: shock waves along the ground have ragged, dusty edges instead of flat pink bands, and soften when they are right at your feet. All six outposts won by the bot. Northern lights are smooth curtains now, with no stripes.
- Loop 6: far mountains on five outposts, a moon and moonlight ahead of you on the snow outpost, a faint clock face as wide as the sky in the void, slow far lightning over the fifth outpost, round stars that no longer stretch, a truly black hole with a hotter disk and two jets, and air that ripples after a blast. The sun and lamps now glint in puddles instead of blinding you, and hub caps lost their red specks. Its own sunbeams were dropped for the mist below, which does the same job. That mist never compiled (a `#define` in the middle of a line), which left the whole picture black on middle and full quality: fixed, and made thinner on the first and fifth outposts.

## Loop: yellow objectives (Dec 25)

- Bug: the goal pointers jumped and slid along the screen edge when you turned (70 to 89 jumps in two minutes on the later outposts). Cause: one pointer element was reused for different targets, and an off-screen pointer was placed by a point behind the camera.
- Now every target keeps its own pointer, it sits on its target exactly, and it parks at the side to turn to. 0 to 3 jumps in two minutes.
- Pointers are ready-made pictures with no filters or clip paths: phones can leave a smear behind moving elements that use those. Smearing not reproduced here (no iPhone).
- Shooting stars and the guide's yellow trail no longer share a timer (outposts 3 and 6). The trail is calmer and does not spin.

## Loop: characters (Dec 25)

- Every person is new (`js/people.js`): smooth sculpted bodies, real faces with eyes that catch the light, hair, clothes, armour and hands. Six teammates, six champions, Queen L, the crew and the Echo. Friends have a cool bright edge, ducks a purple one, so sides read at a glance.
- Every duck is new (`js/ducks.js`): feathered wings and tails, bills, webbed feet, and a job you can read from far off: tin hat and club, beret and pop gun, cocked hat and horn, goggles and rotor, baker, knight.
- First person hands have fingers, a wristband and a sleeve in your teammate's colours. A friend right against the camera fades instead of filling the screen.
- Heavier than before (a person 12 to 21 thousand triangles, a duck 6 to 8), still one draw per kind. All six outposts won by the bot.

## Loop: the graphics list (Dec 25)

Ben's list, item by item. Real = the actual technique, running in the game.

| Item | State | Where |
|---|---|---|
| Procedural noise | real, was in | `noiseTex`, all 12 materials in `surface.js` |
| Normal and roughness maps | real, was in | material array, triplanar, `surf` and `bump` |
| Ambient occlusion | real, was in | screen space (`mAO`) plus baked ground shade |
| Soft directional shadows | real, new | `SHADOW` in `passes.js`: crisp at the foot, softer the further the thing is from what it shades |
| Subsurface scattering | look-alike, stronger | light soaks through leaves, feathers, skin and snow (wrap and back light, no blur pass) |
| Planar reflection | real, new | `Mirror`: the world drawn again from under the water line, in the lake and in puddles. Every outpost has some wet ground now |
| Caustics | look-alike, new | `caus`: moving noise ridges on the lake bed, on what stands by water, and thrown up from puddles |
| Fresnel rim | real, stronger | cool edge from the sky, warm edge on anything between you and the sun |
| Emissive bloom | real, was in | `mBright`, `mDown`, `mUp` |
| Volumetric fog | real, new | `MIST`: marches each line of sight through drifting mist, asks the shadow map at every step |
| ACES | real, now the full curve | `aces` in `mFin` (was a short approximation) |

Slow phones: the mirror goes first (gear 1), then corner shade, then mist and smooth edges. Low quality has neither mirror nor mist.
