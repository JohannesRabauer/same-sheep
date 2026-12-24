// All rules. No DOM, no clock, no Math.random: same seed + same input = same night.
import { nightConfig, LAST_STORY_NIGHT } from './nights.js';

export const STEP = 1 / 60;
export const MAX_HEARTS = 3;
export const DOGS = {
  fly: { cooldown: 3 },      // bark: a hard shove all round
  bruno: { cooldown: 8 },    // lamp on the collar: light around the dog
  nell: { cooldown: 5 },     // nose: hangs a bell on the nearest animal
  jack: { cooldown: 8 },     // whistle: everyone stands still
};
export const DUEL_TIME = 70;
export const DUEL_SHEEP = 9;
export const FEAST = 3;      // what a wolf in the fold is worth between two players
export const WOLF_LIVES = 2; // a hidden player may slip away once
export const HUNT_FEAST = 2; // and against the computer
export const HOLD = 4;       // the dog still sleeps while the hidden player finds out who they are
export const LAST_HUNGER = 20; // seconds before dawn in which a hidden wolf may bite twice as often
/** Chosen between nights. Each one changes how you play, none is a bigger number. */
export const GIFTS = ['goose', 'leader', 'post', 'flies', 'wool', 'rested'];
export const giftNight = (n) => n % 3 === 0; // the card before nights 3, 6, 9 ... offers two

const LAYOUTS = { wide: { W: 1200, H: 680 }, tall: { W: 700, H: 1100 } };
const driven = (g) => (g.mode === 'solo' ? 0.25 : 0.12); // how close the dog must be for an animal to jump into the pit
const PEN_DEPTH = 120, PEN_HALF = 84, WING = 58;
const CREEP_R = 122, RUN_R = 200, DOG_SPEED = 440; // a creeping dog moves one animal, a running dog moves the flock
export const GLOW = 185;     // light round the dog in a new-moon night
const REACH = 66;            // a wolf this close can bite

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hyp = (x, y) => Math.sqrt(x * x + y * y); // far faster than Math.hypot

function makePens(layout, swap) {
  const { W, H } = LAYOUTS[layout];
  const near = layout === 'wide'
    ? { x: PEN_DEPTH, y: H / 2, nx: 1, ny: 0 } : { x: W / 2, y: PEN_DEPTH, nx: 0, ny: 1 };
  const far = layout === 'wide'
    ? { x: W - PEN_DEPTH, y: H / 2, nx: -1, ny: 0 } : { x: W / 2, y: H - PEN_DEPTH, nx: 0, ny: -1 };
  for (const p of [near, far]) { p.half = PEN_HALF; p.depth = PEN_DEPTH; }
  return swap ? { fold: far, pit: near } : { fold: near, pit: far };
}

function penWalls(p) {
  const tx = -p.ny, ty = p.nx, out = [];
  for (const s of [-1, 1]) {
    const cx = p.x + tx * s * p.half, cy = p.y + ty * s * p.half;
    out.push([cx - p.nx * p.depth, cy - p.ny * p.depth, cx, cy]);
    out.push([cx, cy, cx + p.nx * WING + tx * s * WING * 0.7, cy + p.ny * WING + ty * s * WING * 0.7]);
  }
  return out;
}

/** mode: 'solo' | 'duel' (second player is the wolf) | 'hunt' (you are the wolf, computer herds) */
export function createGame({ seed = 1, layout = 'wide', mode = 'solo', dog = 'fly', night = 1, round = 1, motto = null, target = null, checkpoint = false } = {}) {
  const g = {
    seed, layout, mode, dogKind: dog, ...LAYOUTS[layout],
    rng: makeRng(seed), t: 0, events: [],
    hearts: MAX_HEARTS, score: 0, streak: 0, bestStreak: 0, won: false,
    night: night - 1, startNight: night, round, motto, target, checkpoint, gifts: [], offer: null, sorted: 0, wrongs: 0,
    stats: { wolves: 0, sheep: 0, perfect: 0, saves: 0, hot: 0, longMemory: 0, lampWolves: 0, trio: 0, acts: 0, lost: 0, packNights: 0 },
    stolen: 0, nightStolen: 0, lives: WOLF_LIVES, result: null, lost: null,
    phase: 'card', phaseT: 0,
  };
  nextNight(g);
  if (mode === 'solo' && night === 1) startPlay(g); // no reading first: straight in
  return g;
}

function duelConfig(g) {
  const hard = g.mode === 'hunt' ? g.night : 1;
  return {
    night: g.night, sheep: DUEL_SHEEP, wolves: 1, patches: hard > 3 ? 3 : 2, radius: 104 + Math.min(4, hard) * 4,
    time: DUEL_TIME, reveal: 0, mingle: 1.5, mods: ['duel'], news: g.mode,
  };
}

/** The device was turned: the next night uses the other shape of meadow. */
export function setLayout(g, layout) { g.nextLayout = layout; }

