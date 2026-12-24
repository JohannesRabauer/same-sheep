# Same Sheep

A herding game about deduction. Some of your sheep are wolves in disguise, and only their moonlit shadows give them away: pointed ears, long snout. Clouds let the light through in drifting patches, so you see the truth for a moment and then have to hold on to it in the dark.

Play it: https://johannesrabauer.github.io/same-sheep/

## How to play

- The flock runs from your dog. Drive wolves into the pit and sheep into the fold.
- A creeping dog moves only the nearest animal, a running dog moves the whole flock.
- Lost track? Drive them through the moonlight again.
- When every wolf is caught, the flock walks home by itself.
- Wolves bite only lone sheep, in the dark, far from the dog, and a red warning sign comes first.
- Three lives. A night without a mistake gives one back. Ten nights to win, then endless mixtures.

Modes: solo run, a daily night that is the same for everyone, *Two players* (shepherd against a hidden wolf on one device, then swap) and *Be the wolf* (you hide, the computer herds). Goals bring three more dogs, each with a different skill.

## Controls

| | Dog | Skill | Hidden wolf (two players) |
|---|---|---|---|
| Mouse | dog follows the pointer | click | |
| Touch | drag on the meadow | button or second finger | drag on the wolf pad, bite button |
| Keyboard | WASD (solo also arrows) | space | arrow keys, Enter bites |

P or Escape pauses, M mutes. In *Be the wolf* you walk with WASD, the arrow keys or by holding the pointer where you want to go, and bite with space, Enter or the button.

## Run and test

No build step and no dependencies, Node 22 or newer for the tools.

```sh
npm start        # http://localhost:4178/same-sheep/
npm test         # rules, translations, balance with bots
node tests/tune.js wide        # how far each bot gets
node tests/tune-duel.js fair   # shepherd against hidden wolf
```

`public/` is the published site. The rules are in `public/js/sim.js` (no DOM, seeded, fixed time step), the nights in `nights.js`, all text in `strings.js`, the computer shepherd in `ai.js`. A push to `main` runs the tests and publishes `public/` to GitHub Pages.

---

# Same Sheep (Deutsch)

Ein Hütespiel zum Kombinieren. Ein paar deiner Schafe sind verkleidete Wölfe, und nur ihr Schatten im Mondlicht verrät sie: spitze Ohren, lange Schnauze. Das Licht fällt in wandernden Flecken durch die Wolken. Du siehst also kurz die Wahrheit und musst sie dir dann im Dunkeln merken.

## So geht’s

- Die Herde flieht vor deinem Hund. Treib Wölfe in die Grube und Schafe in den Stall.
- Schleicht der Hund, läuft nur das nächste Tier. Rennt er, laufen alle.
- Den Überblick verloren? Treib sie noch einmal durchs Mondlicht.
- Sind alle Wölfe gefangen, läuft die Herde von allein nach Hause.
- Wölfe beißen nur einzelne Schafe, nur im Dunkeln und nur weit weg vom Hund. Vorher erscheint ein rotes Warnzeichen.
- Du hast drei Leben. Eine Nacht ohne Fehler bringt eins zurück. Nach zehn Nächten hast du gewonnen, danach geht es endlos weiter.

Spielarten: allein, die Nacht des Tages, *Zu zweit* (Hirte gegen versteckten Wolf an einem Gerät, danach Rollentausch) und *Sei der Wolf* (du versteckst dich, der Computer hütet).

## Steuerung

Maus: Der Hund läuft mit, ein Klick löst seinen Trick aus. Touch: mit dem Finger ziehen, Trick per Knopf oder zweitem Finger. Tastatur: WASD oder Pfeiltasten, Leertaste für den Trick, P für Pause, M für den Ton. Zu zweit nimmt der Wolf die Pfeiltasten und beißt mit Enter, am Touchscreen hat er ein eigenes Feld.

## Starten und testen

`npm start` öffnet das Spiel unter http://localhost:4178/same-sheep/, `npm test` prüft Regeln, Texte und Schwierigkeit.
