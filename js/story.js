// The story: scenes, radio lines, pages and signs. Data only.
// Canon: docs/PLAN.md here, docs/LORE.md in the first two games. No em dashes. Kid-friendly. Never explain a mystery in a hint.
// Who can talk: a champion id, 'queen', 'pim', 'quack' (Sir Quacksalot), 'count' (Count Honkula), 'echo'.
export const WHO = { queen: 'Queen L', dacius: 'Dacius', twobeard: 'Twobeard', wheresscuba: 'Wheresscuba', barnold: 'Barnold', thrillhouse: 'Thrillhouse', bbear: 'BBear', pim: 'Pim', quack: 'Sir Quacksalot', count: 'Count Honkula', echo: '???' };

// The final defense chart has sixty charter districts (hexes on this chart), not the smaller terrain tiles of the Sprawl maps. Fifty-four are secure; six hold the loop.
export const SPRAWL = 60, LEFT = 6;
// The opening film (opening.js): [scene, seconds, words]
export const OPENING = [
  ['clock', 3.4, 'Good morning. It is Tuesday.'],
  ['clock2', 3.6, 'Yesterday was Tuesday too.'],
  ['clock3', 4.2, 'It has been Tuesday for four hundred days.'],
  ['sun', 5.6, 'The sun gets this far down. Then it jumps back, and the same day starts again.'],
  ['supper', 5.4, 'It began with a supper nobody wanted to forget.'],
  ['echo', 5.6, 'Something lonely at the gate mistook remembering for staying.'],
  ['map', 5.2, 'The old defense chart divides the Sprawl into sixty hexes.'],
  ['map2', 5, 'We took back fifty-four.'],
  ['six', 5.8, 'Six are left. Each one is a nail, holding Tuesday down.'],
  ['end', 6.2, 'Take the last six and lift the nails. Then it can be tomorrow.'],
];
export const PROLOGUE = [
  ['queen', 'There you are. You are the new trooper. What day is it, dear?'],
  ['you', 'Tuesday.'],
  ['queen', 'It always is. Four hundred pots of soup, and not one new stain on my apron.'],
  ['dacius', 'Morning. Who is this?'],
  ['queen', 'That is new. Yesterday he asked where the salt was. So did every yesterday before it.'],
  ['you', 'You really remember the other Tuesdays?'],
  ['queen', 'Enough to know something has been put back. We used to write down things worth remembering. This is not what we meant.'],
  ['dacius', 'Listen up, rookie. Six nails on the old defense chart. Forty copies of my Gerald. Not one of them needs oil, which seems personal.'],
  ['dacius', 'We cannot get near. They learned every step we took and aim where we will be. Even when I take the long way round.'],
  ['queen', 'They have never seen you. Your name is not in the day they keep putting back.'],
  ['dacius', 'Go with the squad. Make some noise they cannot predict. When the Rage fills, call me. I am coming through that gap.'],
];
// What the squad says out loud, in a bubble. By who, then by moment. 'any' fills the gaps.
// start, kill, boom (turret down), rage, fight, many, cap, took, hole (the sky cracks), hole2 (it pulls), hold, win, down, up, thanks, heal, low, amp, turret, calm
export const BARKS = {
  any: { start: ['Same Tuesday, new rookie.'], fight: ['Here they come!', 'Ducks! Ducks everywhere!'], many: ['There are a LOT of them!'], cap: ['Stay on the flag!'], took: ['That one is ours!'], boom: ['Turret down!'], rage: ['Call the big one!'], down: ['Ow. Sitting down now.'], up: ['I am back!'], thanks: ['Thanks, rookie!', 'That was new. I will remember.'], low: ['Rookie, get behind something!'], amp: ['Break the speaker first!'], turret: ['It is looking at you! Move!'], calm: ['Quiet. I do not like quiet.'], hold: ['Hold the flag!'], win: ['WE DID IT!'], hole: ['What is THAT?'], hole2: ['It is pulling us in!'], kill: ['Got one!'], heal: ['Eat this!'] },
  hooper: { start: ['Ball is life. Tuesday is not.'], kill: ['Swish!', 'Nothing but duck!', 'And one!'], boom: ['Posterised it!'], fight: ['Full court press!'], cap: ['Hold the paint!'], took: ['Our house now!'], hole: ['Who put a HOOP up there?!'], hole2: ['It took my ball! Not my BALL!'], hold: ['Fourth quarter, rookie!'], win: ['GAME! Shake hands, ducks.'], calm: ['Anybody want to shoot around?', 'The score changed. Now that is a game.'], turret: ['It is guarding you! Cut left!'], down: ['That was a foul!'], up: ['Subbing back in!'] },
  skater: { start: ['Four hundred Tuesdays and I still cannot land it.'], kill: ['Gnarly!', 'See you, bird!'], boom: ['Wrecked!'], fight: ['Drop in!'], cap: ['Grind it out!'], took: ['Sick. Ours.'], hole: ['Whoa. Whoa whoa WHOA!'], hole2: ['My board is going UP! Boards do not go up!'], hold: ['Dig your heels in!'], win: ['We just skated the END OF THE WORLD!', 'Tomorrow I am trying a different trick.'], calm: ['This would make a good bowl.'], down: ['Bailed. I bailed.'], up: ['Walk it off!'], turret: ['Kick push, rookie! MOVE!'] },
  sniper: { start: ['The cats say hello.'], kill: ['Mew.', 'Nap time, duck.'], boom: ['Told you. The key.'], fight: ['I see them. I saw them on Monday. There was a Monday.'], cap: ['I will watch the back.'], took: ['Purr.'], hole: ['Every cat I own just sat up.'], hole2: ['Hats on. Hold on to a fence.'], hold: ['Do not look into it. It looks back.'], win: ['The cats are clapping. It is quiet, but it is clapping.'], calm: ['Something is watching us. It is not a duck.', 'Bane says a door should open both ways.'], turret: ['Red light on you, rookie. Duck.'], down: ['Eight lives left.'], up: ['Landed on my feet.'] },
  medic: { start: ['Everybody take a sandwich. EVERYBODY.'], kill: ['Sorry! Have a biscuit!'], heal: ['Open wide!', 'Snack incoming!', 'Chew, then fight!'], fight: ['Who is hurt? Who is HUNGRY?'], cap: ['I packed for this!'], took: ['Celebration crisps!'], hole: ['The sky needs a plaster!'], hole2: ['Not the SANDWICHES!'], hold: ['Crumbs do not fall up! Why are they falling UP?'], win: ['Pudding! Everybody gets pudding!'], low: ['Rookie! You are leaking! Come here!'], calm: ['Is it lunch? It is always nearly lunch.', 'I want to make a DIFFERENT sandwich.'], up: ['I healed me!'] },
  bruiser: { start: ['Point me at one.'], kill: ['Bonk.', 'Good bonk.'], boom: ['It broke. I only leaned on it.'], fight: ['MY turn.'], cap: ['I am standing here. Nobody move me.'], took: ['Mine. Ours. Mine.'], hole: ['Can I punch it?'], hole2: ['I weigh a LOT and I am SLIDING!'], hold: ['Hold my hand. Tell nobody.'], win: ['I punched the sky and it closed.'], calm: ['I miss Wednesdays. I had yoga.', 'Nobody ever wrote me down doing yoga.'], down: ['Floor is comfy.'], up: ['Nap over.'], turret: ['Get behind me, rookie!'] },
  balloon: { start: ['I filled two hundred balloons. Again.'], kill: ['Splash!', 'Soggy duck!'], boom: ['Short circuit!'], fight: ['Water you waiting for?'], cap: ['Rain check? No! Rain NOW!'], took: ['Party on point!'], hole: ['Is it somebody\'s birthday up there?'], hole2: ['My balloons have never wanted to go up MORE!'], hold: ['Do NOT let go of the string!'], win: ['Best birthday ever! Whose was it?'], calm: ['I drew a face on this one. I cannot throw him.', 'I named this balloon. You name the next.'], down: ['Popped.'], up: ['Refilled!'] },
  echo: { start: ['...good morning... what happens next?'], kill: ['...sorry, duck...', '...bonk... I like bonk...'], fight: ['...I know these ones. They are nice. Bonk them softly...'], took: ['...ours... I never said ours before...'], hole: ['...that one is old. I left it open. Sorry...'], hole2: ['...I will hold your coat...'], win: ['...again? No. Next...'], calm: ['...is it always this quiet when you are not alone?...'], down: ['...ow. That was new...'], up: ['...I came back. I do that...'], thanks: ['...you came back for me...'] },
};

