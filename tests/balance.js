import assert from 'node:assert/strict';
import { playSolo, median } from './bots.js';
export function checkSolo(layout, runs = 12) {
  const m = {};
  for (const b of ['idle', 'sweep', 'novice', 'strong']) {
    const r = Array.from({ length: runs }, (_, i) => playSolo(b, i * 53 + 3, { layout, endless: true }));
    m[b] = { time: median(r.map((x) => x.time)), score: median(r.map((x) => x.score)), night: median(r.map((x) => x.night)) };
    assert.ok(r.every((x) => x.g.phase === 'over'), `${b} never lasts forever`);
  }
  assert.ok(m.novice.time > 30 && m.novice.time < 150, `novice ${m.novice.time}`);
  assert.ok(m.strong.score > m.novice.score * 3, `strong ${m.strong.score}, novice ${m.novice.score}`);
  assert.ok(m.idle.score < 50); assert.ok(m.sweep.score < m.novice.score, 'driving everything into the fold blindly does not pay');
}
