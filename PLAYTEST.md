# Playtest notes

How it was played: in the built-in browser at 360x640, 390x844, 844x390 and 1440x900, through real pointer, touch and key events. Some nights were steered decision by decision while the clock was stopped between looks; full runs were driven by scripted players of different skill through the same input. Nobody has yet played it with their hands in real time, and nobody has listened to the sound. Two real people have not yet played the duel.

## Second round (December 2026)

Played in the built-in browser at 360x640, 390x844, 844x390, 768x1024, 1024x768 and 1440x900. A script opened every card and mode in both languages at each size and looked for clipped, overlapping, tiny or off-screen text; selected screens were looked at one by one. Still nobody has played it with their hands in real time, no two people have played the duel, and nobody has listened to the sound.

1. **The first night looked like daylight.** Now it is blue moonlight on a dark meadow. Shadows are the darkest thing on the bright patches.
2. **Sheep and dog had one face.** Heads turn to the dog, eyes widen, ears go flat, and a caught wolf loses its fleece.
3. **After night ten there were only mixtures.** Nights 11 to 14 each bring a new rule (pack, storm wind, new moon, latecomers), and later nights lead with one of them.
4. **Runs felt alike.** A helper to choose before every third night.
5. **Learning did not show.** The result now says how many animals you judged correctly, how many wolves were missing to the next night, and gives a title for the furthest night.
6. **Sheep fell into the pit without the dog's doing.** Now nobody goes in unless the dog drives them.
7. **Duel.** Both rounds have the same sky. Each player keeps the same keys. The dog sleeps for the first four seconds and the wolf cannot bite then either. Shortly before dawn the wolf may bite twice as often. Round two ends as soon as the first score is beaten. The first wolf changes with every rematch.
8. **The game behind the menu stopped** at its second night card. It now plays on.
9. **Long cards** on phones keep their way back in sight.

## First round: found and changed

1. **First night too slow to reward.** The only wolf was somewhere in the crowd and I lost it at once. Now it stands apart on the pit's side, its shadow is circled on the first runs, and the first catch takes a few seconds.
2. **Singling out one animal was too blunt.** Any approach scared the whole group. Now a creeping dog moves only the nearest animal and a running dog moves the flock. This became the main herding skill. Every bot improved, the strong one most.
3. **Duel over in 15 seconds.** One look at the wolf in the light and it was caught. Now the first catch is forgiven: a cloud passes, everyone changes places, and the wolf hides again. Light patches are smaller too. Rounds last about 35 to 60 seconds.
4. **The computer shepherd never noticed thefts** in "Be the wolf" because the page had already cleared the event it looked for. It now remembers the place and suspects whoever stood nearby. The first wolf night was made gentler in return.
5. **"That is you!" circled three animals.** Now a tight ring and an arrow.
6. **Goals handed out all dogs in one good run.** New dogs now come at 3, 6 and 10 goals.
7. **Reading under time pressure.** Cards that explain something new wait for you; known ones start by themselves.
8. **Praise hidden behind the next card.** "Perfect night" now shows while the flock walks home, and a regained life is on the next card.
9. **Screens.** The bark button covered a message in the landscape duel, the start screen overflowed at 360x640 with every button unlocked, fog spilled out of the meadow, and a touch laptop did not get the wolf pad. All fixed.
10. **The dog swung past the pointer** and turned round at every stop. I noticed it only when steering the published page. It now settles cleanly, and a test guards it.
11. **Near misses at the fence post.** A cornered wolf slid past the outside of the gate. A frightened animal close to a gate now runs for the opening, the same at barn and pit.

## Balance (bots)

120 runs each, half wide and half tall, with the same seeds before and after the second round:

| Bot | Mean night | Mean time | Over within a minute |
|---|---|---|---|
| novice before | 4.05 | 107 s | 15 |
| novice now | 4.20 | 109 s | 14 |
| fair before | 6.25 | 152 s | 2 |
| fair now | 6.64 | 166 s | 6 |

The strong bot, in 14 endless runs per layout, ended around night 17 (8 to 22) after about 9 minutes.

Duel, 20 rounds each: an active wolf steals 4 to 6 sheep, one that hides without biting about 1. Rounds last 33 to 70 seconds. Against a strong shepherd the wolf is caught in most rounds.

## Changed from the brief

- The "black sheep whose shadow is hard to read" became rams: they look like everyone else and only their shadow has curled horns. A black fleece would have been trivial to track.
- The placeable lantern is a fixed post the dog lights by touching it, so there is no extra control.
- Added: creep or run, dog skills, shooting stars, the alpha that climbs out, "Be the wolf".

## To check with people

- Is the wolf in the duel fun to be when both can see the other's hands?
- Is night 3 (two wolves) too big a step for a real beginner?
- Do the sounds fit?
