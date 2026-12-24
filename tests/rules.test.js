import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, startPlay, step, STEP, lightAt, multiplier, goOn, setLayout, biteTarget, takeGift, FEAST, GIFTS, HOLD, LAST_HUNGER } from '../public/js/sim.js';
import { nightConfig, LAST_STORY_NIGHT, GUESTS } from '../public/js/nights.js';
import { newlyDone, nearest, dailySetup, dailyKey, dogsFor, GOALS } from '../public/js/goals.js';
import { Shepherd } from '../public/js/ai.js';

const start = (o = {}) => { const g = createGame({ seed: 5, ...o }); startPlay(g); return g; };
const put = (g, a, pen) => { a.x = g.pens[pen].x - g.pens[pen].nx * 12; a.y = g.pens[pen].y - g.pens[pen].ny * 12; a.shove = 0.1; a.sx = a.sy = 0; }; // as if a bark had thrown it in
const run = (g, s, input = {}) => { for (let i = 0; i < s * 60; i++) step(g, input); };
const far = (g) => { g.dog.x = g.W - 60; g.dog.y = g.H - 40; };
const types = (g) => g.events.map((e) => e.type);

test('same seed and input give the same night, whatever the frame rate', () => {
  const play = () => { const g = createGame({ seed: 9, night: 6 }), ai = new Shepherd('fair', 3); for (let i = 0; i < 3000; i++) step(g, ai.update(g, STEP)); return JSON.stringify([g.score, g.night, g.hearts, g.animals.map((a) => [a.x, a.y, a.state])]); };
  assert.equal(play(), play());
});
test('wolf into the pit and sheep into the fold score, a streak multiplies', () => {
  const g = start({ night: 2 });
  put(g, g.animals.find((a) => a.kind === 'sheep'), 'fold'); step(g, {});
  assert.equal(g.score, 10); assert.equal(g.streak, 1); g.streak = 8; assert.equal(multiplier(g), 3);
  g.streak = 0; put(g, g.animals.find((a) => a.kind === 'wolf'), 'pit'); step(g, {});
  assert.equal(g.score, 60); assert.equal(g.phase, 'clear', 'no wolves left: the flock walks home');
  run(g, 3); assert.equal(g.night, 3); assert.equal(g.stats.perfect, 1);
});
for (const [kind, pen, why] of [['wolf', 'fold', 'fold'], ['sheep', 'pit', 'pit']]) test(`${kind} into the ${pen} costs a life and shows a replay`, () => {
  const g = start({ night: 4 }); run(g, 1); const a = g.animals.find((o) => o.kind === kind); put(g, a, pen); step(g, {});
  assert.equal(g.hearts, 2); assert.equal(g.streak, 0); assert.equal(g.phase, 'replay'); assert.equal(g.replay.why, why); assert.equal(g.replay.id, a.id); assert.ok(g.replay.track.length > 0);
  run(g, 0.6); step(g, { skip: true }); assert.equal(g.phase, 'play');
});
test('three lost lives end the run', () => {
  const g = start({ night: 6 });
  for (let i = 0; i < 3; i++) { put(g, g.animals.find((a) => a.kind === 'sheep' && a.state === 'free'), 'pit'); step(g, {}); run(g, 3.1); }
  assert.equal(g.phase, 'over'); assert.equal(g.hearts, 0);
});
test('a wolf bites only a lone sheep, in the dark, away from the dog, and always warns first', () => {
  const set = () => { const g = start({ night: 2 }); g.patches = []; g.starAt = Infinity; g.nightT = 6; g.moon = 0; const w = g.animals.find((a) => a.kind === 'wolf'), s = g.animals.find((a) => a.kind === 'sheep'); for (const a of g.animals) if (a !== w && a !== s) a.state = 'fold'; w.x = 400; w.y = 300; s.x = 470; s.y = 300; w.hunger = 0; far(g); return { g, w, s }; };
  let { g, s } = set(); run(g, 1); assert.ok(types(g).includes('alarm')); assert.equal(s.state, 'free'); run(g, 3); assert.equal(s.state, 'gone'); assert.equal(g.hearts, 2);
  ({ g, s } = set()); g.dog.x = 420; g.dog.y = 340; run(g, 4); assert.equal(s.state, 'free');
  ({ g, s } = set()); g.patches = [{ x: 430, y: 300, r: 400, speed: 0, wob: 0, lobes: [{ a: 0, d: 0, s: 1 }] }]; run(g, 4); assert.equal(s.state, 'free');
});
test('the first night has no bites', () => { const g = start(); far(g); run(g, 50); assert.equal(g.hearts, 3); });
test('wolves left at dawn cost lives', () => { const g = start(); far(g); run(g, 62); assert.equal(g.hearts, 2); });
test('the alpha climbs out of the pit once', () => {
  const g = start({ night: 10 }), a = g.animals.find((o) => o.alpha); put(g, a, 'pit'); step(g, {});
  assert.equal(a.state, 'free'); assert.ok(types(g).includes('alpha')); put(g, a, 'pit'); step(g, {}); assert.equal(a.state, 'pit');
});
test('ten nights win the game, and it can go on', () => {
  const g = start({ night: 1 }); g.night = 10; for (const a of g.animals) if (a.kind === 'wolf') put(g, a, 'pit'); step(g, {}); run(g, 3);
  assert.equal(g.phase, 'won'); goOn(g); assert.equal(g.night, 11); assert.equal(g.phase, 'card');
});
test('bodies never cover each other, and nobody leaves the meadow', () => {
  for (const layout of ['wide', 'tall']) {
    const g = start({ night: 9, layout }), ai = new Shepherd('fair', 2); let worst = 9;
    for (let i = 0; i < 2400 && g.phase === 'play'; i++) {
      step(g, ai.update(g, STEP)); const f = g.animals.filter((a) => a.state === 'free');
      for (const a of f) { assert.ok(a.x >= 30 && a.x <= g.W - 30 && a.y >= 40 && a.y <= g.H - 15); for (const b of f) if (a.id < b.id) worst = Math.min(worst, Math.hypot((a.x - b.x) / 58, (a.y - b.y) / 44)); }
    }
    assert.ok(worst > 0.5, `${layout}: ${worst}`);
  }
});
test('wolves move like sheep: speed gives nothing away on the first night', () => {
  let w = 0, s = 0, n = 0;
  for (let seed = 1; seed < 12; seed++) { const g = start({ seed }); far(g); for (let i = 0; i < 1200; i++) { step(g, {}); if (i % 30) continue; const m = (l) => l.reduce((t, a) => t + Math.hypot(a.vx, a.vy), 0) / l.length; w += m(g.animals.filter((a) => a.kind === 'wolf')); s += m(g.animals.filter((a) => a.kind !== 'wolf')); n++; } }
  assert.ok(Math.abs(w / n - s / n) < 6, `${w / n} against ${s / n}`);
});
test('moonlight, lantern, lamp and lightning', () => {
  const g = start({ night: 3 }); g.moon = 0; g.patches = []; assert.equal(lightAt(g, g.lantern.x, g.lantern.y), 0);
  g.dog.x = g.lantern.x; g.dog.y = g.lantern.y; step(g, {}); assert.ok(lightAt(g, g.lantern.x + 50, g.lantern.y) > 0.9);
  const b = start({ night: 2, dog: 'bruno' }); step(b, { act: true }); assert.ok(b.lamp > 0);
  const st = start({ night: 8 }); let max = 0; for (let i = 0; i < 300; i++) { step(st, {}); max = Math.max(max, st.moon); } assert.equal(max, 1);
});
test('dog skills: bark shoves, bell marks, whistle stops, each with a pause', () => {
  const n = start({ dog: 'nell' }); n.dog.x = n.animals[0].x + 60; n.dog.y = n.animals[0].y; step(n, { act: true }); assert.notEqual(n.bell, null);
  const j = start({ dog: 'jack' }); step(j, { act: true }); run(j, 0.5); assert.ok(j.animals.every((a) => Math.hypot(a.vx, a.vy) < 12)); j.events = []; step(j, { act: true }); assert.ok(types(j).includes('notready'));
  const f = start(); const a = f.animals[0]; f.dog.x = a.x - 80; f.dog.y = a.y; const x = a.x; step(f, { act: true }); run(f, 0.4); assert.ok(a.x > x + 40);
});
test('hidden wolf: bites in the dark, the sheep vanishes later, the first catch is forgiven', () => {
  const g = start({ mode: 'duel' }); g.biteCool = 0; g.patches = []; far(g); const w = g.animals.find((a) => a.me), s = g.animals.find((a) => !a.me);
  s.x = w.x + 60; s.y = w.y; g.events = []; assert.ok(biteTarget(g)); step(g, { bite: true }); assert.ok(types(g).includes('bite')); assert.equal(g.stolen, 0);
  run(g, 1.6); assert.equal(g.stolen, 1);
  put(g, w, 'pit'); step(g, {}); assert.equal(g.phase, 'slip', 'first catch'); run(g, 3); assert.equal(g.phase, 'play'); assert.equal(w.state, 'free');
  put(g, w, 'pit'); step(g, {}); assert.equal(g.result.why, 'caught');
});
test('hidden wolf: no bite in the light, wolf in the fold is a feast', () => {
  const g = start({ mode: 'duel' }), w = g.animals.find((a) => a.me); w.light = 1; g.biteCool = 0; g.events = []; step(g, { bite: true }); assert.equal(g.events[0].why, 'light');
  put(g, w, 'fold'); step(g, {}); assert.equal(g.stolen, FEAST); assert.equal(g.phase, 'done');
});
test('turning the device changes the meadow for the next night', () => { const g = start({ night: 2 }); setLayout(g, 'tall'); for (const a of g.animals) if (a.kind === 'wolf') put(g, a, 'pit'); step(g, {}); run(g, 3); assert.equal(g.layout, 'tall'); assert.ok(g.H > g.W); });
test('every night of the story brings one new thing, later ones mix', () => {
  const news = Array.from({ length: LAST_STORY_NIGHT }, (_, i) => nightConfig(i + 1, Math.random).news); assert.equal(new Set(news).size, LAST_STORY_NIGHT);
  const c = nightConfig(16, () => 0.4); assert.equal(new Set(c.mods).size, c.mods.length); assert.ok(c.mods.length >= 4);
});
test('goals, dogs and the daily night', () => {
  assert.deepEqual(newlyDone({ wolves: 1 }, []), ['wolf']); assert.deepEqual(newlyDone({ wolves: 1 }, ['wolf']), []); assert.equal(nearest({ score: 3900 }, []), 'score'); assert.equal(nearest({}, GOALS), null);
  assert.deepEqual(dogsFor(0), ['fly']); assert.equal(dogsFor(10).length, 4);
  assert.equal(dailyKey(new Date(2026, 11, 4)), '2026-12-04'); assert.deepEqual(dailySetup('2026-12-04'), dailySetup('2026-12-04')); assert.notEqual(dailySetup('2026-12-04').seed, dailySetup('2026-12-05').seed);
});
test('the dog runs to the pointer and stops there without swinging back or turning round', () => {
  const g = start(); for (const a of g.animals) a.state = 'fold'; g.dog.x = 300; g.dog.y = 500; let max = 0;
  for (let i = 0; i < 150; i++) { step(g, { target: { x: 700, y: 500 } }); max = Math.max(max, g.dog.x); assert.equal(g.dog.face, 1); }
  assert.ok(max < 704, String(max)); assert.ok(Math.abs(g.dog.x - 700) < 4);
});

