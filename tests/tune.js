// node tests/tune.js [wide|tall] [bot ...]: prints how far each bot gets
import { playSolo, median } from './bots.js';
const [only, ...names] = process.argv.slice(2);
const bots = names.length ? names : ['idle', 'sweep', 'novice', 'fair', 'strong'];
for (const layout of only ? [only] : ['wide', 'tall']) for (const b of bots) {
  const r = []; for (let s = 1; s <= 16; s++) r.push(playSolo(b, s * 31, { layout }));
  const lost = {}; for (const x of r) for (const k in x.lost) lost[k] = (lost[k] || 0) + x.lost[k];
  console.log(layout, b.padEnd(7), 'night', median(r.map((x) => x.night)), 'max', Math.max(...r.map((x) => x.night)), 'score', median(r.map((x) => x.score)), 'time', Math.round(median(r.map((x) => x.time))), 'won', r.filter((x) => x.won).length, JSON.stringify(lost));
}
