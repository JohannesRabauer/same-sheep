# Playtest notes

How it was played: in the built-in browser at 360x640, 390x844, 844x390 and 1440x900, through real pointer, touch and key events. Some nights were steered decision by decision while the clock was stopped between looks; full runs were driven by scripted players of different skill through the same input. Nobody has yet played it with their hands in real time, and nobody has listened to the sound. Two real people have not yet played the duel.

## Found and changed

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
11. **Near misses at the fence post.** A cornered wolf slid past the outside of the gate. A frightened animal close to a gate now runs for the opening, the same at fold and pit.

## Balance (bots, 16 runs each)

| Bot | Median night | Median time |
|---|---|---|
| drives everything into the fold | 3 | 1 min 30 s |
| novice | 4 | 1.5 to 2 min |
| fair | 6 to 8 | 2.5 to 3 min |
| strong | wins night 10 in 31 of 32 runs, then falls around night 15 | 4 min to the win, about 8 min in all |

Doing nothing ends on night 2. The novice bot lasts a little longer than the 30 to 90 seconds in the brief; it steers more steadily than a real beginner.

## Changed from the brief

- The "black sheep whose shadow is hard to read" became rams: they look like everyone else and only their shadow has curled horns. A black fleece would have been trivial to track.
- The placeable lantern is a fixed post the dog lights by touching it, so there is no extra control.
- Added: creep or run, dog skills, shooting stars, the alpha that climbs out, "Be the wolf".

## To check with people

- Is the wolf in the duel fun to be when both can see the other's hands?
- Is night 3 (two wolves) too big a step for a real beginner?
- Do the sounds fit?
