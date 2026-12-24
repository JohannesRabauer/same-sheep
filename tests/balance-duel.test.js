import test from 'node:test';
import assert from 'node:assert/strict';
import { playDuel, playHunt } from './bots.js';
test('duel: hiding skill and hunting skill both count', () => {
  const avg = (s, w) => { let t = 0; for (let i = 1; i <= 16; i++) t += playDuel(s, w, i * 29).stolen; return t / 16; };
  const base = avg('fair', 'sly');
  assert.ok(avg('fair', 'still') < base, 'a wolf that never moves steals less');
  assert.ok(avg('strong', 'sly') < avg('novice', 'sly'), 'a good shepherd loses fewer');
  assert.ok(base > 2 && base < 8, String(base));
});
test('be the wolf: a grazing wolf starves, an active one gets some nights in, nobody lives forever', () => {
  const run = (style) => Array.from({ length: 10 }, (_, i) => playHunt(style, i * 41 + 7).nights);
  const still = run('still'), sly = run('sly'), sum = (l) => l.reduce((a, b) => a + b, 0);
  assert.ok(sum(sly) > sum(still) + 4, `${sly} against ${still}`); assert.ok(Math.max(...sly) < 25);
});