function nextNight(g) {
  if (g.nextLayout) { g.layout = g.nextLayout; Object.assign(g, LAYOUTS[g.layout]); g.nextLayout = null; }
  g.night++; g.lives = WOLF_LIVES;
  const rng = makeRng((g.seed ^ Math.imul(g.night, 0x9e3779b1)) + g.round * 7919);
  g.rng = rng;
  const cfg = g.cfg = g.mode === 'solo' ? nightConfig(g.night, rng, g.motto) : duelConfig(g);
  const has = (m) => cfg.mods.includes(m);
  g.mods = cfg.mods;
  g.pens = makePens(g.layout, has('swap'));
  g.walls = [...penWalls(g.pens.fold), ...penWalls(g.pens.pit)];
  g.phase = 'card'; g.phaseT = 0; g.nightT = 0; g.last = false; g.mistakes = 0; g.nightStolen = 0;
  g.moon = 0; g.flash = 0; g.flashAge = 9; g.replay = null; g.freeze = 0; g.panic = 0;
  g.starAt = g.mode === 'solo' && g.night > 1 && !has('storm') ? 14 + rng() * 14 : Infinity;
  g.boltAt = has('storm') ? 1.2 : Infinity;
  g.lantern = has('lantern') ? makeLantern(g, rng) : gift(g, 'post') ? makeLantern(g) : null;
  if (g.lantern) g.lantern.long = has('lantern') && gift(g, 'post') ? 14 : 7;
  g.goose = gift(g, 'goose') ? { ready: true, t: 0 } : null; g.gustAt = has('wind') ? 6 : Infinity; g.gust = 0; g.lateAt = has('late') ? 13 : Infinity;
  g.hold = g.mode === 'solo' ? 0 : HOLD; g.biteCool = g.biteWait = g.hold;
  g.offer = g.mode === 'solo' && (g.night === g.startNight ? g.checkpoint : giftNight(g.night)) ? offerGifts(g) : null;
  g.fold = []; g.pit = []; g.recentFold = [];

  // Drifting holes in the clouds: each is three overlapping circles.
  const sky = g.mode === 'duel' ? makeRng(g.seed ^ 0x5bd1e995) : rng; // both rounds of a duel get the same moonlight
  const wind = sky() * Math.PI * 2, W = g.W, H = g.H;
  g.wind = { x: Math.cos(wind), y: Math.sin(wind) * 0.7 };
  g.patches = [];
  for (let i = 0; i < cfg.patches; i++) {
    const f = (i + 0.5) / cfg.patches;
    const along = g.layout === 'wide' ? { x: W * (0.12 + 0.76 * f), y: H * (0.22 + 0.56 * sky()) }
      : { x: W * (0.22 + 0.56 * sky()), y: H * (0.12 + 0.76 * f) };
    const turn = sky() * 6.28;
    g.patches.push({
      ...along, r: cfg.radius * (0.9 + sky() * 0.2), speed: 20 + sky() * 14, wob: sky() * 6.28,
      lobes: [0, 1, 2].map((k) => ({ a: turn + k * 2.1, d: 0.42, s: 0.72 + sky() * 0.16 })),
    });
  }
  if (gift(g, 'flies')) g.patches.push({ x: W / 2, y: H / 2, r: 84, speed: 0, wob: 0, flies: true, lobes: [{ a: 0, d: 0, s: 1 }] });
  g.fogs = [];
  if (has('fog')) {
    for (let i = 0; i < 3; i++) g.fogs.push({ x: rng() * W, y: rng() * H, r: 175 + rng() * 45, vx: -g.wind.x * 26 + (rng() - 0.5) * 16, vy: -g.wind.y * 26 + (rng() - 0.5) * 16 });
  }

  spawnFlock(g, has);
  const away = g.pens.pit;
  const first = g.mode === 'solo' && g.night === 1, wide = g.layout === 'wide'; // night 1: at the edge of the meadow, not in the way
  g.dog = { x: first && wide ? W * 0.52 : first ? W * 0.12 : lerp(W / 2, away.x, 0.62), y: first && wide ? H * 0.14 : first ? H * 0.52 : lerp(H / 2, away.y, 0.62), vx: 0, vy: 0, face: 1, still: 0, push: 0, cool: 0, act: 0, run: 0 };
  g.bell = null; g.lamp = 0;
}
const lerp = (a, b, t) => a + (b - a) * t;
export const gift = (g, k) => g.gifts.includes(k);
function offerGifts(g) {
  const left = GIFTS.filter((k) => !g.gifts.includes(k)), out = [], rng = makeRng(g.seed + g.night * 101); // own dice: the flock stays the same for everybody
  while (out.length < 2 && left.length) out.push(left.splice(Math.floor(rng() * left.length), 1)[0]);
  return out.length ? out : null;
}
/** Takes one of the offered gifts; it already counts for the night on the card. */
export function takeGift(g, k) {
  if (g.phase !== 'card' || !g.offer?.includes(k)) return;
  g.offer = null; g.gifts.push(k);
  if (k === 'goose') g.goose = { ready: true, t: 0 };
  if (k === 'leader') chooseLeader(g);
  if (k === 'post') { if (g.lantern) g.lantern.long = 14; else { g.lantern = makeLantern(g); g.lantern.long = 7; } }
  if (k === 'flies') g.patches.push({ x: g.W / 2, y: g.H / 2, r: 84, speed: 0, wob: 0, flies: true, lobes: [{ a: 0, d: 0, s: 1 }] });
}
function chooseLeader(g) { const s = g.animals.find((a) => a.kind === 'sheep' && !a.lamb && a.state === 'free'); g.leader = s ? s.id : null; }

function makeLantern(g, rng = makeRng(g.seed + g.night)) {
  const s = rng() < 0.5 ? -1 : 1;
  const x = g.layout === 'wide' ? g.W / 2 : g.W / 2 + s * 190;
  const y = g.layout === 'wide' ? g.H / 2 + s * 170 : g.H / 2;
  return { x, y, r: 150, on: 0, cool: 0, long: 7 };
}

function spawnFlock(g, has) {
  const { rng, cfg } = g, list = [];
  const total = cfg.sheep + cfg.wolves;
  const lean = g.mode === 'solo' && g.night === 1 ? 0.36 : 0.12;
  const cx = lerp(g.W / 2, g.pens.fold.x, lean), cy = lerp(g.H / 2, g.pens.fold.y, lean);
  const spread = 96 + total * 9;
  for (let i = 0; i < total; i++) {
    let x, y, tries = 0;
    do {
      const a = rng() * 6.283, d = Math.sqrt(rng()) * (spread + tries);
      x = cx + Math.cos(a) * d; y = cy + Math.sin(a) * d * 0.85; tries += 1;
    } while (list.some((o) => hyp(o.x - x, (o.y - y) * 1.2) < 76) && tries < 160);
    list.push({
      id: i, kind: 'sheep', lamb: false, copy: false, alpha: false,
      x, y, vx: 0, vy: 0, face: rng() < 0.5 ? -1 : 1, fear: 0, state: 'free',
      wt: rng() * 2, wx: 0, wy: 0, hunger: 5 + rng() * 5, bite: 0, prey: -1, alarm: 0,
      light: 0, litFor: 0, seenAt: -99, seenLamp: false, track: [], step: rng() * 6, shove: 0, sx: 0, sy: 0,
      me: false, nudge: 0, vanish: 0, near: 1,
    });
  }
  // Shuffle who is what, so position in the list says nothing.
  const order = list.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const wolves = order.slice(0, cfg.wolves).map((i) => list[i]);
  const sheep = order.slice(cfg.wolves).map((i) => list[i]);
  wolves.forEach((w, i) => {
    w.kind = 'wolf';
    if (has('copycat') && i === 0) w.copy = true;
    if (has('alpha') && i === wolves.length - 1) w.alpha = true;
    if (g.mode !== 'solo') w.me = true;
  });
  if (g.mode === 'solo' && g.night === 1) { // the very first wolf stands apart, on the side of the pit: an early success
    const w = wolves[0], p = g.pens.pit;
    w.x = lerp(g.W / 2, p.x, 0.36) + p.ny * 90; w.y = lerp(g.H / 2, p.y, 0.36) - p.nx * p.nx * 70;
  }
  if (has('rams')) sheep.slice(0, 2).forEach((s) => { s.kind = 'ram'; });
  if (has('lambs')) sheep.slice(-2).forEach((s) => { s.lamb = true; });
  g.animals = list;
  if (has('late')) { // the last of the flock are still in the wood: one wolf and two others
    const tail = [wolves[wolves.length - 1], ...sheep.filter((o) => !o.lamb).slice(-2)];
    for (const o of tail) o.state = 'late';
  }
  g.leader = null; if (gift(g, 'leader')) chooseLeader(g);
}