// Each outpost. day: the card at the start. radio: [cue, who, line]; cues are fired by game.js.
export const TALES = [
  { day: 'TUESDAY', place: 'Honk Hollow', kind: 'Planks outpost',
    intro: [
      ['queen', 'Honk Hollow, where our planks come from. The gate, the sawmill, the flag. Dobbs has been waiting for a plank to dry since Tuesday.'],
      ['dacius', 'Copy-Geralds. Same squeak, same barrels. Watch what they do when nobody gives them an order.'],
      ['you', 'Where do they point?'],
      ['dacius', 'Nothing. The real Gerald turns to the pond. Nobody ever told him to do that.'],
      ['dacius', 'There is a wind-up key on the back. Get round behind and hit that.'],
    ],
    radio: [
      ['echo', 'echo', '...who is that one... that one is not in it...'],
      ['echo', 'queen', 'Did you see somebody by the trees? Tall? Do not shoot, dear. I do not think that it came to fight.'],
      ['start', 'queen', 'Stay behind things, dear. It turns slower than you run.'],
      ['turret', 'dacius', 'See it glow? It is winding up. Get something solid in front of you.'],
      ['capA', 'dacius', 'Ha! Hear that? It works for us now.'],
      ['rage', 'dacius', 'They are all listening to you. There is my gap. CALL ME.'],
      ['champ', 'echo', '...there is my gap... call me...'],
      ['capB', 'queen', 'The same cut, the same knot, four hundred times. Dobbs just cut it wrong. Good for him.'],
      ['flag', 'queen', 'The sky is humming. Hold on to that flag. Whatever comes out of there, it has to go back in when it shuts.'],
      ['hold', 'dacius', 'Halfway! It is getting tired!'],
      ['win', 'queen', 'One nail out. Dobbs just made a plank he has never made before. Even the soup tastes different.'],
    ],
    outro: [
      ['pim', 'Psst. Hello. Do not bonk. You already did, a bit, it was very good.'],
      ['you', 'You are a duck.'],
      ['pim', 'I am Pim. Scout, second class. A basketball bonked me loose. I looked at a pea and thought: no.'],
      ['queen', 'Some ducks in Honk Hollow stopped marching on Thursdays. You are one of them, dear. Well done.'],
      ['pim', 'I want my own favourite colour. Not the one in the orders. I tried green. It tasted of peas.'],
      ['pim', 'They say the sun does a whole sky of colour when a day ends. I have never seen it. Tuesday always starts again just before.'],
      ['queen', 'Oh, Pim. No. I suppose you have not.'],
      ['pim', 'I think that one might be mine. May I come with you until it happens?'],
      ['twobeard', 'He can carry the salt.'],
    ] },
  { day: 'TUESDAY', place: 'Bolt Flats', kind: 'Bolts outpost',
    intro: [
      ['twobeard', 'Bolt Flats. Nothing that ever broke down stays broken here. A rusty spot on my old tailgate has not grown an inch.'],
      ['queen', 'They have dragged an Amp Stack out there. While it is playing, those turrets do not get hurt. Not even a little.'],
      ['twobeard', 'An amplifier, not music. One note, forever. Cut the purple wire. Then listen.'],
      ['pim', 'Look how low the sun gets out here! It is nearly doing it! Go on. Go ON.'],
      ['pim', 'It went back up. It always goes back up.'],
    ],
    radio: [
      ['echo', 'echo', '...you were here yesterday... no... you were not...'],
      ['echo', 'twobeard', 'It is just standing there. Like a kid outside a party.'],
      ['start', 'twobeard', 'The big round ones are Clap Cannons. They thump the ground. Jump.'],
      ['amp', 'twobeard', 'That hum is the Amp Stack. Purple wires. Break it first.'],
      ['ampdown', 'twobeard', 'Hear that rest? Best note we have had all Tuesday.'],
      ['capA', 'pim', 'I know that duck! He used to stand by the speaker. Now he is having a nap in a tyre. His idea.'],
      ['rage', 'twobeard', 'You have been noisy. I like it. Say the word, and cover your ears.'],
      ['capB', 'queen', 'There is a silver car out there with the keys still in it. Dacius says do not scratch it.'],
      ['flag', 'echo', '...hold on to that flag... whatever comes out of there...'],
      ['hold', 'queen', 'It is saying my words. It only does that when it is frightened.'],
      ['win', 'twobeard', 'Two. My copy clapped from the ridge. Same clap. Then he missed a beat.'],
    ],
    outro: [
      ['queen', 'Two nails. I dropped a spoon. I have NEVER dropped that spoon on Tuesday.'],
      ['dacius', 'Gerald missed a shot. First time I have been happy to see a Gerald miss.'],
      ['thrillhouse', 'A boy in class asked a question that was not in my lesson plan. Best question all year. I had to sit down.'],
      ['pim', 'I said I did not like peas. That duck in the tyre said he liked wheels. Not peas, either.'],
      ['wheresscuba', 'Next is Lantern Keep. One light has been on for four hundred nights. Now there are two. I checked.'],
    ] },
  { day: 'STILL TUESDAY', place: 'Lantern Keep', kind: 'Stronghold',
    intro: [
      ['wheresscuba', 'Lantern Keep. Laser Posts. Green: guessing. Red: sure. Do not wait for sure.'],
      ['wheresscuba', 'If you can see it, it can see you. Break the line, count to two, move.'],
      ['count', 'Pardon me. I could not help but overhear. I am in the attic.'],
      ['wheresscuba', 'That is Honkula. The light is his. He is all right.'],
      ['count', 'At night zey stop. I do not. Last night a duck stayed avake viz me. He asked for a blanket. I had only vun.'],
    ],
    radio: [
      ['echo', 'echo', '...he said is anybody there... I said it back... it was all I had...'],
      ['echo', 'count', 'It vaved! Rookie, it VAVED at me!'],
      ['start', 'wheresscuba', 'Green line on you means it is thinking. Get behind a wall before it finishes.'],
      ['capA', 'count', 'I can see you from up here! You are doing very vell! I am vaving!'],
      ['rage', 'wheresscuba', 'The posts know our old moves. You just taught them a new wrong one. Call me.'],
      ['capB', 'pim', 'It is stuck at four in the morning up here. That is the wrong end of the day. Mine is at the other end.'],
      ['flag', 'count', 'Ze sky has a hole in it. I have been avake for a very long time and zat is new.'],
      ['hold', 'echo', '...is anybody else still here...'],
      ['holdB', 'count', 'Yes! I am here! I am alvays here! Who said zat?'],
      ['win', 'wheresscuba', 'Three. Halfway. The second lamp just came on by itself. Someone wanted to be seen.'],
    ],
    outro: [
      ['count', "Zat voice in ze hole. It said, 'Is anybody still here?' Zat vas my line. I said it four hundred nights ago, to nobody."],
      ['queen', 'It was answering with your own voice. It learnt to borrow voices long ago.'],
      ['count', 'I thought I vas alone. It zought it vas alone. Vell, I could have put ze kettle on. Zis is very stupid of us both.'],
      ['you', 'So a voice can sound exactly like someone and still be lonely.'],
      ['barnold', 'It is going in my grace tonight. No one ought to have to eat outside.'],
    ] },
  { day: 'TUESDAY (WARM)', place: 'Supper Pier', kind: 'Snacks outpost',
    intro: [
      ['barnold', 'Supper Pier. That brisket has been on since the first Tuesday. I have started taking a little slice off each morning.'],
      ['barnold', 'It is perfect again before supper. Nothing quite finishes. Even a feast has to come off the fire.'],
      ['quack', 'HALT! I mean, hello. It is I. I have come over to your side. I brought my bucket.'],
      ['queen', 'Watch the sky, dear. Drakes up top, and Firework Racks behind the smoke. When you see a ring on the ground, do not stand in it.'],
    ],
    radio: [
      ['echo', 'echo', '...it smells like the supper...'],
      ['echo', 'barnold', 'Fella by the smoke: you look hungry. Nobody has to earn a plate.'],
      ['start', 'barnold', 'Rings on the ground are rockets coming down. Walk, do not freeze.'],
      ['paint', 'barnold', 'That is only paint. It washes out. It does make you slow, though.'],
      ['capA', 'quack', 'Victory! I helped! I was behind a barrel, helping!'],
      ['rage', 'barnold', 'I hear you, friend. I am standing right behind the smoke. Say when, and get low.'],
      ['capB', 'barnold', 'Brisket is off the fire. One slice for the plate by the gate. Let it get cold if it must.'],
      ['flag', 'pim', 'I do not feel very well. It is like somebody is calling me for supper.'],
      ['hold', 'echo', '...come along now... supper...'],
      ['holdB', 'queen', 'That is MY voice. Do not listen to it, Pim. I am right here. Pim?'],
      ['win', 'pim', 'I am all right. I am still me. I checked. I still do not like peas.'],
    ],
    outro: [
      ['pim', 'It wants every duck that came loose back in the order. Not for being bad. We were in the supper and it needs the supper to match.'],
      ['bbear', 'It counts the places at the table every night. The number keeps changing. It starts again.'],
      ['queen', 'I wrote Keep this day in the old feast ledger. Our best days were to be remembered, not lived over again. The Echo only heard the words.'],
      ['barnold', "Then let's show it what comes after supper. We wash up. We tell the story. It is still a good supper."],
      ['dacius', "The last surface nail is the Emperor's Seat. He sat on the way down for years. I thought he just hated stairs."],
      ['queen', 'He held the door from our side. Take that flag and the sky opens all the way. The sixth nail is down there.'],
      ['you', 'What do we do?'],
      ['queen', 'We take it. And we leave the gate on the latch.'],
    ] },
  { day: 'TUESDAY. AGAIN.', place: "The Emperor's Seat", kind: 'Last surface nail',
    intro: [
      ['thrillhouse', "Last surface nail. I read the Emperor's orders. One order was circled and ignored every day: Get up."],
      ['dacius', 'Everything it has got is up there. Every kind of turret. Every kind of duck.'],
      ['thrillhouse', 'He stayed put so the others could go home. We can help now. There will be plenty of friends.'],
      ['pim', 'If the sun goes down and I am not here, look at it for me. Then tell me what that colour was called.'],
    ],
    radio: [
      ['echo', 'echo', '...do not take the last one... please... then it is over...'],
      ['echo', 'thrillhouse', 'It is scared to turn the page. I know a few kids like that. I was one.'],
      ['start', 'thrillhouse', 'Take it a piece at a time. It is only a big Tuesday.'],
      ['amp', 'twobeard', 'Another Amp Stack. You know what to do about the music.'],
      ['capA', 'dacius', 'Go, go, go! They are turning the wrong way! They still think you are ME!'],
      ['rage', 'thrillhouse', 'Everybody has their coats on. We are ready when you are.'],
      ['capB', 'queen', 'You can see his throne from there. Do not take it slowly.'],
      ['flag', 'queen', "That is the Emperor's promise coming undone. Hold on to something."],
      ['hole1', 'thrillhouse', 'The ground is leaving! I love it when the sky does stuff! I do not love this!'],
      ['hole2', 'echo', '...all of them... home now... one, two, three...'],
      ['hole3', 'pim', 'It is calling my number. I do not want to go. My feet are going. Rookie, my FEET are...'],
      ['hole4', 'dacius', 'PIM! Rookie, he is going up! Break those anchors and get after him!'],
      ['jump', 'queen', 'Jump, dear. Go on. I have never seen this Tuesday before.'],
    ],
    outro: [
      ['queen', 'Can you hear me? That is the Void, where the twelve gardens went. Twelve best days with no day after them.'],
      ['queen', 'The stitch on the old feast ledger does not match. Somebody tried to sew the last page shut. That ticking is the reason.'],
      ['dacius', 'We cannot come through until there is a light on in there. Light a window. We will see it.'],
      ['bbear', 'I painted you a door. It is orange inside. I finally picked.'],
    ] },
  { day: '. . .', place: 'The Cuckoo', kind: 'The Void',
    intro: [
      ['queen', 'It built a clock from bits of days it remembered. The bird is its last nail.'],
      ['queen', 'When the cuckoo comes out, it is Tuesday. So. Do not let it finish.'],
      ['bbear', "Three windows first. Not outposts. People's kitchens. Let's give them a way to see out."],
    ],
    radio: [
      ['start', 'bbear', 'Mind the edges. There is a lot of nothing down there.'],
      ['capA', 'queen', 'The Snow Garden! The kettle has been about to boil for years. Look! I can see you now.'],
      ['rage', 'bbear', 'I can see you! I can fly! Call me, call me!'],
      ['pim', 'pim', 'Quack.'],
      ['pim2', 'dacius', 'That is Pim. It has put his old quack back. He is still Pim.'],
      ['capB', 'dacius', 'Two windows. I have got one boot through. Keep going, rookie.'],
      ['flag', 'queen', 'Three windows. We are all here. Stop the clock, dear. Let the day be finished.'],
      ['boss1', 'echo', '...good morning... what day is it, dear...'],
      ['boss2', 'dacius', 'When it opens the door, hit the bird! Not the clock, the BIRD!'],
      ['boss3', 'echo', '...tell it again... tell it again... tell it AGAIN...'],
      ['allin', 'dacius', 'It is listening to one rookie and it cannot hear anything else. EVERYBODY IN!'],
      ['boss4', 'bbear', 'It is scared that Tuesday will go away if it lets go. We remember nice things even when they end.'],
    ],
    outro: [
      ['echo', '...'],
      ['echo', '...it stopped...'],
      ['queen', 'Yes, love. A supper ends. The friends do not have to.'],
      ['dacius', 'You could have come in. There was room. I am bringing the chair round.'],
      ['echo', '...'],
      ['echo', 'What happens next?'],
      ['queen', 'At our supper you asked, "What is so funny?" Now another question. Your own voice, dear.'],
      ['dacius', 'No idea. That is the good bit. Nobody can tell us what happens next, not even the book.'],
      ['echo', 'I heard Keep this day. I thought you would go away and I would be at the gate again.'],
      ['echo', 'I could try to build the clock again. Then this bit would not happen.'],
      ['echo', 'I would like this bit to happen.'],
      ['pim', 'Rookie? I heard the order to quack. I thought of you. And I said no again. It felt like my feet were mine.'],
      ['pim', 'Oh. Look. The sun is going down. It is not stopping. Look what it is DOING.'],
      ['pim', 'What is that one called?'],
      ['you', 'Orange.'],
      ['pim', 'Orange. It is orange. It was at the end the whole time.'],
      ['echo', 'I kept putting the sun back before that bit. I did not know there was a bit after the bit I loved. I am sorry, Pim.'],
      ['pim', 'You can share it. And tomorrow we can find out if it does the same colour. I hope it is a little different.'],
      ['queen', 'We have laid another place. The soup is hot. What do we call you, love?'],
      ['echo', 'Nobody ever asked. Echo. I would like to be Echo. Is that all right?'],
      ['dacius', 'Welcome to the squad, Echo. Can you carry a drum kit? Quietly, for a change?'],
    ] },
];
export const ENDING = { day: 'WEDNESDAY', lines: [
  ['queen', 'I am not making soup today. The cafe sent a recipe with the bottom line blank. I might make something terrible.'],
  ['echo', 'I looked out of the window nine times. Each time I did not know what I would see. I used to be scared of that.'],
  ['pim', 'Me and Echo are going to watch the sun go down again tonight. It does it EVERY day, rookie. Every single day. For free.'],
  ['dacius', 'Sixty districts on the defense chart. All free, and nobody nailing the day down.'],
  ['dacius', 'Found your hiring letter, by the way. Purple crayon. Still no name at the bottom.'],
  ['queen', 'It says: "THIS ONE. nobody has written this one down yet. you should."'],
  ['echo', 'There is a line left in the book. I am going to write down Wednesday. Then I will leave the next line empty.'],
  ['pim', 'Write that I saw orange. And that I still do not like peas.'],
] };

