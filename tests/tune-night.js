// node tests/tune-night.js [skill] [night ...]: how a bot fares in single nights, to compare the guests after night ten
import { createGame, step, STEP, takeGift } from '../public/js/sim.js';
import { Shepherd } from '../public/js/ai.js';
const [skill = 'fair', ...nights] = process.argv.slice(2);
for (const n of nights.length ? nights.map(Number) : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18]) {
  let hearts = 0, time = 0, news = ''; const why = {};
  for (let s = 1; s <= 24; s++) {
    const g = createGame({ seed: s * 71, night: n, layout: s % 2 ? 'wide' : 'tall' }), ai = new Shepherd(skill, s); news = g.cfg.mods.join(' ');
    while (g.night === n && g.phase !== 'over' && g.phase !== 'won') {
      if (g.offer) takeGift(g, g.offer[0]);
      step(g, ai.update(g, STEP)); for (const e of g.events) if (['eaten', 'wolfinfold', 'sheepinpit', 'dawnloss'].includes(e.type)) why[e.type] = (why[e.type] || 0) + (e.cost ?? 1); g.events.length = 0; if (g.night === n) time = Math.max(time, 0), g.nightWas = g.nightT;
    }
    hearts += Object.values(g.stats)[9]; time += g.nightWas;
  }
  console.log('night', n, news.padEnd(40), 'lives lost', (hearts / 24).toFixed(2), 'time', (time / 24).toFixed(0), JSON.stringify(why));
}