export function startPlay(g) {
  if (g.phase !== 'card') return;
  if (g.offer) takeGift(g, g.offer[0]); // nobody chose: the first one comes along
  g.phase = 'play'; g.phaseT = 0;
  g.moon = g.cfg.reveal > 0 ? 1 : 0;
  emit(g, 'night', { night: g.night });
}

const emit = (g, type, data) => g.events.push({ type, ...data });

/** How much moonlight falls on a spot, 0 to 1. */
export function lightAt(g, x, y) {
  let l = 0;
  for (const p of g.patches) {
    if (hyp(p.x - x, p.y - y) > p.r * 1.2) continue;
    for (const c of p.lobes) {
      const r = p.r * c.s, d = hyp(p.x + Math.cos(c.a) * p.r * c.d - x, p.y + Math.sin(c.a) * p.r * c.d - y);
      l = Math.max(l, 1 - smooth(r * 0.82, r, d));
    }
  }
  for (const f of g.fogs) l *= smooth(f.r * 0.6, f.r, hyp(f.x - x, f.y - y));
  if (g.lantern && g.lantern.on > 0) l = Math.max(l, 1 - smooth(g.lantern.r * 0.82, g.lantern.r, hyp(g.lantern.x - x, g.lantern.y - y)));
  if (g.lamp > 0) l = Math.max(l, 1 - smooth(180, 215, hyp(g.dog.x - x, g.dog.y - y)));
  if (g.mods.includes('newmoon')) l = Math.max(l, 1 - smooth(GLOW * 0.84, GLOW, hyp(g.dog.x - x, g.dog.y - y)));
  return Math.max(l, g.moon);
}

/**
 * input: { target: {x,y}|null, dir: {x,y}|null, act: bool (edge), skip: bool (edge),
 *          wolf: {x,y} (-1..1), bite: bool (edge) }
 */
export function step(g, input = {}) {
  g.t += STEP; g.phaseT += STEP;
  switch (g.phase) {
    case 'card':
      if (g.phaseT > 0.35 && !g.offer && (input.skip || input.act)) startPlay(g); // cards wait until you have read them
      return;
    case 'replay':
      if ((g.phaseT > 0.5 && (input.skip || input.act)) || g.phaseT > 3) endReplay(g);
      return;
    case 'clear':
      moveSky(g); g.moon = Math.min(1, g.moon + STEP * 2);
      stepHome(g);
      if (g.phaseT > 2.1) endNight(g);
      return;
    case 'dawn':
      moveSky(g); g.moon = Math.min(1, g.moon + STEP * 1.6);
      stepDawn(g);
      return;
    case 'slip':
      moveSky(g); if (g.phaseT > 1.1 && !g.dealt) deal(g);
      if (g.phaseT > 2.4) { g.phase = 'play'; g.panic = 0.5; }
      return;
    case 'play': break;
    default: return; // won, over, done: nothing moves until the caller acts
  }
  g.nightT += STEP;
  if (g.mode === 'duel' && !g.last && g.cfg.time - g.nightT < LAST_HUNGER) { g.last = true; emit(g, 'hunger'); }
  moveSky(g); stepMoon(g); stepDog(g, input); stepAnimals(g, input);
  if (g.mode === 'solo') stepHunger(g); else stepPlayerWolf(g, input);
  stepSeen(g); capture(g);
  if (g.phase === 'play' && g.nightT >= g.cfg.time) startDawn(g);
}

function moveSky(g) {
  const { W, H } = g;
  const race = g.gust > 0 ? 5 : 1;
  for (const p of g.patches) {
    if (p.flies) { p.wob += STEP * 0.35; p.x = W / 2 + Math.cos(p.wob) * W * 0.24; p.y = H / 2 + Math.sin(p.wob * 1.7) * H * 0.26; continue; }
    p.wob += STEP * 0.4;
    p.x += (g.wind.x * p.speed * race + Math.sin(p.wob) * 9) * STEP;
    p.y += (g.wind.y * p.speed * race + Math.cos(p.wob * 0.8) * 9) * STEP;
    const m = p.r * 0.55;
    if (p.x < -m) p.x = W + m; else if (p.x > W + m) p.x = -m;
    if (p.y < -m) p.y = H + m; else if (p.y > H + m) p.y = -m;
  }
  for (const f of g.fogs) {
    f.x += f.vx * STEP; f.y += f.vy * STEP;
    const m = f.r * 0.7;
    if (f.x < -m) f.x = W + m; else if (f.x > W + m) f.x = -m;
    if (f.y < -m) f.y = H + m; else if (f.y > H + m) f.y = -m;
  }
}