// Pages to find, three per outpost. Verses in the voice of the first two Grimoires.
export const PAGES = [
  ["The Day That Was Put Back", "The Grimoire", ["Found: a copy of the old ledger from the eighteen gardens. Someone stamped KEEP THIS DAY beneath a supper entry.", "There are twelve dates missing. Each feast is carefully described, but none has a date after it.", "The last sheet is a different paper. The corner has a purple mark, but the stitch is the wrong colour.", "The milkman has been due the following morning for a very long time. The milk has not come."]],
  ["On Copying a Gerald", "Dacius", ["They got the barrels right. They got the squeak right. I will give them the squeak.", "I went out with oil, for some reason. At three the real one looks at the pond. This one stayed facing the road.", "I told it about the pond anyway. Something moved behind the glass. In the morning it missed me.", "Gerald's old owner would have oiled it too. He said a thing that has been cared for is worth caring for again."]],
  ["The Saw at Honk Hollow", "Old Dobbs, a builder", ["The feast ledger says I made eighteen benches and one of them had a crooked leg. Everybody liked that one.", "Four hundred days I cut the same plank. Same rabbit knot. Same pile. Never a new splinter.", "Today somebody new came down the road, so I looked up and cut the plank wrong.", "It is the best plank I ever made. It is no use for anything. I have put it over my bed."]],
  ["What Rust Is", "Twobeard", ["Rust is how a thing tells you that it has been somewhere.", "Nothing on the Flats rusted since the first Tuesday. I marked a spot the size of a coin. It stayed the same.", "This morning it was bigger. I counted the beats on the Amp Stack and it missed one, too.", "We stood around the tailgate, watching it fall apart. It was the finest sound I had heard in a very long time."]],
  ["The Silver Sedan", "Written in the dust on a windscreen", ["It is parked straight. Whoever left it checked his mirrors first.", "There is a pick with a D, cut grass on the mat, and a folded scrap from an old feast ledger. No name.", "The radio is tuned to a station that is only a laugh. Between the laughs there is something that might be the beginning of a song.", "Do not tow this. He is coming back for it."]],
  ["The Amp Stack", "Pim, a scout, second class", ["It plays the note we quack. They told us it makes turrets brave.", "If you stand close enough you cannot hear what you think. That is a relief, for a while.", "I remembered the basketball and the list of ducks who did not march on Thursdays. We were eleven once.", "Then the wire came out. There was a gap. I thought, who is that? And it was me."]],
  ["The Second Light", "Count Honkula, in the attic", ["I count ze lights. Vun: mine. Two: ze man with ze cats on ze roof. I count zem because ze others stop.", "In ze old gardens there vas a rule: leave a lamp on for whoever is still out.", "Last night zere vere three. Ze last vun vent on, off, on, like somebody vas trying a switch.", "I had assumed nobody heard my good nights. I now suspect somebody heard all of zem."]],
  ["Laser Post, Night Shift", "Wheresscuba", ["Green means it is guessing. Red means it is sure.", "The old defenses had a book of drill patterns. Every champion practised them. We made the book ourselves.", "The copies only repeat what we did. They go green on the rookie and they cannot settle.", "Change the pattern and the red goes out. Being somebody nobody is sure about is a good start."]],
  ["The Black Cat Goes Out", "Scratched on a gatepost", ["Paw marks went up to the Keep and none came down. He left the others in the warm place.", "Somebody had opened a door from the inside. No boot marks outside it at all.", "All the ducks were asleep, hats over their eyes. The cat moved the last hat a little, so that it was straight.", "A good keeper does not keep all of them in one place. See you when you get back."]],
  ["A Brisket Out of Time", "Barnold", ["Low and slow, my mother said. She did not mean four hundred days.", "The merchants used to write how a feast went wrong in the ledger. A burnt pie meant a new pie next year.", "I asked the Lord about our brisket. It seemed to me somebody up there was a bit hungry.", "Meat has to come off the fire. That is what the fire is for. A plate stays laid, even if it gets cold."]],
  ["From Under the Pier", "Purple crayon, on a paper plate", ["HELLO. it is me. under the pier. it is the same pond as all the ponds.", "the bubbles stopped. there were four a week. now it is not a week. it is a day.", "there was a letter under my plate. the purple did not match mine. it had room for a name and no name in it.", "somebody has come. not a name that was there before. it is a very good trick."]],
  ["Seating Plan", "Queen L, on the back of a menu", ["Six chairs. Seven plates. Then eight. I am running out of good forks.", "The merchants each took a piece of the old ledger. I wrote KEEP THIS DAY in it. I meant for us to remember.", "I can mend a torn page, not a day. So I left the last line blank, and a place for whoever came next.", "One place for him who holds the door. Another for whoever is at the gate. Please do not count them. Just feed them."]],
  ["Why He Would Not Get Up", "The Grimoire", ["Every night a voice told the Emperor to stand. Every night he said that his leg was bad.", "The old charter had sixty great districts, each with many little fields. The Emperor guarded the way below them all.", "His throne held a door from this side. He had promised to sit until somebody came to light the other side.", "It is possible to be brave by sitting down. There is a statue now. The Baroness did the cushions."]],
  ["The Roll", "The Echo, counting", ["one two three four five six seven eight nine ten eleven", "one two three four five six seven eight nine ten", "one two three four five six seven eight nine ten eleven", "one two three four five six seven eight nine", "...pim? the last name is gone. keep this day. put the names back."]],
  ["A Lesson Plan", "Thrillhouse", ["Say it in your own words. That is the rule on my wall. I thought it was about homework.", "The desk at the back is used at night. I leave paper out and get it back with my own handwriting on it.", "I told the pupil that getting a word wrong was better than borrowing every word. Next morning there was a wobbly smile.", "Do not mark a blank answer wrong until you find out what the pupil is trying to say."]],
  ["The Kettle", "On a tile, in a kitchen with no house", ["The Snow Garden had its best day for ever. We thought that was what the ledger meant.", "The kettle was always about to boil. Her hand was always about to take the cup.", "There was a letter on the mat, with news from a garden far away. We wanted to open it, but the day never went that far.", "Today I heard something knock from the other side of the door. Please open it."]],
  ["How It Built the Clock", "The Grimoire", ["It took the tick from a grandfather, the door from a hen house, the bird from a song about a bird.", "Around the clock was a stitch that did not match the feast ledger. It had put together what it remembered, not what was missing.", "In the middle was a gap where the reason goes. It said, in the kindest voice it had, 'what day is it, dear?'", "The bird answered. It always answered. A clock cannot tell you what to do tomorrow."]],
  ["A Blank Page", "", ["There is an empty line at the end of the old ledger. The merchants left it this way on purpose.", "It is not a spell. It is not a line that somebody forgot to write.", "The line after a day is for the day that comes after it. Nobody can write that for anybody else.", "There is a pencil with this page. It is quite sharp."]],
];