test('nobody ends up in the pit unless the dog drives them', () => {
  const g = start({ night: 2 }), s = g.animals.find((a) => a.kind === 'sheep'), p = g.pens.pit; far(g); g.dog.x = 60; g.dog.y = 60;
  for (let i = 0; i < 300 && g.phase === 'play'; i++) { s.x = p.x + p.nx * 4; s.y = p.y; s.vx = -p.nx * 200; step(g, {}); assert.equal(s.state, 'free'); }
});
test('gifts: two on offer before night 3, the chosen one counts, the night waits for the choice', () => {
  const g = start({ night: 2 }); put(g, g.animals.find((a) => a.kind === 'wolf'), 'pit'); step(g, {}); run(g, 3);
  assert.equal(g.night, 3); assert.equal(g.offer.length, 2); assert.ok(g.offer.every((k) => GIFTS.includes(k)));
  run(g, 5, { skip: true }); assert.equal(g.phase, 'card'); const k = g.offer[1]; takeGift(g, 'nothing'); assert.ok(g.offer); takeGift(g, k); assert.deepEqual(g.gifts, [k]); startPlay(g); assert.equal(g.phase, 'play');
});
test('the goose throws the first wolf of a night out of the fold, the second one costs a life', () => {
  const g = start({ night: 4 }); g.gifts.push('goose'); g.goose = { ready: true, t: 0 }; const w = g.animals.filter((a) => a.kind === 'wolf');
  put(g, w[0], 'fold'); step(g, {}); assert.equal(g.hearts, 3); assert.equal(w[0].state, 'free'); assert.deepEqual(g.fold, []);
  put(g, w[1], 'fold'); step(g, {}); assert.equal(g.hearts, 2);
});
test('every gift changes the night it is taken for', () => {
  for (const k of GIFTS) { const g = createGame({ seed: 4, night: 2 }); g.offer = [k]; takeGift(g, k); startPlay(g); run(g, 4);
    if (k === 'leader') assert.equal(g.animals[g.leader].kind, 'sheep'); if (k === 'post') assert.ok(g.lantern); if (k === 'flies') assert.ok(g.patches.some((p) => p.flies)); if (k === 'rested') { step(g, { act: true }); assert.ok(g.dog.cool < 1.6); } }
});
test('nights 11 to 14 each turn the rules round, and later nights are always led by something', () => {
  assert.deepEqual([11, 12, 13, 14].map((n) => nightConfig(n, Math.random).news), GUESTS);
  for (let n = 11; n < 60; n++) { const c = nightConfig(n, Math.random); assert.ok(c.mods.includes(c.news)); assert.equal(new Set(c.mods).size, c.mods.length); assert.ok(c.time >= 40); if (c.news === 'pack') { assert.ok(c.wolves > c.sheep); assert.ok(!c.mods.includes('hungry')); } }
});
test('latecomers arrive during the night and must be dealt with before it ends', () => {
  const g = start({ night: 14 }), late = g.animals.filter((a) => a.state === 'late'); assert.equal(late.length, 3);
  for (const w of g.animals) if (w.kind === 'wolf' && w.state === 'free' && !w.alpha) put(g, w, 'pit'); step(g, {}); assert.equal(g.phase, 'play', 'one is still in the wood');
  g.dog.x = 60; g.nightT = 13; step(g, {}); assert.ok(late.every((a) => a.state === 'free')); assert.ok(types(g).includes('late'));
});
test('new moon: light only round the dog', () => { const g = start({ night: 13 }); g.moon = 0; if (g.lantern) g.lantern.on = 0; g.patches = []; assert.ok(lightAt(g, g.dog.x + 60, g.dog.y) > 0.9); assert.equal(lightAt(g, g.dog.x > 600 ? 40 : 1100, g.dog.y), 0); });
test('duel: same moonlight in both rounds, but not the same wolf every time', () => {
  let same = 0; for (let seed = 1; seed < 30; seed++) { const [a, b] = [1, 2].map((round) => createGame({ seed, mode: 'duel', round })); assert.deepEqual(a.patches, b.patches); same += a.animals.find((o) => o.me).id === b.animals.find((o) => o.me).id; }
  assert.ok(same < 12, String(same));
});
test('duel: the dog sleeps first, bites come faster before dawn, and beating the target ends it', () => {
  const g = start({ mode: 'duel', round: 2, target: 0 }), x = g.dog.x; run(g, HOLD - 0.5, { dir: { x: 1, y: 0 } }); assert.equal(g.dog.x, x); run(g, 1.5, { dir: { x: -1, y: 0 } }); assert.ok(g.dog.x < x - 50);
  const w = g.animals.find((a) => a.me), s = g.animals.find((a) => !a.me); g.patches = []; far(g); g.nightT = g.cfg.time - LAST_HUNGER + 1; w.x = 500; w.y = 300; s.x = 560; s.y = 300; w.light = 0; step(g, { bite: true }); assert.ok(g.biteCool <= 3.5 && g.biteCool > 2);
  run(g, 1.6); assert.equal(g.result.why, 'beaten');
});