function stepMoon(g) {
  const reveal = g.nightT < g.cfg.reveal;
  g.flashAge += STEP;
  if (g.nightT >= g.starAt) { g.starAt = Infinity; g.flash = 1.5; g.flashAge = -0.9; emit(g, 'star'); }
  if (g.nightT >= g.boltAt) { g.boltAt = g.nightT + 7 + g.rng() * 3; g.flash = 1.25; g.flashAge = -0.7; emit(g, 'storm'); }
  g.gust = Math.max(0, g.gust - STEP);
  if (g.nightT >= g.gustAt) { g.gustAt = g.nightT + 9 + g.rng() * 3; g.gust = 2.2; emit(g, 'gust'); }
  if (g.nightT >= g.lateAt) arrive(g);
  if (g.goose) g.goose.t = Math.max(0, g.goose.t - STEP);
  const lit = reveal || (g.flashAge >= 0 && g.flashAge < g.flash);
  g.moon = clamp(g.moon + (lit ? 5 : -1.9) * STEP, 0, 1);
  if (g.lantern) {
    const l = g.lantern;
    l.on = Math.max(0, l.on - STEP);
    if (l.on <= 0) l.cool = Math.max(0, l.cool - STEP);
    if (l.on <= 0 && l.cool <= 0 && hyp(l.x - g.dog.x, l.y - g.dog.y) < 62) { l.on = l.long; l.cool = 7; emit(g, 'lantern', { x: l.x, y: l.y }); }
  }
  g.lamp = Math.max(0, g.lamp - STEP);
  g.freeze = Math.max(0, g.freeze - STEP);
  g.panic = Math.max(0, g.panic - STEP);
}

/** Latecomers trot out of the wood and look just like all the others. */
function arrive(g) {
  g.lateAt = Infinity;
  const late = g.animals.filter((a) => a.state === 'late'), side = g.rng() < 0.5 ? 0 : 1, wide = g.layout === 'wide';
  late.forEach((a, i) => {
    const off = (i - (late.length - 1) / 2) * 78;
    a.x = wide ? g.W / 2 + off : side ? g.W - 50 : 50; a.y = wide ? (side ? g.H - 40 : 60) : g.H / 2 + off;
    a.px = a.x; a.py = a.y; a.state = 'free'; a.seenAt = -99; a.track.length = 0;
    a.shove = 0.9; a.sx = wide ? 0 : side ? -170 : 170; a.sy = wide ? (side ? -170 : 170) : 0;
  });
  if (late.length) emit(g, 'late', { x: late[0].x, y: late[0].y });
}
const wolvesOut = (g) => g.animals.some((o) => (o.state === 'free' || o.state === 'late') && o.kind === 'wolf');

function stepDog(g, input) {
  const d = g.dog;
  if (g.hold > 0) { g.hold -= STEP; input = {}; if (g.hold <= 0) emit(g, 'awake', { x: d.x, y: d.y }); }
  let vx = 0, vy = 0;
  if (input.dir && (input.dir.x || input.dir.y)) {
    const m = Math.max(1, hyp(input.dir.x, input.dir.y));
    vx = input.dir.x / m * DOG_SPEED; vy = input.dir.y / m * DOG_SPEED;
  } else if (input.target) {
    const dx = input.target.x - d.x, dy = input.target.y - d.y, m = hyp(dx, dy);
    if (m > 3) { const s = Math.min(DOG_SPEED, m * 6); vx = dx / m * s; vy = dy / m * s; }
  }
  const k = Math.min(1, STEP * 18); // quick, and it settles without swinging back
  d.vx += (vx - d.vx) * k; d.vy += (vy - d.vy) * k;
  d.x = clamp(d.x + d.vx * STEP, 26, g.W - 26); d.y = clamp(d.y + d.vy * STEP, 30, g.H - 16);
  for (const p of [g.pens.fold, g.pens.pit]) { // the dog stays out of the pens
    const rx = d.x - p.x, ry = d.y - p.y, out = rx * p.nx + ry * p.ny, side = rx * -p.ny + ry * p.nx;
    const over = p.half + 18 - Math.abs(side);
    if (out < 16 && over > 0) {
      if (16 - out < over) { d.x += p.nx * (16 - out); d.y += p.ny * (16 - out); }
      else { const s = side < 0 ? -1 : 1; d.x += -p.ny * s * over; d.y += p.nx * s * over; }
    }
  }
  const sp = hyp(d.vx, d.vy);
  d.still = sp < 24 ? d.still + STEP : 0;
  const push = smooth(110, 330, sp);
  d.push += (push - d.push) * Math.min(1, STEP * (push > d.push ? 12 : 3.5));
  d.run += sp * STEP;
  if (Math.abs(d.vx) > 40) d.face = d.vx < 0 ? -1 : 1;
  d.cool = Math.max(0, d.cool - STEP); d.act = Math.max(0, d.act - STEP);
  if (input.act) act(g);
}

function act(g) {
  const d = g.dog, kind = g.dogKind;
  if (d.cool > 0) { emit(g, 'notready'); return; }
  let used = true;
  if (kind === 'fly') {
    for (const a of g.animals) {
      if (a.state !== 'free') continue;
      const dx = a.x - d.x, dy = a.y - d.y, m = hyp(dx, dy) || 1;
      if (m < 270) { a.shove = 0.45; a.sx = dx / m * (330 - m * 0.55); a.sy = dy / m * (330 - m * 0.55); a.fear = 1; }
    }
  } else if (kind === 'bruno') g.lamp = 2.2;
  else if (kind === 'nell') {
    let best = null, bd = 260;
    for (const a of g.animals) if (a.state === 'free') { const m = hyp(a.x - d.x, a.y - d.y); if (m < bd) { bd = m; best = a; } }
    if (best) g.bell = best.id; else used = false;
  } else if (kind === 'jack') g.freeze = 2.6;
  if (!used) { emit(g, 'notready'); return; }
  d.cool = DOGS[kind].cooldown * (gift(g, 'rested') ? 0.5 : 1); d.wait = d.cool; d.act = 0.4; g.stats.acts++;
  emit(g, 'act', { kind, x: d.x, y: d.y, id: g.bell });
}

