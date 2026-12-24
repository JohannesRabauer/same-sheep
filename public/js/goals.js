import { GUESTS } from './nights.js';
// Goals teach better play; reaching them brings new dogs. Pure functions, no DOM.
export const DOG_NEEDS = { fly: 0, bruno: 3, nell: 6, jack: 10 };
/** Where a later run may begin, once you have been one night further. */
export const checkpointFor = (night) => (night >= 9 ? 8 : night >= 6 ? 5 : night >= 4 ? 3 : 0);
/** Titles by the furthest night: learning to read shadows, made visible. */
export const RANK_NIGHTS = [1, 3, 5, 8, 11];
export const rankOf = (night) => RANK_NIGHTS.filter((n) => night >= n).length;

// Each returns [have, need] from a run summary.
const G = {
  wolf: (r) => [r.wolves, 1],
  save: (r) => [r.saves, 1],
  trio: (r) => [r.trio, 1],
  hot: (r) => [r.hot, 3],
  perfect: (r) => [r.perfect, 2],
  memory: (r) => [r.longMemory, 1],
  lamp: (r) => [r.lampWolves, 2],
  streak: (r) => [r.bestStreak, 12],
  quiet: (r) => [r.acts === 0 ? r.nightsDone : 0, 3],
  spotless: (r) => [r.startNight === 1 && r.lost === 0 ? r.night : 0, 5],
  score: (r) => [r.score, 4000],
  ten: (r) => [r.won ? 1 : 0, 1],
  daily: (r) => [r.daily ? 1 : 0, 1],
  wolfhunt: (r) => [r.huntNights || 0, 2],
  duel: (r) => [r.duels || 0, 1],
  pack: (r) => [r.packNights, 1],
  gifts: (r) => [r.gifts, 3],
  beyond: (r) => [r.night, 15],
};
export const GOALS = Object.keys(G);
const EMPTY = { wolves: 0, saves: 0, trio: 0, hot: 0, perfect: 0, longMemory: 0, lampWolves: 0, bestStreak: 0, acts: 0, packNights: 0, gifts: 0, nightsDone: 0, night: 0, startNight: 1, lost: 0, score: 0 };

export const summary = (g, daily) => ({ ...EMPTY, ...g.stats, bestStreak: g.bestStreak, score: g.score, night: g.night, startNight: g.startNight, nightsDone: g.night - g.startNight, won: g.won, gifts: g.gifts.length, daily });
export function newlyDone(run, done) {
  const r = { ...EMPTY, ...run };
  return GOALS.filter((k) => { const [a, b] = G[k](r); return !done.includes(k) && a >= b; });
}
/** The open goal this run came closest to. */
export function nearest(run, done) {
  const r = { ...EMPTY, ...run };
  let best = null, bv = 0;
  for (const k of GOALS) if (!done.includes(k)) { const [a, b] = G[k](r); const v = a / b; if (v > bv && v < 1) { bv = v; best = k; } }
  return best || GOALS.find((k) => !done.includes(k)) || null;
}
export const dogsFor = (count) => Object.keys(DOG_NEEDS).filter((d) => count >= DOG_NEEDS[d]);

export function dailyKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function dailySetup(key) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return { seed: h, dog: Object.keys(DOG_NEEDS)[(h >>> 8) % 4], motto: GUESTS[(h >>> 13) % GUESTS.length] };
}
