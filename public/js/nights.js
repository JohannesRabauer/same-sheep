// What each night brings. One new thing per night, then mixtures without end.
export const LAST_STORY_NIGHT = 10;

// mods: hungry, lantern, rams, fog, lambs, copycat, storm, swap, alpha, and the guests below
const STORY = [
  { sheep: 4, wolves: 1, patches: 3, radius: 155, time: 60, reveal: 3.6, mingle: 0, mods: [], news: 'first' },
  { sheep: 6, wolves: 1, patches: 3, radius: 145, time: 55, reveal: 2.8, mingle: 1.2, mods: ['hungry'], news: 'hungry' },
  { sheep: 6, wolves: 2, patches: 2, radius: 135, time: 60, reveal: 2.6, mingle: 1.8, mods: ['hungry', 'lantern'], news: 'lantern' },
  { sheep: 7, wolves: 2, patches: 3, radius: 135, time: 60, reveal: 2.6, mingle: 2, mods: ['hungry', 'rams'], news: 'rams' },
  { sheep: 7, wolves: 2, patches: 3, radius: 140, time: 60, reveal: 2.4, mingle: 2.2, mods: ['hungry', 'fog', 'lantern'], news: 'fog' },
  { sheep: 7, wolves: 3, patches: 3, radius: 135, time: 62, reveal: 2.4, mingle: 2.2, mods: ['hungry', 'lambs'], news: 'lambs' },
  { sheep: 8, wolves: 3, patches: 3, radius: 135, time: 62, reveal: 2.2, mingle: 2.4, mods: ['hungry', 'copycat', 'lantern'], news: 'copycat' },
  { sheep: 8, wolves: 3, patches: 1, radius: 125, time: 64, reveal: 0, mingle: 0, mods: ['hungry', 'storm'], news: 'storm' },
  { sheep: 8, wolves: 3, patches: 3, radius: 130, time: 60, reveal: 2.2, mingle: 2.4, mods: ['hungry', 'swap', 'rams'], news: 'swap' },
  { sheep: 9, wolves: 4, patches: 3, radius: 130, time: 70, reveal: 2.6, mingle: 2.4, mods: ['hungry', 'alpha', 'lantern', 'rams'], news: 'alpha' },
];

const MIX = ['lantern', 'rams', 'fog', 'lambs', 'copycat', 'storm', 'swap', 'alpha'];
/** Nights that turn the rules round. They lead every night after the tenth, and one of them is the motto of each daily run. */
export const GUESTS = ['pack', 'wind', 'newmoon', 'late'];
const LEADS = [...GUESTS, 'storm', 'swap', 'alpha', 'copycat'];
const CLASH = { newmoon: ['storm', 'fog', 'lantern'], storm: ['newmoon'], pack: ['alpha', 'lambs', 'storm', 'hungry'], late: ['alpha'] }; // what would be unreadable or unfair together; in a pack nobody bites

function lead(cfg, mod) {
  cfg.mods = [...cfg.mods.filter((m) => !(CLASH[mod] || []).includes(m)), mod];
  if (mod === 'pack') { const all = Math.min(12, cfg.sheep + cfg.wolves); cfg.sheep = 3; cfg.wolves = Math.max(4, all - 4); cfg.time += 14; }
  if (mod === 'newmoon') { cfg.patches = 0; cfg.time += 12; }
  if (mod === 'late') { cfg.sheep = Math.min(10, cfg.sheep + 1); cfg.time += 10; }
  return cfg;
}

export function nightConfig(n, rng, motto = null) {
  if (n <= STORY.length) {
    const c = { ...STORY[n - 1], night: n };
    return motto && n > 1 && c.news !== 'storm' ? { ...lead(c, motto), news: n === 2 ? motto : c.news } : c;
  }
  const deep = n - STORY.length;
  const first = deep <= GUESTS.length ? GUESTS[deep - 1] : LEADS[(deep * 3 + Math.floor(rng() * 3)) % LEADS.length];
  const pool = MIX.filter((m) => m !== first && !(CLASH[first] || []).includes(m));
  const mods = ['hungry'];
  const count = Math.min(3, 1 + Math.floor(deep / 3));
  while (mods.length < count + 1) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (!mods.some((o) => (CLASH[o] || []).includes(m) || (CLASH[m] || []).includes(o))) mods.push(m);
  }
  const storm = mods.includes('storm') || first === 'storm';
  return lead({
    night: n,
    sheep: Math.min(11, 8 + Math.floor(deep / 2)),
    wolves: Math.min(6, 3 + Math.ceil(deep / 2)),
    patches: storm ? 1 : deep > 4 ? 2 : 3,
    radius: Math.max(95, 130 - deep * 4),
    time: Math.max(42, 64 - deep * 2),
    reveal: storm ? 0 : Math.max(1.3, 2.2 - deep * 0.1),
    mingle: storm ? 0 : 2.6,
    mods, news: first,
  }, first);
}