function stepAnimals(g, input) {
  const { dog, animals, rng } = g;
  const dogR = lerp(CREEP_R, RUN_R, dog.push), spread = 0.25 + 0.35 * dog.push;
  const mingling = g.nightT > g.cfg.reveal && g.nightT < g.cfg.reveal + g.cfg.mingle;
  const free = animals.filter((a) => a.state === 'free');
  const cx = g.W / 2, cy = g.H / 2;
  for (const a of free) {
    const dx = a.x - dog.x, dy = a.y - dog.y, dd = hyp(dx, dy) || 1;
    const near = clamp(1 - dd / dogR, 0, 1);
    let nf = 0, n = 0, avx = 0, avy = 0, mx = 0, my = 0, px = 0, py = 0;
    for (const o of free) {
      if (o === a) continue;
      const ox = a.x - o.x, oy = a.y - o.y, od = hyp(ox, oy * 1.2) || 1;
      if (od < 210) { n++; mx += o.x; my += o.y; avx += o.vx; avy += o.vy; if (od < 130) nf = Math.max(nf, o.fear); }
      if (od < 84) { const f = (84 - od) / 84; px += ox / od * f * 210; py += oy * 1.2 / od * f * 210; }
    }
    // Fear jumps from one animal to the next: that is what makes it one creature.
    const want = Math.max(Math.min(1, near * 1.7), nf > 0.35 ? nf * spread : 0, g.panic > 0 ? 1 : 0);
    a.fear += (want - a.fear) * Math.min(1, STEP * (want > a.fear ? 14 : 1.7));

    let vx = 0, vy = 0;
    a.wt -= STEP;
    if (a.wt <= 0) { // graze, take a few steps, graze again
      if (a.wx || a.wy) { a.wx = a.wy = 0; a.wt = 0.8 + rng() * 2.6; }
      else {
        const home = Math.atan2(cy - a.y, cx - a.x), off = hyp(cx - a.x, cy - a.y) / 420;
        const ang = rng() < off * 0.7 ? home + (rng() - 0.5) * 1.6 : rng() * 6.283;
        const trot = g.mode !== 'solo' && rng() < 0.4; // decoys for the hidden player
        const sp = trot ? 48 + rng() * 34 : 24 + rng() * 14;
        a.wx = Math.cos(ang) * sp; a.wy = Math.sin(ang) * sp; a.wt = trot ? 0.8 + rng() * 1.6 : 0.6 + rng() * 1.2;
      }
    }
    vx = a.wx; vy = a.wy;
    if (mingling || g.panic > 0) { // the shuffle after the moon goes in
      const s = a.id % 2 ? 1 : -1, r = hyp(a.x - cx, a.y - cy) || 1, sp = g.panic > 0 ? 165 : 88;
      vx = (-(a.y - cy) / r * s + (cx - a.x) / 260) * sp; vy = ((a.x - cx) / r * s + (cy - a.y) / 260) * sp;
    }
    if (g.leader !== null && a.id !== g.leader && a.fear < 0.5) { // the bell sheep: whoever is close trots after it
      const l = animals[g.leader], m = hyp(l.x - a.x, l.y - a.y);
      if (l.state === 'free' && m < 190 && hyp(l.vx, l.vy) > 30) { vx = l.vx * 0.8 + (l.x - a.x) * 0.25; vy = l.vy * 0.8 + (l.y - a.y) * 0.25; }
    }
    if (a.kind === 'wolf' && g.mode === 'solo' && a.fear < 0.2 && !mingling) {
      if (a.copy) {
        let best = null, bd = 260;
        for (const o of free) if (o !== a && o.kind !== 'wolf') { const m = hyp(o.x - a.x, o.y - a.y); if (m < bd) { bd = m; best = o; } }
        if (best) { vx = best.vx; vy = best.vy; if (bd > 92) { vx += (best.x - a.x) * 0.22; vy += (best.y - a.y) * 0.22; } }
      } else if (a.prey >= 0) {
        const p = animals[a.prey], ex = p.x - a.x, ey = p.y - a.y, m = hyp(ex, ey) || 1;
        const sp = m > REACH - 8 ? 42 : 0; vx = ex / m * sp; vy = ey / m * sp;
      }
    }
    if (a.me && input.wolf) {
      const m = Math.min(1, hyp(input.wolf.x, input.wolf.y));
      if (m > 0.12) {
        a.nudge = Math.min(1, a.nudge + STEP * 1.1);
        const sp = 34 + 76 * a.nudge * m, k = sp / hyp(input.wolf.x, input.wolf.y);
        vx = input.wolf.x * k; vy = input.wolf.y * k;
      } else a.nudge = Math.max(0, a.nudge - STEP * 3);
    }
    if (a.fear > 0.03) {
      const f = a.fear, sp = 60 + 200 * f;
      let ex = dx / dd * near * 2, ey = dy / dd * near * 2;
      if (n) {
        ex += (mx / n - a.x) / 210 * 0.45 * f + avx / n / 260 * 0.75 * f;
        ey += (my / n - a.y) / 210 * 0.45 * f + avy / n / 260 * 0.75 * f;
      }
      const m = hyp(ex, ey);
      if (m > 1) { ex /= m; ey /= m; }
      const own = a.me ? 0.55 : 0.12;
      vx = vx * (1 - f * (1 - own)) + ex * sp; vy = vy * (1 - f * (1 - own)) + ey * sp;
    } else if (g.mode === 'solo' || !a.me) {
      for (const p of [g.pens.fold, g.pens.pit]) { // grazing animals do not stroll into a pen
        const rx = a.x - p.x, ry = a.y - p.y, out = rx * p.nx + ry * p.ny, side = Math.abs(rx * -p.ny + ry * p.nx);
        if (out < 110 && side < p.half + 34) { vx += p.nx * 46; vy += p.ny * 46; }
      }
    }
    if (a.fear > 0.15) for (const p of [g.pens.fold, g.pens.pit]) { // a frightened animal near a gate runs for the opening, not past the post
      const rx = a.x - p.x, ry = a.y - p.y, out = rx * p.nx + ry * p.ny, side = rx * -p.ny + ry * p.nx;
      if (out < -5 || out > 125 || Math.abs(side) > p.half + 48) continue;
      const pull = -side / p.half * 95 * Math.min(1, a.fear * 1.6);
      vx += -p.ny * pull; vy += p.nx * pull;
    }
    a.near = near;
    if (near < driven(g)) { // at the edge of the pit everybody digs their heels in, unless the dog itself is behind them
      const p = g.pens.pit, rx = a.x - p.x, ry = a.y - p.y, out = rx * p.nx + ry * p.ny;
      if (out < 62 && Math.abs(rx * -p.ny + ry * p.nx) < p.half + 20) { const v = vx * p.nx + vy * p.ny, stop = 60 - Math.min(0, v); vx += p.nx * stop; vy += p.ny * stop; }
    }
    vx += px; vy += py;
    // Along a wall an animal slips sideways, it never gets stuck.
    const wall = 64;
    const slide = (pos, size, v, tan, tanAway) => {
      const lo = pos < wall && v < 0, hi = pos > size - wall && v > 0;
      if (!lo && !hi) return [v, tan];
      const deep = clamp((lo ? wall - pos : pos - (size - wall)) / wall, 0, 1);
      const s = Math.abs(tan) > 12 ? Math.sign(tan) : tanAway;
      return [v * (1 - deep) + (lo ? 1 : -1) * deep * 26, tan + s * Math.abs(v) * deep * 0.8];
    };
    const awayX = dx >= 0 ? 1 : -1, awayY = dy >= 0 ? 1 : -1;
    [vx, vy] = slide(a.x, g.W, vx, vy, awayY);
    [vy, vx] = slide(a.y, g.H, vy, vx, awayX);
    if (g.gust > 0) { vx += g.wind.x * 80; vy += g.wind.y * 80; }
    if (a.shove > 0) { a.shove -= STEP; vx += a.sx; vy += a.sy; }
    if (a.lamb) { vx *= 0.88; vy *= 0.88; }
    if (g.freeze > 0) { vx = px * 0.3; vy = py * 0.3; }
    const k = Math.min(1, STEP * (a.fear > 0.2 || g.freeze > 0 ? 9 : 5));
    a.vx += (vx - a.vx) * k; a.vy += (vy - a.vy) * k;
  }
  for (const a of free) {
    a.x += a.vx * STEP; a.y += a.vy * STEP;
    a.step += hyp(a.vx, a.vy) * STEP;
    if (Math.abs(a.vx) > 9) a.face = a.vx < 0 ? -1 : 1;
  }
  // Nobody ever hides behind somebody else: bodies keep an oval of space.
  for (let it = 0; it < 2; it++) {
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j], dx = (b.x - a.x) / 58, dy = (b.y - a.y) / 44, m = hyp(dx, dy);
      if (m < 1) {
        const ux = m ? dx / m : 1, uy = m ? dy / m : 0, f = (1 - m) * 0.32;
        a.x -= ux * f * 58; b.x += ux * f * 58; a.y -= uy * f * 44; b.y += uy * f * 44;
      }
    }
    for (const a of free) collide(g, a);
  }
}

