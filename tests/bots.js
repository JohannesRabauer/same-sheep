import { createGame, step, STEP, DOGS } from '../public/js/sim.js';
import { Shepherd } from '../public/js/ai.js';

export function playSolo(bot, seed, { layout = 'wide', dog = 'fly', maxTime = 900, night = 1 } = {}) {
  const g = createGame({ seed, layout, dog, night });
  const ai = bot === 'idle' ? { update: () => ({}) } : bot === 'sweep' ? sweeper() : new Shepherd(bot, seed + 99);
  const lost = {};
  while (g.phase !== 'over' && g.t < maxTime) {
    if (g.phase === 'won') { break; }
    step(g, ai.update(g, STEP));
    for (const e of g.events) if (['eaten', 'wolfinfold', 'sheepinpit', 'dawnloss'].includes(e.type)) lost[e.type] = (lost[e.type] || 0) + (e.cost || 1);
    g.events.length = 0;
  }
  return { g, lost, night: g.night, score: g.score, time: g.t, won: g.won };
}
// Pushes everything into the fold without ever looking.
function sweeper() {
  const s = new Shepherd('strong', 5);
  s.watch = function (g, free) { for (const a of free) this.know.set(a.id, false); };
  return s;
}
export const median = (l) => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)];
