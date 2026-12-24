import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STRINGS, OWN, tr, setLang, num } from '../public/js/strings.js';
import { WORDS } from '../public/js/series.js';
import { GIFTS } from '../public/js/sim.js';
import { GOALS, DOG_NEEDS, RANK_NIGHTS } from '../public/js/goals.js';
import { nightConfig } from '../public/js/nights.js';

const { en, de } = STRINGS;
test('both languages have the same keys, none empty', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  for (const l of [en, de]) for (const [k, v] of Object.entries(l)) assert.ok(v.trim(), k);
});
test('own words do not replace the shared ones', () => { for (const k of Object.keys(OWN.en)) assert.ok(!(k in WORDS.en), k); });
test('placeholders match', () => {
  const p = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const k of Object.keys(en)) assert.equal(p(de[k]), p(en[k]), k);
});
test('German uses real umlauts and informal address', () => {
  for (const [k, v] of Object.entries(de)) { assert.doesNotMatch(v, /\b(fuer|ueber|koenn|moecht|zurueck|naechst|Woelfe)/i, k); assert.doesNotMatch(v, /\b(Ihnen|Ihre?)\b/, k); }
});
test('every key used in the code exists, and every key is used', () => {
  const dir = new URL('../public/js/', import.meta.url);
  const src = readdirSync(dir).filter((f) => f !== 'strings.js').map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  for (const m of src.matchAll(/\btr\('(\w+)'(?!\s*\+)/g)) assert.ok(m[1] in en, m[1]);
  const prefixes = [...src.matchAll(/'(\w+_|help|keys|player)' \+/g)].map((m) => m[1]);
  for (const k of Object.keys(OWN.en)) assert.ok(src.includes(`'${k}'`) || prefixes.some((p) => k.startsWith(p)), `unused text: ${k}`);
});
test('goals, dogs, nights and end reasons all have words', () => {
  for (const g of GOALS) assert.ok(en['goal_' + g], g);
  for (const d of Object.keys(DOG_NEEDS)) for (const p of ['dog_', 'dogText_', 'act_']) assert.ok(en[p + d]);
  for (let n = 1; n < 40; n++) { const c = nightConfig(n, Math.random); assert.ok(en['newsText_' + c.news]); for (const m of c.mods) if (n > 10 && m !== 'hungry' && m !== c.news) assert.ok(en['mod_' + m], m); }
  for (const w of ['fold', 'pit', 'eaten', 'dawn']) assert.ok(en['over_' + w]);
  for (const k of GIFTS) assert.ok(en['gift_' + k] && en['giftText_' + k]); for (let i = 1; i <= RANK_NIGHTS.length; i++) assert.ok(en['rank_' + i]);
  for (const w of ['caught', 'dawn', 'empty', 'feast', 'beaten']) assert.ok(en['done_' + w]);
});
test('numbers follow the language', () => {
  setLang('de'); assert.equal(num(4000), '4.000'); assert.equal(tr('night', { n: 3 }), 'Nacht 3'); setLang('en'); assert.equal(num(4000), '4,000');
});