function collide(g, a) {
  for (const [x1, y1, x2, y2] of g.walls) {
    const ex = x2 - x1, ey = y2 - y1, t = clamp(((a.x - x1) * ex + (a.y - y1) * ey) / (ex * ex + ey * ey), 0, 1);
    const dx = a.x - (x1 + ex * t), dy = a.y - (y1 + ey * t), m = hyp(dx, dy);
    if (m < 24 && m > 0) { a.x += dx / m * (24 - m); a.y += dy / m * (24 - m); }
  }
  a.x = clamp(a.x, 34, g.W - 34); a.y = clamp(a.y, 46, g.H - 20);
}

function stepHunger(g) {
  const free = g.animals.filter((a) => a.state === 'free');
  for (const a of free) a.alarm = 0;
  if (!g.mods.includes('hungry')) return;
  const biteTime = Math.max(1.5, 2.9 - g.night * 0.12) * (gift(g, 'wool') ? 2 : 1);
  for (const w of free) {
    if (w.kind !== 'wolf') continue;
    const dog = hyp(w.x - g.dog.x, w.y - g.dog.y);
    const calm = dog > 200 && w.light < 0.4 && w.fear < 0.3 && g.freeze <= 0;
    if (!calm) {
      if (w.bite > biteTime * 0.45) { g.stats.saves++; g.score += 20; emit(g, 'saved', { x: w.x, y: w.y, points: 20 }); }
      if (w.bite > 0 || w.prey >= 0) w.hunger = 4;
      w.bite = 0; w.prey = -1; continue;
    }
    if (w.hunger > 0) { w.hunger -= STEP; w.prey = -1; continue; }
    let best = null, bd = 330;
    for (const s of free) {
      if (s.kind === 'wolf') continue;
      let company = 0;
      for (const o of free) if (o !== s && o.kind !== 'wolf' && hyp(o.x - s.x, o.y - s.y) < 118) company++;
      if (company > 0) continue; // only a lone animal is in danger
      const m = hyp(s.x - w.x, s.y - w.y) * (s.lamb ? 0.5 : 1);
      if (m < bd) { bd = m; best = s; }
    }
    if (!best) { w.prey = -1; w.bite = Math.max(0, w.bite - STEP * 2); continue; }
    w.prey = best.id;
    if (hyp(best.x - w.x, best.y - w.y) < REACH + 14) {
      if (w.bite === 0) emit(g, 'alarm', { x: best.x, y: best.y });
      w.bite += STEP; best.alarm = clamp(w.bite / biteTime, 0.01, 1);
      if (w.bite >= biteTime) { eat(g, w, best); return; }
    } else w.bite = Math.max(0, w.bite - STEP);
  }
}

function eat(g, w, s) {
  s.state = 'gone'; w.bite = 0; w.prey = -1; w.hunger = 12;
  emit(g, 'eaten', { x: s.x, y: s.y });
  mistake(g, w, 'eaten');
}