// Read-only story index. A finished chapter also earns its scenes if the player quit before seeing the outro.
export function chronicleEntries(progress = {}) {
  const { seen = {}, done = [] } = progress;
  return [
    { id: 'prologue', title: 'A new trooper', lines: PROLOGUE, open: !!(seen.pro || done.some(Boolean)) },
    ...TALES.flatMap((t, i) => [
      { id: 'in' + i, title: t.place + ': Arrival', lines: t.intro, open: !!(seen['in' + i] || done[i]) },
      { id: 'out' + i, title: t.place + ': Home', lines: t.outro, open: !!done[i] },
    ]),
    { id: 'ending', title: 'Wednesday', lines: ENDING.lines, open: !!(seen.orange || done[5]), echoNamed: true, orange: true }
  ];
}

// Painted on boards around the outposts. The Echo's idea of posters.
export const SIGNS = ['QUACK', 'TODAY IS\nTUESDAY', 'SAME AS\nYESTERDAY', 'YOU ARE\nHERE\nAGAIN', 'ONE POND\nONE QUACK', 'PEAS', 'NO NEW\nIDEAS', 'TELL IT\nAGAIN'];
// Said by whichever duck feels like it.
export const TIPS = ['Crouch behind a crate and most shots go over you.', 'Towers have a yellow ladder. The view is good, and so is the aim.', 'IMMUNE means there is a speaker nearby. Break it.', 'Stand by a teammate who is down and they get up faster.', 'Turrets turn slower than you run.', 'Hit the glowing key on the back of a turret.', 'Turrets on a point you take will fight for you.', 'Your Rage never drains. Save the champion for the hard bit.', 'Ducks run to bread. They cannot help it.', 'Knights only cover the front.', 'Clap waves roll along the ground. Jump.', 'In the light gravity a dash goes a long way.'];
