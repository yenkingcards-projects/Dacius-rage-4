# PRD: make Dacius Rage 4 look like it cost money

**Goal.** Ben's brother opens the game and says "wait, this runs in a browser?" in the first ten seconds, and keeps finding things to point at.
**Not in scope.** Rules, balance, levels, words. Every pass leaves the game playable and every test green.

## Where it started (Dec 24)
Good shapes, light and glow, but: every surface is smooth plastic, trees are lollipops, rocks are balloons, nothing darkens where things touch, grass ignores shadows, shadows of walking ducks do not walk, explosions are soft dots, the air is empty, and iPhones were always given the lowest picture setting.

## Must have
| # | Item | Done when | State |
|---|---|---|---|
| 1 | **Real surfaces.** Wood grain, brushed metal, chipped paint, stone, cloth, feathers, bark, straw, all made in code at start | You can name the material of any prop from a still, up close | |
| 2 | **Edge wear** on boxes, so things look used | Crates, guns and containers show worn corners | |
| 3 | **Ground** of real layers: turf, gravel, cliff rock, snow, with depth and wet patches that mirror the sky | No blurry ground at your feet | |
| 4 | **Contact shading** (ambient occlusion) | Props sit on the ground instead of floating | |
| 5 | **Light you can see.** Sun shafts cut by real shadows, drifting cloud shadows, sun flare that hides behind things | Shafts appear behind towers and trees | |
| 6 | **Shadows** that walk with the ducks, reach further, and fall on grass | Duck shadow legs move | |
| 7 | **Leafy trees, snowy pines, craggy rocks** | No lollipops, no balloons | |
| 8 | **Explosions**: fire that burns out to smoke, sparks, scorch marks, a light, a ripple in the air | A barrel is worth shooting for the look alone | |
| 9 | **Air** for each outpost: pollen, dust, snow, fireflies, embers, void motes | Something always drifts past | |
| 10 | **Skies** with far ridges, lit clouds, a moon, an aurora, a nebula, and a black hole with real contrast | Each outpost has a sky you would screenshot | |
| 11 | **Colour**: warm light against cool shade in every place, no single-hue screens | Six outposts, six different moods in one contact sheet | |
| 12 | **Runs on phones.** Three picture settings, the right one picked, effects step down before the frame rate does | Tests pass, cost of each setting measured against the old build | |

## Nice to have
Muzzle flash with shape, brass casings, water with foam, glossy eyes, sharper upscaling.

## The loop
1. Take the first unfinished row. 2. Build it. 3. Render all six outposts and the cast, look at them next to the last set. 4. Fix what looks wrong. 5. Run the tests. 6. Commit, tick the row, go again. Stop when every row is ticked and the contact sheet has no weak picture.

## Rules
No downloads and no image files: everything is still made in code. One draw per kind. Motion stays gentle and respects `S.set.steady`. Family friendly.