function stepPlayerWolf(g, input) {
  const w = g.animals.find((a) => a.me);
  g.biteCool = Math.max(0, (g.biteCool || 0) - STEP);
  for (const a of g.animals) {
    if (a.state !== 'free' || !a.vanish) continue;
    a.vanish -= STEP;
    if (a.vanish <= 0) { // the theft shows only now, when the wolf has had time to walk on
      a.vanish = 0; a.state = 'gone'; g.stolen++; g.nightStolen++; g.panic = 0.9; g.lastTheft = { x: a.x, y: a.y };
      emit(g, 'stolen', { x: a.x, y: a.y });
      if (beaten(g)) return finish(g, 'beaten');
      if (!g.animals.some((o) => o.state === 'free' && o.kind !== 'wolf')) return finish(g, 'empty');
    }
  }
  if (input.bite && w.state === 'free') {
    if (g.biteCool > 0) { emit(g, 'bitefail', { why: 'cool' }); return; }
    if (w.light > 0.4) { emit(g, 'bitefail', { why: 'light' }); return; }
    const s = biteTarget(g);
    if (!s) { emit(g, 'bitefail', { why: 'far' }); return; }
    s.vanish = 1.4; g.biteWait = g.biteCool = g.cfg.time - g.nightT < LAST_HUNGER ? 3.5 : 7; emit(g, 'bite', {});
  }
}

/** Second round: one more than the other player is enough, the match is over on the spot. */
const beaten = (g) => g.target !== null && g.stolen > g.target;

export function biteTarget(g) {
  const w = g.animals.find((a) => a.me);
  let best = null, bd = REACH + 20;
  for (const s of g.animals) {
    if (s === w || s.state !== 'free' || s.vanish) continue;
    const m = hyp(s.x - w.x, s.y - w.y);
    if (m < bd) { bd = m; best = s; }
  }
  return best;
}

function stepSeen(g) {
  for (const a of g.animals) {
    if (a.state !== 'free') continue;
    a.light = lightAt(g, a.x, a.y);
    a.litFor = a.light > 0.55 ? a.litFor + STEP : 0;
    if (a.litFor > 0.2) {
      if (a.kind === 'wolf' && g.moon < 0.3 && g.lantern && g.lantern.on > 0 && !a.seenLamp && hyp(a.x - g.lantern.x, a.y - g.lantern.y) < g.lantern.r) { a.seenLamp = true; g.stats.lampWolves++; }
      a.seenAt = g.nightT; a.track.length = 0;
    }
    const last = a.track[a.track.length - 1];
    if (!last || g.nightT - last.t >= 0.1) a.track.push({ x: a.x, y: a.y, t: g.nightT, f: a.face });
  }
}

/** Behind a cloud everybody changes places, and the caught wolf is one of them again. */
function deal(g) {
  g.dealt = true;
  const list = g.animals.filter((a) => a.state === 'free' || a.me), put = [];
  g.pit = g.pit.filter((id) => !g.animals[id].me);
  for (const a of list) {
    let x, y, tries = 0;
    do {
      const t = g.rng() * 6.283, d = Math.sqrt(g.rng()) * (190 + tries);
      x = clamp(g.W / 2 + Math.cos(t) * d, 60, g.W - 60); y = clamp(g.H / 2 + Math.sin(t) * d * 0.85, 60, g.H - 40); tries++;
    } while (put.some((o) => hyp(o.x - x, (o.y - y) * 1.2) < 78) && tries < 200);
    put.push({ x, y });
    Object.assign(a, { state: 'free', x, y, px: x, py: y, vx: 0, vy: 0, fear: 0, light: 0, litFor: 0, shove: 0, vanish: 0, nudge: 0, face: g.rng() < 0.5 ? -1 : 1 });
  }
  g.biteCool = 2; g.biteWait = 2; g.hold = 2.4;
}

const bonus = (g) => Math.min(5, 1 + Math.floor(g.streak / 4));
export const multiplier = bonus;

function capture(g) {
  for (const a of g.animals) {
    if (a.state !== 'free') continue;
    for (const where of ['fold', 'pit']) {
      const p = g.pens[where], rx = a.x - p.x, ry = a.y - p.y;
      if (rx * p.nx + ry * p.ny > -6 || Math.abs(rx * -p.ny + ry * p.nx) > p.half) continue;
      if (where === 'pit' && a.near < driven(g) && !(a.shove > 0)) { const out = rx * p.nx + ry * p.ny; a.x -= p.nx * (out + 5); a.y -= p.ny * (out + 5); continue; } // jostled, not driven: stays on the rim
      enter(g, a, where);
      break;
    }
    if (g.phase !== 'play') return;
  }
}

function enter(g, a, where) {
  const wolf = a.kind === 'wolf', right = (where === 'pit') === wolf, dark = g.nightT - a.seenAt;
  a.state = where; a.alarm = 0; g[where].push(a.id);
  if (g.mode !== 'solo') {
    if (where === 'fold' && !wolf) { a.vanish = 0; emit(g, 'fold', { x: a.x, y: a.y, points: 0 }); if (!g.animals.some((o) => o.state === 'free' && o.kind !== 'wolf')) finish(g, 'empty'); return; }
    if (where === 'pit' && !wolf) { g.stolen++; g.nightStolen++; emit(g, 'wrongpit', { x: a.x, y: a.y }); if (beaten(g)) return finish(g, 'beaten'); if (!g.animals.some((o) => o.state === 'free' && o.kind !== 'wolf')) finish(g, 'empty'); return; }
    if (where === 'fold') { const n = g.mode === 'hunt' ? HUNT_FEAST : FEAST; g.stolen += n; g.nightStolen += n; emit(g, 'feast', { x: a.x, y: a.y, points: n }); return finish(g, 'feast'); }
    emit(g, 'pit', { x: a.x, y: a.y, points: 0 });
    if (--g.lives > 0) { g.phase = 'slip'; g.phaseT = 0; g.dealt = false; emit(g, 'slip', {}); return; }
    return finish(g, 'caught');
  }
  if (wolf && !right && g.goose?.ready) { // the goose at the gate drives the first wolf of the night back out
    const p = g.pens.fold; g.goose.ready = false; g.goose.t = 1.6;
    a.state = 'free'; g.fold.pop(); a.x = p.x + p.nx * 40; a.y = p.y + p.ny * 40; a.shove = 0.5; a.sx = p.nx * 400; a.sy = p.ny * 400;
    a.seenAt = g.nightT; a.track.length = 0;
    emit(g, 'goose', { x: a.x, y: a.y }); return;
  }
  if (!right) { emit(g, wolf ? 'wolfinfold' : 'sheepinpit', { x: a.x, y: a.y }); return mistake(g, a, wolf ? 'fold' : 'pit'); }
  if (wolf && a.alpha) { // the alpha climbs out once
    a.alpha = false; a.state = 'free'; g.pit.pop();
    const p = g.pens.pit;
    a.x = p.x + p.nx * 40; a.y = p.y + p.ny * 40; a.shove = 0.7; a.sx = p.nx * 420; a.sy = p.ny * 420;
    g.panic = 1.1; g.score += 50;
    emit(g, 'alpha', { x: a.x, y: a.y, points: 50 });
    return;
  }
  g.sorted++; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
  const points = (wolf ? 50 : a.lamb ? 30 : 10) * bonus(g);
  g.score += points;
  if (wolf) {
    g.stats.wolves++;
    if (dark < 4) g.stats.hot++;
    if (dark >= 10) g.stats.longMemory++;
    emit(g, 'pit', { x: a.x, y: a.y, points, dark });
    if (!wolvesOut(g)) {
      settleLate(g); g.phase = 'clear'; g.phaseT = 0; g.homeIds = g.animals.filter((o) => o.state === 'free').map((o) => o.id);
      emit(g, 'clear', { left: g.homeIds.length });
    }
  } else {
    g.stats.sheep++;
    g.recentFold = g.recentFold.filter((t) => g.nightT - t < 1.5); g.recentFold.push(g.nightT);
    if (g.recentFold.length === 3) { g.stats.trio++; g.score += 30; emit(g, 'trio', { x: a.x, y: a.y, points: 30 }); }
    emit(g, 'fold', { x: a.x, y: a.y, points });
  }
}

