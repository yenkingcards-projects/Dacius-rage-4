# Dacius Rage 4: A Brand New Day to Rage

First-person outpost shooter. Phone first (sideways), also mouse and keyboard. A saved web app that works offline.
Spoilers below. Read the canon in `dacius-game-2026/docs/LORE.md` and `Dacius-rage-2/docs/LORE.md` first.

## The idea in one line
It has been Tuesday for a very long time. You are the new hire at the Yard, and you are the only new thing on the Sprawl.

## Where it sits in the canon
Game 2 ends at supper: the Echo asks its first question, "What is so funny?", and runs off.

- **It did not run far.** That supper was the best thing it ever heard. It wants to hear it again, so it is doing the one thing it knows: repeating the day.
- **Tuesday is nailed down.** Six outposts, six nails. Every turret on them is a copy of Gerald, and each holds the day in place. Take the outposts and the day comes loose.
- **Why you.** The Echo has heard every champion fight. Its turrets turn to where a champion *will* be. It has never heard you. You walked in this morning and nobody had written you down.
- **Why champions come late.** You make noise it has never heard; that is the Rage meter. When it is full, the turrets are listening to you, and a champion can come through the gap.
- **When you go down** it is Tuesday morning again. That is all. ("TUESDAY, AGAIN.")
- **The Sprawl** is 60 hexes. The champions took 54. Six are left, and then all of it is ours. The opening film says this and says that every day is Tuesday.
- **You are a troop**, like the troops of game 2: Skate Kid, Hooper, Cat Sniper, Snack Medic, Bruiser or Balloon Lobber. The others are your squad.
- **Pim** is the duck scout from `m_home` who thinks he is about to have a favourite colour. He has seen every colour but one: the sun never sets on a Tuesday. He joins you. At the black hole the Echo calls its copies home, and he goes.
- **The Cuckoo** is the clock in the Void that starts the day over. It is the biggest thing the Echo has built, and it built it out of love, which is the sad part.
- **The end:** the clock stops, and it is Wednesday. The Echo asks its second question: "What happens next?" Nobody knows. That is what new means. For the first time the sun goes all the way down. Pim's colour is the orange of a sunset. The Echo picks the name Echo and joins the squad.

Left open on purpose: who mows the grass, whose plate it is, who hired you (your letter is in purple crayon).

## The loop
1. **The Yard** (camp): pick an outpost on the hex map, two guns, a champion. Spend Bolts on guns.
2. **Push:** three points, A, B, then the flag. Turrets own the ground; you break their line of sight, get behind them, hit the wind-up key.
3. **Flip:** take a point and its turrets are yours and shoot ducks.
4. **Champion:** the Rage meter fills, you call them, the fight turns over for ten seconds.
5. **Black hole:** touch the flag and the sky opens over the outpost. Ducks fall out, gravity goes light. Hold the flag until it closes and takes them with it.
6. **Home:** story, pages, a new gun, the next hex.

## Outposts
| # | Place | Look | Turrets | Champion | Twist | New gun |
|---|---|---|---|---|---|---|
| 1 | Honk Hollow (Planks) | meadow, early sun | Gerald | Dacius | first push | Clapper |
| 2 | Bolt Flats (Bolts) | rust and scrap, low orange sun | Gerald, Clap | Twobeard | an Amp Stack shields the turrets until you break it | Cat's Eye |
| 3 | Lantern Keep (Stronghold) | snow, night, lamplight | Laser, Gerald | Wheresscuba | long beams, hard cover | Dunker |
| 4 | Supper Pier (Snacks) | marsh, green dusk, smoke | Paint, Rack, Clap | Barnold | flyers and rockets | Paint Mixer |
| 5 | The Emperor's Seat (Lair) | storm crater | all | Thrillhouse | the last hex: the big black hole | Breadwinner |
| 6 | The Cuckoo (Void) | broken islands in the dark | all | BBear, then all six | light three windows, stop the clock | |

## Guns: each one is a different verb
- Every gun has a magazine and a reload. A gun at its top level turns to gold.
- **Little Gerald** (hold): spins up, one very long belt.
- **Clapper** (shove): two barrels and a shockwave. Knocks ducks back and swats shots out of the air.
- **Cat's Eye** (pick): scope. Head hits give the round back.
- **Dunker** (bank): basketballs. Every bounce hits harder and leans toward a duck.
- **Paint Mixer** (blind): slows ducks, makes them take more, and blinds turrets.
- **Breadwinner** (bait): ducks run to the loaf. Then it is toast.

## Champions (powers from game 2)
Dacius RAGE, Twobeard CLAP, Wheresscuba HACK, Barnold LASER SWEEP, Thrillhouse PALS, BBear BUTTERFLIES, and ALL IN at the clock.

## What the research changed
- **Input:** left thumb moves, right thumb looks anywhere, fire buttons also steer, auto-fire (a button turns it on and off) with aim friction and magnetism. (Game Developer's mobile FPS write-ups, Epic's Fortnite mobile guide.)
- **Speed:** draw calls first. Every duck type, turret, soldier and prop kind is one instanced draw, animated in the vertex shader. Resolution moves with the frame rate. (three.js forum, `sandline-threejs-fps`.)
- **Black hole:** one sky shader, no ray marching: bent stars, photon ring, tilted disk. The world's own vertices lean toward it. (Gargantua and "Deconstructing a black hole" write-ups for the single-pass idea; the code here is our own.)
- **WebGL2, not WebGPU:** same look, smaller file, works on older iPhones.
- **No assets:** models, textures, sound and faces are made in code. Whole game under 1 MB.

## Rules carried over
Kid-friendly: ducks are bonked, they pop into feathers. No em dashes in text. "Wheresscuba", always. No system emoji. Nothing copied from other games.
