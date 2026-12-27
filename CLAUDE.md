# CLAUDE.md: Dacius Rage 4, A Brand New Day to Rage

A story-driven first person shooter, phone first, played as an installed web app. Plain ES modules + a vendored three.js (WebGL2). **No build step, no npm at run time.** Edit a file, reload.

**Read first:** `docs/PLAN.md` (the loop, the world bible, the story). Menus follow the first game's `DESIGN.md`: one job per screen, pictures first, few words, one gold button, no scrolling at 1280x720 or 812x375, touch targets 44px or more.

## Run and test

```bash
python3 tools/serve.py 8646
```

Open http://localhost:8646/?debug (this server never caches). Address options: `n=0..5` outpost, `at=0..3` point (3 = the sky event or the boss), `kit=gerald,clapper`, `champ=twobeard`, `god`, `rage`, `bot` (plays itself, never pauses), `q=0..2` picture quality, `sw` (offline worker on localhost). In the console `__` has `G` (the run), `g` (graphics), `S` (save), `play(n)`, `win()`, `sim(seconds)` and `stop = 1` (freeze).

```bash
bash test/all.sh
```

Runs every check side by side: map shapes, models, and a bot that plays all six outposts to the end. `node test/offline.mjs` checks it plays with the server off. `docs/view.html` looks at any model or place.
`node test/smoke.mjs` (half a minute, no install) opens the real page in a pretend phone (`test/minidom.mjs`, `test/fakegl.mjs`) and goes through every screen, all six outposts, a win, the ending, odd saves and a lost picture. It stops on any error, blank screen, NaN or bad save. Run it before every push.

## File map

| File | What lives there |
|---|---|
| `js/data.js` | **Data:** guns, ducks, turrets, champions, troops (`TROOPS`, `SQUADS`), level-up picks (`PERKS`, `xpNeed`), difficulty (`LEVELS`), unlock order |
| `js/story.js` | **Data:** every word: opening film captions (`OPENING`), prologue, tales, radio lines, squad speech bubbles (`BARKS`), lore pages, ending |
| `js/opening.js` | The animated opening film, drawn on a 2D canvas. `opening.at(n, seconds)` shows one moment |
| `js/loot.js` | XP gems that ducks drop, levels inside a run, the pick of three |
| `js/layout.js` | **Data + logic:** the six maps (path, turrets, waves), heights, boxes, rays, the map ducks walk by |
| `js/world.js` | How each place looks (`LOOKS`), props, grass, gates, flags |
| `js/gfx.js` | Renderer, sky (mountains, moon, clock) and black hole, materials, post effects, `govern` makes the picture match the gear |
| `js/glow.js` | Light from lamps, fires, crystals, shots and gems: baked into the ground, plus the nearest few on everything else |
| `js/passes.js` | Mirror (planar reflection), mist (light in the air), soft shadows, moving water light. Layer 1 = seen by you but not by the mirror (grass, gun, water). Never let a pass read the picture it is drawing into: phones refuse |
| `js/pace.js` | The speed governor: seven gears from full look to old phone, a steady 30 when 60 is out of reach. `test/pace.mjs` drives it with pretend phones |
| `js/guard.js` | The safety net: checks small copies of the picture and steps down to a simpler look by itself if the world is black (`S.safe`, `g.safeTo(0..3)`). A shader that fails to compile never throws: it draws zeros, so test more than one frame (mist needs the second) |
| `js/geo.js`, `js/models.js` | Shape kit (boxes and balls, plus `loft`, `wrap`, `tube`, `on` for smooth bodies, clothes and hair); turrets, props, guns, gloves. One instanced draw per kind; walking is done in the vertex shader |
| `js/people.js`, `js/ducks.js` | Every person (teammates `SQUAD`, champions and the rest `HERO`) and every duck. `k.made('skin' or 'gloss' or 'hair' or 'eye' or 'cloth' ...)` says what a piece is made of; part numbers match `RIG` in gfx.js |
| `js/game.js` | A run: points, waves, checkpoints, the hole, winning. States: push, crack, hold, shut; outpost 5 adds anchor and jump; 6 ends in the boss |
| `js/player.js`, `js/guns.js` | Moving, crouch, ladders (`L.ladders`), guided look (`p.look`), aim help, shooting, reload. A gun at level 4 is gold (`gild`) |
| `js/foes.js`, `js/turrets.js`, `js/boss.js` | The other side |
| `js/crew.js`, `js/champs.js` | Your squad (each troop has its own attack), their bubbles (`bark`, `all`), Pim, the Echo; the six ultimates |
| `js/hud.js`, `js/ui.js`, `js/faces.js` | HUD, menus, pictures rendered from the models at start |
| `js/input.js`, `js/audio.js`, `js/save.js`, `js/fx.js` | Touch, keys and pad; synthesised sound; save defaults; particles |
| `js/bot.js` | The autopilot for tests. Not in the preload list on purpose |
| `sw.js` | Offline copy. Saves every file `index.html` names. Stages a full separate cache before switching to it; exact page validator detects even close releases, all assets must have the same deploy timestamp within 45 seconds. Offline and interrupted updates keep the last complete copy. |

## Rules

- Canon: the final charter chart has sixty districts, six anchors are left (five surface, one Void). Tuesday repeats; Pim chooses sunset orange. The Echo asks its second original question, chooses its name and joins the squad (`S.seen.friend`). See `docs/SAGA.md` and `docs/PLAN.md`.
- Picture: measured canvas bounds drive camera, HUD and touch input, including rotation, viewport changes and PWA resume. iOS boots the compatible direct scene (no HDR/MSAA/post passes); desktop keeps its full look. Guard verifies menu and battle before uncovering the view. Never clear the save to repair graphics.
- Motion stays gentle: `S.set.steady` (on by default) turns off head bob, tilt and view kick. New camera moves must respect it.
- Queen L is blonde and Thrillhouse is bald, in every game.
- Every new `js/*.js` file needs a `modulepreload` line in `index.html`: it is also the offline file list.
- New save fields need a default in `save.js`.
- Ducks get bonked and pop into feathers. No gore, no swearing. Always "Wheresscuba".
- No system emoji, no long dashes in game text, no names or signs on buildings (free-standing boards are fine).
- Every turret attack is shown before it lands and can be dodged at walking speed. At most two turrets fire at the player at once.
- A champion's ultimate is the big swing: it should turn a losing point.
- three.js is built from `tools/three-entry.js` with esbuild; `T` only has what that file names.
- App icons: `bash tools/icons.sh`.