function settleLate(g) { for (const a of g.animals) if (a.state === 'late') a.state = 'gone'; }

function mistake(g, a, why) {
  if (why !== 'eaten') g.wrongs++;
  g.hearts--; g.mistakes++; g.stats.lost++; g.streak = 0;
  g.lost = { why, night: g.night };
  g.replay = { id: a.id, kind: a.kind, why, track: a.track.slice(), dark: Math.max(0, g.nightT - Math.max(0, a.seenAt)), seen: a.seenAt >= 0 };
  g.phase = 'replay'; g.phaseT = 0;
}

function endReplay(g) {
  g.replay = null; g.phaseT = 0;
  if (g.hearts <= 0) { g.phase = 'over'; emit(g, 'over', {}); return; }
  g.phase = 'play';
  const free = g.animals.filter((a) => a.state === 'free');
  if (!wolvesOut(g)) {
    settleLate(g); g.phase = 'clear'; g.homeIds = free.map((o) => o.id); emit(g, 'clear', { left: free.length });
  }
}

function stepHome(g) { // no wolves left: the flock trots home by itself
  const p = g.pens.fold;
  for (const id of g.homeIds) {
    const a = g.animals[id];
    if (a.state !== 'free') continue;
    const dx = p.x - p.nx * 20 - a.x, dy = p.y - p.ny * 20 - a.y, m = hyp(dx, dy) || 1, sp = Math.max(420, m * 2.4);
    a.vx += (dx / m * sp - a.vx) * 0.12; a.vy += (dy / m * sp - a.vy) * 0.12;
    a.x += a.vx * STEP; a.y += a.vy * STEP; a.step += sp * STEP * 0.5; a.light = 1;
    if (Math.abs(a.vx) > 9) a.face = a.vx < 0 ? -1 : 1;
    if (m < 40 || g.phaseT > 1.9) {
      a.state = 'fold'; g.fold.push(id); g.score += 5; g.stats.sheep++;
      emit(g, 'fold', { x: p.x, y: p.y, points: 5, home: true });
    }
  }
}

function startDawn(g) {
  if (g.mode !== 'solo') return finish(g, 'dawn');
  g.phase = 'dawn'; g.phaseT = 0; g.dawnHit = false;
  g.homeIds = g.animals.filter((o) => o.state === 'free').map((o) => o.id);
  emit(g, 'dawn', { wolves: g.homeIds.filter((i) => g.animals[i].kind === 'wolf').length });
}

function stepDawn(g) {
  for (const id of g.homeIds) g.animals[id].light = g.moon;
  if (!g.dawnHit && g.phaseT > 1.2) {
    g.dawnHit = true;
    const wolves = g.homeIds.filter((i) => g.animals[i].kind === 'wolf');
    const cost = Math.min(2, wolves.length);
    g.hearts = Math.max(0, g.hearts - cost); g.mistakes += cost; g.stats.lost += cost; g.streak = 0;
    g.lost = { why: 'dawn', night: g.night };
    emit(g, 'dawnloss', { cost, at: wolves.map((i) => ({ x: g.animals[i].x, y: g.animals[i].y })) });
  }
  if (g.phaseT > 3) { if (g.hearts <= 0) { g.phase = 'over'; emit(g, 'over', {}); } else endNight(g); }
}

function endNight(g) {
  const left = Math.max(0, Math.round(g.cfg.time - g.nightT));
  g.lastBonus = left * 2;
  g.score += g.lastBonus;
  if (g.mistakes === 0) {
    g.stats.perfect++; g.score += 50 * Math.min(10, g.night);
    if (g.hearts < MAX_HEARTS) { g.hearts++; emit(g, 'heart', {}); }
  }
  if (g.mods.includes('pack')) g.stats.packNights++;
  emit(g, 'nightdone', { night: g.night, perfect: g.mistakes === 0 });
  if (g.night === LAST_STORY_NIGHT && g.startNight === 1 && !g.won) { g.won = true; g.phase = 'won'; emit(g, 'won', {}); return; }
  nextNight(g);
}

/** After the tenth night the player may go on into the endless part. */
export function goOn(g) { if (g.phase === 'won') nextNight(g); }

function finish(g, why) { // duel and hunt
  g.result = { why, stolen: g.nightStolen, time: g.nightT };
  g.phase = 'done'; g.phaseT = 0; g.moon = 1;
  for (const a of g.animals) a.light = 1;
  emit(g, 'done', { why });
}
export const huntQuota = (night) => Math.min(6, 3 + Math.floor(night / 2));
export function nextHunt(g) { nextNight(g); g.result = null; }
