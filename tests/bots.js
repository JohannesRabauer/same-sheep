import { createGame, step, STEP, startPlay, biteTarget, goOn, nextHunt, huntQuota, takeGift } from '../public/js/sim.js';
import { Shepherd, huntSkill } from '../public/js/ai.js';

export function playSolo(bot, seed, { layout = 'wide', dog = 'fly', maxTime = 900, night = 1, endless = false, motto = null, checkpoint = false } = {}) {
  const g = createGame({ seed, layout, dog, night, motto, checkpoint });
  const ai = bot === 'idle' ? { update: (g) => { if (g.offer) takeGift(g, g.offer[0]); return { skip: true }; } } : bot === 'sweep' ? sweeper() : new Shepherd(bot, seed + 99);
  const lost = {};
  while (g.phase !== 'over' && g.t < maxTime) {
    if (g.phase === 'won') { if (!endless) break; goOn(g); }
    if (g.offer && bot !== 'idle') takeGift(g, g.offer[seed % g.offer.length]);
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

// The hidden player. bold: walks fast and bites at once; sly: grazing pace, only in the dark, walks away after.
export function wolfBot(style, seed) {
  let flee = 0, dir = { x: 0, y: 0 }, wait = 1.5;
  return (g) => {
    const w = g.animals.find((a) => a.me);
    wait -= STEP; flee -= STEP;
    if (style === 'still') return {};
    if (flee > 0) return { wolf: dir };
    const s = g.animals.filter((a) => a !== w && a.state === 'free' && !a.vanish).map((a) => ({ a, m: Math.hypot(a.x - w.x, a.y - w.y) + (style === 'sly' && a.light > 0.3 ? 250 : 0) })).sort((p, q) => p.m - q.m)[0];
    if (!s || wait > 0) return {};
    const dx = s.a.x - w.x, dy = s.a.y - w.y, m = Math.hypot(dx, dy) || 1, sp = style === 'sly' ? 0.35 : 1;
    if (!g.biteCool && w.light < 0.3 && biteTarget(g)) { flee = 1.1; dir = { x: -dx / m * sp, y: -dy / m * sp }; return { bite: true }; }
    if (g.biteCool > 2 && style === 'sly') return {};
    return { wolf: { x: dx / m * sp, y: dy / m * sp } };
  };
}
export function playDuel(shepherd, wolf, seed, layout = 'wide') {
  const g = createGame({ seed, layout, mode: 'duel' }), ai = new Shepherd(shepherd, seed + 5), w = wolfBot(wolf, seed);
  startPlay(g);
  while (g.phase !== 'done') { const i = ai.update(g, STEP); step(g, { target: i.target, act: i.act, ...w(g) }); g.events.length = 0; } // events are gone each step, as on the page
  return { why: g.result.why, stolen: g.stolen, time: g.result.time };
}

/** 'Be the wolf' with the same rising shepherd as in the game. Returns the nights survived. */
export function playHunt(style, seed, layout = 'wide') {
  const g = createGame({ seed, layout, mode: 'hunt' }); let nights = 0;
  for (;;) {
    const ai = new Shepherd(huntSkill(g.night), seed + g.night), w = wolfBot(style, seed);
    startPlay(g);
    while (g.phase !== 'done') { step(g, { target: ai.update(g, STEP).target, ...w(g) }); g.events.length = 0; }
    if (g.result.why === 'caught' || g.nightStolen < huntQuota(g.night) || nights > 30) return { nights, stolen: g.stolen };
    nights++; nextHunt(g);
  }
}
