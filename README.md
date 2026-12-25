# Same Sheep

A herding game about deduction. Some of your sheep are wolves in disguise, and only their moonlit shadows give them away: pointed ears, long snout. Clouds let the light through in drifting patches, so you see the truth for a moment and then have to hold on to it in the dark.

Play it: https://johannesrabauer.github.io/same-sheep/

![Same Sheep: a wolf lands in the pit, another one is given away by its moonlit shadow](docs/screenshots/play.webp)

<p align="center">
  <img src="docs/screenshots/menu.webp" height="200" alt="Start screen">
  <img src="docs/screenshots/two-players.webp" height="200" alt="Two players on one device">
  <img src="docs/screenshots/phone.webp" height="200" alt="On a phone, in German">
</p>

## How to play

- The flock runs from your dog. Drive wolves into the pit and sheep into the barn.
- A creeping dog moves only the nearest animal, a running dog moves the whole flock.
- Lost track? Drive them through the moonlight again.
- When every wolf is caught, the flock walks home by itself.
- Wolves bite only lone sheep, in the dark, far from the dog, and a red warning sign comes first.
- Three lives. A night without a mistake gives one back. Ten nights to win, then it goes on without end: a wolf pack, storm wind, new moon and latecomers turn the rules around.
- Before every third night you choose one of two helpers, such as a goose at the gate or a bell sheep. It stays for the run.

Modes: solo run, a *Daily run* with the same nights and theme for everyone, *Two players* (shepherd against a hidden wolf on one device, then swap roles under the same sky) and *Be the wolf* (you hide, the computer herds). 18 goals bring three more dogs, each with a different trick. Once you have come far enough, you can start from night 3, 5 or 8.

## Controls

| | Dog | Trick |
|---|---|---|
| Mouse | dog follows the pointer | click |
| Touch | drag on the meadow | button or second finger |
| Keyboard | WASD or arrow keys | space |

Two players keep their keys when the roles swap: player 1 has WASD and space, player 2 the arrow keys and Enter. The shepherd can also use the mouse. On a touch screen the wolf has a pad with a bite button on that player's side.

P or Escape pauses, M mutes. In *Be the wolf* you walk with WASD, the arrow keys or by holding the pointer where you want to go, and bite with space, Enter or the button.

## Run and test

No build step and no dependencies, Node 22 or newer for the tools.

```sh
npm start        # http://localhost:4178/same-sheep/
npm test         # rules, translations, balance with bots
node tests/tune.js wide        # how far each bot gets
node tests/tune-duel.js fair   # shepherd against hidden wolf
node tests/tune-night.js       # single nights, one by one
```

`public/` is the published site. `series.css` and `js/series.js` are the frame shared with the other games of the series, do not change them here; `STYLE.md` describes the common look. The rules are in `public/js/sim.js` (no DOM, seeded, fixed time step), the nights in `nights.js`, all text in `strings.js`, the computer shepherd in `ai.js`. A push to `main` runs the tests and publishes `public/` to GitHub Pages.

---

# Same Sheep (Deutsch)

Ein Hütespiel zum Kombinieren. Ein paar deiner Schafe sind verkleidete Wölfe, und nur ihr Schatten im Mondlicht verrät sie: spitze Ohren, lange Schnauze. Das Licht fällt in wandernden Flecken durch die Wolken. Du siehst also kurz die Wahrheit und musst sie dir dann im Dunkeln merken.

## So geht’s

- Die Herde flieht vor deinem Hund. Treib Wölfe in die Grube und Schafe in den Stall.
- Schleicht der Hund, läuft nur das nächste Tier. Rennt er, laufen alle.
- Den Überblick verloren? Treib sie noch einmal durchs Mondlicht.
- Sind alle Wölfe gefangen, läuft die Herde von allein nach Hause.
- Wölfe beißen nur einzelne Schafe, nur im Dunkeln und nur weit weg vom Hund. Vorher erscheint ein rotes Warnzeichen.
- Du hast drei Leben. Eine Nacht ohne Fehler bringt eins zurück. Nach zehn Nächten hast du gewonnen, danach geht es endlos weiter: Rudel, Sturmwind, Neumond und Nachzügler stellen die Regeln auf den Kopf.
- Vor jeder dritten Nacht suchst du dir einen von zwei Helfern aus, zum Beispiel eine Gans am Tor. Er bleibt bis zum Ende der Runde.

Spielarten: allein, die *Tagesrunde* (heute für alle dieselben Nächte), *Zu zweit* (Hirte gegen versteckten Wolf an einem Gerät, danach Rollentausch) und *Sei der Wolf* (du versteckst dich, der Computer hütet).

## Steuerung

Maus: Der Hund läuft mit, ein Klick löst seinen Trick aus. Touch: mit dem Finger ziehen, Trick per Knopf oder zweitem Finger. Tastatur: WASD oder Pfeiltasten, Leertaste für den Trick, P für Pause, M für den Ton. Zu zweit behält jeder seine Tasten, auch nach dem Rollentausch: Spieler 1 WASD und Leertaste, Spieler 2 Pfeiltasten und Enter. Am Touchscreen hat der Wolf ein eigenes Feld.

## Starten und testen

`npm start` öffnet das Spiel unter http://localhost:4178/same-sheep/, `npm test` prüft Regeln, Texte und Schwierigkeit.

## Licence / Lizenz

[MIT](LICENSE) © 2026 Johannes Rabauer
