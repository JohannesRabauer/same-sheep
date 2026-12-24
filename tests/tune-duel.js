// node tests/tune-duel.js: who wins between a hidden wolf and a shepherd
import { playDuel, median } from './bots.js';
const pick = process.argv.slice(2); // optional: shepherds to test
for (const layout of ['wide', 'tall']) for (const s of pick.length ? pick : ['novice', 'fair', 'strong']) for (const w of ['still', 'bold', 'sly']) {
  const r = []; for (let i = 1; i <= 20; i++) r.push(playDuel(s, w, i * 17, layout));
  const why = {}; for (const x of r) why[x.why] = (why[x.why] || 0) + 1;
  console.log(layout, s.padEnd(7), w.padEnd(6), 'stolen', (r.reduce((a, x) => a + x.stolen, 0) / 20).toFixed(1), 'time', Math.round(median(r.map((x) => x.time))), JSON.stringify(why));
}
