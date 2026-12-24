import { createGame, step, STEP, DOGS, FEAST, MAX_HEARTS, multiplier, startPlay, goOn, nextHunt, setLayout, huntQuota, cardTime } from './sim.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Shepherd, huntSkill } from './ai.js';
import { sfx, wake, setMuted, ambience } from './sound.js';
import { tr, num, setLang, getLang, pickLang } from './strings.js';
import { get, set } from './store.js';
import { GOALS, DOG_NEEDS, LATE_START_NIGHT, dogsFor, newlyDone, nearest, summary, dailyKey, dailySetup } from './goals.js';
import { shadowPath, drawDog, drawSheep, PAL, INK } from './art.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), view = $('view'), hud = $('hud'), panel = $('panel'), hint = $('hint'), actB = $('b-act'), biteB = $('b-bite'), pad = $('pad');
const calmMQ = matchMedia('(prefers-reduced-motion: reduce)');
const r = new Renderer(view), input = new Input(view, pad, r);
const probe = document.createElement('div');
probe.style.cssText = 'position:absolute;visibility:hidden;padding:var(--t) var(--r) var(--b) var(--l)'; stage.append(probe);

let g, ai = null, screen = 'title', mode = 'solo', daily = null, acc = 0, last = 0, hold = 0, paused = false, muted = get('muted', false), endT = 0;
let run = { dog: get('dog', 'fly') }, match = null, msg = null, tinkle = 0, browse = null, shown = '', unlockedNow = [], manual = false, heartUp = false;

const layoutNow = () => (innerWidth > innerHeight ? 'wide' : 'tall');
const seedNow = () => (Math.random() * 4294967296) >>> 0;
const best = (k = 'solo') => get('best', {})[k] || 0;

// ---------- small DOM helper ----------
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'on') e.addEventListener('click', () => { wake(); sfx.tap(); v(); }); else if (k === 'class') e.className = v; else if (v !== false && v !== undefined) e.setAttribute(k, v);
  e.append(...kids.filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
const btn = (label, on, cls = '') => h('button', { class: 'btn ' + cls, on }, label);
function icon(id) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.append(u); return s; }
function show(node, dim = false, focus = true) {
  panel.replaceChildren(node); panel.hidden = false; panel.classList.toggle('dim', dim); panel.scrollTop = 0;
  if (focus) (node.querySelector('.main,.play') || node.querySelector('button'))?.focus({ preventScroll: true, focusVisible: false });
}
const hide = () => { panel.hidden = true; panel.replaceChildren(); document.activeElement?.blur?.(); };

/** A strip of moonlit meadow with animals and their shadows. */
function strip(kinds, w = 360, hh = 112, scale = 1) {
  const c = h('canvas', { 'aria-hidden': 'true' }); c.width = w * 2; c.height = hh * 2; const x = c.getContext('2d'); x.scale(2, 2);
  kinds.forEach((k, i) => {
    const cx = w * (i + 0.5) / kinds.length - 20 * scale, cy = hh - 9;
    x.save(); x.translate(cx, cy); x.scale(scale, scale);
    x.save(); x.transform(1, 0, -0.62, 1.32, 0, 0); x.fillStyle = INK; x.fill(shadowPath(k)); x.restore();
    drawSheep(x, PAL.lit, 0); x.restore();
  });
  return c;
}
function dogCanvas(kind) { const c = h('canvas', { 'aria-hidden': 'true' }); c.width = 168; c.height = 128; const x = c.getContext('2d'); x.translate(80, 112); x.scale(1.75, 1.75); drawDog(x, kind, 0, false); return c; }

// ---------- title ----------
const done = () => get('goals', []);
const owned = () => dogsFor(done().length);

function title() {
  screen = 'title'; mode = 'demo'; daily = null; match = null; endT = 0; paused = false; browse = browse || run.dog;
  g = createGame({ seed: seedNow(), layout: layoutNow(), dog: 'fly', night: 4 }); ai = new Shepherd('strong', 3); startPlay(g);
  r.fx = []; input.clear(); layout(); renderTitle();
}
function renderTitle() {
  const dogs = Object.keys(DOG_NEEDS), have = owned(), ok = have.includes(browse);
  const turn = (d) => { browse = dogs[(dogs.indexOf(browse) + d + 4) % 4]; if (have.includes(browse)) { run.dog = browse; set('dog', browse); } renderTitle(); panel.querySelector(d < 0 ? '.dogs button:first-child' : '.dogs button:last-child').focus(); };
  const today = dailyKey(new Date()), db = get('daily', {});
  const sub = (key, text) => [tr(key), h('small', {}, text)];
  show(h('div', { class: 'title' },
    h('h1', {}, 'Same ', h('br'), 'Sheep'), h('p', { class: 'tag' }, tr('tagline')),
    h('div', { class: 'dogs' + (ok ? '' : ' locked'), role: 'group', 'aria-label': tr('chooseDog') },
      h('button', { on: () => turn(-1), 'aria-label': tr('prevDog') }, '‹'), dogCanvas(browse),
      h('div', { 'aria-live': 'polite' }, h('b', {}, tr('dog_' + browse) + (ok ? '' : ` (${tr('locked')})`)), h('br'), ok ? tr('dogText_' + browse) : tr('unlockAt', { n: DOG_NEEDS[browse] })),
      h('button', { on: () => turn(1), 'aria-label': tr('nextDog') }, '›')),
    h('div', { class: 'modes' },
      h('button', { class: 'btn main play', on: () => startSolo() }, tr('play'), best() ? h('small', {}, tr('best', { n: best() })) : null),
      get('late', false) && h('button', { class: 'btn alt', on: () => startSolo({ night: LATE_START_NIGHT }) }, ...sub('startAt', best('late') ? tr('best', { n: best('late') }) : tr('startAtSub'))),
      h('button', { class: 'btn alt', on: () => startSolo({ daily: today }) }, ...sub('daily', db.key === today ? tr('dailyBest', { n: db.score }) : tr('dailySub'))),
      h('button', { class: 'btn alt', on: duelIntro }, ...sub('duel', tr('duelSub'))),
      h('button', { class: 'btn alt', on: startHunt }, ...sub('hunt', tr('huntSub')))),
    h('div', { class: 'foot' },
      btn(tr('goals') + ` ${done().length}/${GOALS.length}`, goalsScreen), btn(tr('help'), () => helpScreen(renderTitle)),
      h('div', { class: 'langs', role: 'group', 'aria-label': tr('lang') }, ...['de', 'en'].map((l) => h('button', { 'aria-pressed': String(getLang() === l), 'aria-label': l === 'de' ? 'Deutsch' : 'English', lang: l, on: () => { setLang(l); set('lang', l); texts(); renderTitle(); } }, l.toUpperCase()))))), true);
}
function goalsScreen() {
  const d = done();
  show(h('div', { class: 'card' }, h('h2', {}, tr('goals')), h('p', {}, tr('goalsText') + ' ' + tr('goalsCount', { n: d.length, m: GOALS.length })),
    h('ul', { class: 'goals' }, ...GOALS.map((k) => h('li', { class: d.includes(k) ? 'done' : '' }, tr('goal_' + k)))), btn(tr('back'), renderTitle, 'main')), true);
}
function helpScreen(back) {
  show(h('div', { class: 'card wideish' }, h('h2', {}, tr('help')),
    h('div', { class: 'legend' }, ...[['sheep', 'legendSheep'], ['wolf', 'legendWolf'], ['ram', 'legendRam']].map(([k, t]) => h('div', {}, strip([k], 150, 112, 1), tr(t)))),
    h('ol', { class: 'helps' }, ...[1, 2, 3, 4, 5].map((i) => h('li', {}, tr('help' + i)))),
    h('h3', {}, tr('helpKeysTitle')), h('p', {}, tr('helpKeysTouch')), h('p', {}, tr('helpKeysMouse')), h('p', {}, tr('helpKeysKeys')), btn(tr('back'), back, 'main')), true);
}

// ---------- starting ----------
function begin(opts) {
  hide(); r.fx = []; acc = 0; hold = 0; paused = false; endT = 0; msg = null; shown = ''; input.clear(); input.mode = mode; unlockedNow = [];
  g = createGame({ layout: layoutNow(), ...opts }); screen = 'play'; layout();
}
function startSolo({ night = 1, daily: d = null } = {}) {
  mode = 'solo'; daily = d; ai = null;
  const o = d ? dailySetup(d) : { seed: seedNow(), dog: run.dog };
  run.night = night; begin({ mode, night, ...o }); set('runs', get('runs', 0) + 1); if (night === 1) sfx.moon();
}
function startHunt() { mode = 'hunt'; run.huntNights = 0; begin({ mode, seed: seedNow() }); huntAi(); huntCard(); }
function huntAi() { ai = new Shepherd(huntSkill(g.night), seedNow()); }
function huntCard() {
  show(h('div', { class: 'card' }, h('h2', {}, g.night === 1 ? tr('huntNews') : tr('night', { n: g.night })), h('div', { class: 'reveal' }, strip(['sheep', 'wolf', 'sheep'])), h('p', {}, tr('huntText', { n: huntQuota(g.night) })), btn(tr('go'), () => { hide(); startPlay(g); }, 'main')), true);
}
function duelIntro() {
  const t = input.touch;
  show(h('div', { class: 'card wideish' }, h('h2', {}, tr('duelTitle')),
    h('div', { class: 'sides' },
      h('div', {}, h('b', {}, tr('duelShepherd')), h('span', {}, tr('duelShepherdText')), h('strong', {}, tr(t ? 'duelTouchShepherd' : 'duelKeysShepherd'))),
      h('div', { class: 'wolf' }, h('b', {}, tr('duelWolf')), h('span', {}, tr('duelWolfText')), h('strong', {}, tr(t ? 'duelTouchWolf' : 'duelKeysWolf')))),
    h('p', {}, tr('duelRules', { n: FEAST })), h('p', { class: 'good' }, [1, 2].map((p) => tr(p === 1 ? 'isShepherd' : 'isWolf', { p: tr('player', { n: p }) })).join(' · ')),
    h('div', { class: 'btns' }, btn(tr('duelStart'), () => { match = { round: 1, scores: [] }; duelRound(); }, 'main'), btn(tr('back'), title, 'plain'))), true);
}
function duelRound() { mode = 'duel'; ai = null; begin({ mode, seed: seedNow(), round: match.round }); startPlay(g); }
const wolfPlayer = () => (match.round === 1 ? 2 : 1);

// ---------- cards between nights ----------
function nightCard() {
  const gained = heartUp; heartUp = false;
  const c = g.cfg, n = c.sheep + c.wolves, key = 'news_' + c.news;
  const text = c.news === 'mix' ? tr('newsText_mix', { list: c.mods.filter((m) => m !== 'hungry').map((m) => tr('mod_' + m)).join(', ') }) : tr('newsText_' + c.news);
  const kinds = { rams: ['sheep', 'ram', 'wolf'], hungry: ['wolf', 'sheep'] }[c.news];
  show(h('div', { class: 'card' }, h('p', { class: 'good' }, tr('night', { n: g.night }) + (gained ? ' · ' + tr('popHeart') : '')), c.news === 'mix' ? null : h('h2', {}, tr(key)), kinds ? h('div', { class: 'reveal' }, strip(kinds)) : null, h('p', {}, text),
    h('p', {}, c.wolves === 1 ? tr('wolfTonight', { n }) : tr('wolvesTonight', { w: c.wolves, n })), btn(tr('go'), () => { startPlay(g); hide(); }, 'main')), true);
}
function replayCard() {
  const q = g.replay, dark = Math.round(q.dark);
  setHint(tr('replay_' + q.why) + ' ' + (!q.seen ? tr('replayNever') : dark < 2 ? tr('replayNow') : tr('replaySeen', { n: dark })) + (g.phaseT > 1.4 ? ' ' + tr('skip') : ''), true);
}

// ---------- endings ----------
function award(sum) {
  const old = done(), fresh = newlyDone(sum, old); if (!fresh.length) return [];
  const before = owned(); set('goals', [...old, ...fresh]);
  unlockedNow.push(...owned().filter((d) => !before.includes(d))); return fresh;
}
function saveBest(k, n) { const b = get('best', {}), old = b[k] || 0; if (n > old) set('best', { ...b, [k]: n }); return old; }
const awardLines = (fresh) => [...fresh.map((k) => h('p', { class: 'good' }, tr('goalDone', { goal: tr('goal_' + k) }))), ...unlockedNow.map((d) => h('p', { class: 'good' }, tr('unlocked', { name: tr('dog_' + d) }) + ' ' + tr('dogText_' + d)))];

function soloEnd(won) {
  const s = summary(g, !!daily), k = daily ? 'daily' : g.startNight > 1 ? 'late' : 'solo';
  let old = 0;
  if (daily) { const d = get('daily', {}); old = d.key === daily ? d.score : 0; if (g.score > old) set('daily', { key: daily, score: g.score }); } else old = saveBest(k, g.score);
  let late = false; if (g.startNight === 1 && g.night >= LATE_START_NIGHT + 1 && !get('late', false)) { set('late', true); late = true; }
  const fresh = award(s), isBest = g.score > old, near = nearest(s, done());
  const share = tr(daily ? 'shareDaily' : 'shareRun', { date: daily, n: g.night, s: g.score, w: g.stats.wolves });
  const again = () => startSolo({ night: g.startNight, daily });
  won ? sfx.won() : sfx.over();
  const copyB = btn(tr('copy'), async () => { let ok = true; try { await navigator.clipboard.writeText(share + ' ' + location.href.split(/[?#]/)[0]); } catch { ok = false; } copyB.textContent = tr(ok ? 'copied' : 'copyFail'); }, 'plain');
  show(h('div', { class: 'card' },
    h('h2', {}, tr(won ? 'won' : 'over')), h('p', {}, won ? tr('wonText') : tr('over_' + g.lost.why)),
    h('div', { class: 'big' }, tr('points', { n: g.score })),
    h('p', {}, tr('reached', { n: g.night }) + '. ' + tr('statsLine', { w: g.stats.wolves, s: g.bestStreak })),
    h('p', { class: 'good' }, isBest ? tr('newBest') : tr('nearBest', { n: old - g.score })),
    ...awardLines(fresh), late ? h('p', { class: 'good' }, tr('unlockedStart')) : null,
    !fresh.length && near && !won ? h('p', {}, tr('nextGoal', { goal: tr('goal_' + near) })) : null,
    h('div', { class: 'btns' }, won ? btn(tr('goOn'), () => { hide(); goOn(g); screen = 'play'; layout(); }, 'main') : btn(tr('again'), again, 'main'), copyB, btn(tr(won ? 'finish' : 'menu'), title, 'plain'))), true);
  screen = 'end';
}
function huntEnd() {
  const w = g.result.why, need = huntQuota(g.night), ok = w !== 'caught' && g.nightStolen >= need;
  if (ok) run.huntNights++;
  const fresh = award({ huntNights: run.huntNights });
  const old = ok ? 0 : saveBest('hunt', g.stolen);
  if (!ok) sfx.over(); else sfx.clear();
  show(h('div', { class: 'card' }, h('h2', {}, tr('done_' + w)),
    h('p', {}, w === 'caught' ? tr('huntCaught') : (w === 'feast' ? tr('huntFeast') + ' ' : '') + (ok ? tr('huntNext') : tr('huntFail', { n: need - g.nightStolen }))),
    h('div', { class: 'big' }, tr('huntTotal', { n: g.stolen })),
    ok ? null : h('p', {}, tr('huntOver', { n: run.huntNights })), ok ? null : h('p', { class: 'good' }, g.stolen > old ? tr('newBest') : tr('best', { n: old })), ...awardLines(fresh),
    h('div', { class: 'btns' }, ok ? btn(tr('nextNight'), () => { nextHunt(g); unlockedNow = []; endT = 0; shown = ''; huntAi(); huntCard(); screen = 'play'; layout(); }, 'main') : btn(tr('again'), startHunt, 'main'), btn(tr('menu'), title, 'plain'))), true);
  screen = 'end';
}
function duelEnd() {
  const p = wolfPlayer(), name = tr('player', { n: p }); match.scores[p] = g.stolen;
  const line = h('p', {}, tr('stolenBy', { p: name, n: g.stolen }));
  if (match.round === 1) {
    show(h('div', { class: 'card' }, h('h2', {}, tr('done_' + g.result.why)), line, h('p', { class: 'good' }, [tr('isShepherd', { p: tr('player', { n: 2 }) }), tr('isWolf', { p: tr('player', { n: 1 }) })].join(' · ')), h('p', {}, tr('toBeat', { n: g.stolen })), btn(tr('swap'), () => { match.round = 2; duelRound(); }, 'main')), true);
  } else {
    const [, a, b] = match.scores, fresh = award({ duels: 1 }); sfx.won();
    show(h('div', { class: 'card' }, h('h2', {}, a === b ? tr('draw') : tr('winner', { p: tr('player', { n: a > b ? 1 : 2 }) })), h('div', { class: 'big' }, `${a} : ${b}`), h('p', {}, tr('stolenBy', { p: tr('player', { n: 1 }), n: a }) + '. ' + tr('stolenBy', { p: tr('player', { n: 2 }), n: b }) + '.'), ...awardLines(fresh),
      h('div', { class: 'btns' }, btn(tr('rematch'), () => { match = { round: 1, scores: [] }; duelRound(); }, 'main'), btn(tr('menu'), title, 'plain'))), true);
  }
  screen = 'end';
}
function pause(on) {
  if (screen !== 'play' || on === paused || (on && !panel.hidden)) return;
  paused = on; input.clear();
  if (on) show(h('div', { class: 'card' }, h('h2', {}, tr('paused')), btn(tr('resume'), () => pause(false), 'main'), btn(tr('restart'), () => { paused = false; if (mode === 'duel') { match = { round: 1, scores: [] }; duelRound(); } else if (mode === 'hunt') startHunt(); else startSolo({ night: g.startNight, daily }); }), btn(tr('help'), () => helpScreen(() => { paused = false; hide(); pause(true); })), btn(tr('menu'), title, 'plain')), true);
  else { hide(); last = 0; }
}

// ---------- events to picture and sound ----------
function react(e) {
  const quiet = mode === 'demo', S = quiet ? {} : sfx, s = (k, ...a) => { if (!quiet) S[k](...a); };
  switch (e.type) {
    case 'fold': if (!e.home) { r.puff(e.x, e.y, 6, '#fffaf0', 80); if (e.points) r.text(e.x, e.y, '+' + e.points, '#fffaf0'); } s('fold', e.home ? 0 : g.streak); break;
    case 'pit': r.puff(e.x, e.y, 22, '#fffaf0', 190); r.ring(e.x, e.y, 120, '#f0b429', 0.5); r.jolt(9); if (!quiet) hold = 0.09; s('pit', g.streak); if (e.points) r.text(e.x, e.y, e.dark >= 10 ? tr('popDark', { n: e.points }) : '+' + num(e.points), '#f0b429', true); break;
    case 'alpha': r.puff(e.x, e.y, 26, '#fffaf0', 230); r.jolt(14); s('howl', 0.2); r.text(e.x, e.y, tr('popAlpha'), '#ff8a6b', true); break;
    case 'act': if (e.kind === 'fly') { r.ring(e.x, e.y - 15, 270, '#fffaf0', 0.45); s('bark'); } else if (e.kind === 'jack') { r.ring(e.x, e.y, 700, '#c8e2e8', 0.7); s('whistle'); } else if (e.kind === 'nell') { s('bell'); const a = g.animals[e.id]; r.ring(a.x, a.y - 20, 60, '#f0b429'); } else s('lamp'); break;
    case 'notready': s('no'); break;
    case 'alarm': s('alarm'); break;
    case 'saved': s('saved'); r.text(e.x, e.y, tr('popSaved', { n: e.points }), '#bfe3c0'); break;
    case 'eaten': r.puff(e.x, e.y, 20, '#fffaf0', 170); r.jolt(12); s('howl'); r.text(e.x, e.y, tr('popEaten'), '#ff8a6b', true); break;
    case 'wolfinfold': r.jolt(12); s('wrong'); s('howl', 0.1); r.text(e.x, e.y, tr('popWrongFold'), '#ff8a6b', true); break;
    case 'sheepinpit': r.jolt(10); s('wrong'); s('bleat', 0.8); r.text(e.x, e.y, tr('popWrongPit'), '#ff8a6b', true); break;
    case 'wrongpit': r.jolt(8); s('wrong'); r.text(e.x, e.y, tr('popWrongPit'), '#ff8a6b', true); break;
    case 'trio': s('saved'); r.text(e.x, e.y - 40, tr('popTrio', { n: e.points }), '#bfe3c0', true); break;
    case 'star': s('star'); say(tr('hintStar'), 1.8); break;
    case 'storm': s('thunder'); say(tr('hintStorm'), 1.5); break;
    case 'lantern': r.ring(e.x, e.y - 40, 150, '#f0b429', 0.5); s('lantern'); break;
    case 'clear': s('clear'); r.text(g.W / 2, g.H / 2, tr('popClear'), '#f0b429', true); if (!g.mistakes && !quiet) r.text(g.W / 2, g.H / 2 + 70, tr('popPerfect'), '#bfe3c0', true); break;
    case 'heart': heartUp = true; s('saved'); break; // shown on the next card
    case 'dawn': s('dawn'); r.text(g.W / 2, g.H / 2, tr('popDawn'), '#f0b429', true); break;
    case 'dawnloss': if (e.cost) { s('howl'); r.jolt(8); for (const p of e.at) r.ring(p.x, p.y - 20, 90, '#ff8a6b', 0.7); } break;
    case 'stolen': r.puff(e.x, e.y, 20, '#fffaf0', 170); s('howl', 0.09); r.jolt(6); r.text(e.x, e.y, tr('popStolen'), '#ff8a6b', true); break;
    case 'feast': r.jolt(14); s('howl', 0.2); r.text(e.x, e.y, tr('popFeast', { n: e.points }), '#ff8a6b', true); break;
    case 'bitefail': if (mode === 'hunt') { say(tr({ cool: 'biteCool', light: 'biteLight', far: 'biteFar' }[e.why]), 0.9); s('no'); } break; // between two players this stays secret
    case 'bite': if (mode === 'hunt') s('tap'); break;
    case 'slip': g.slipT = 5.5; break;
    case 'done': if (e.why === 'dawn') s('dawn'); if (e.why === 'caught') s('clear'); endT = 1.9; break;
    case 'over': endT = 0.5; break;
    case 'won': endT = 0.7; break;
    case 'night': if (g.cfg.reveal) s('moon'); break;
  }
}

// ---------- hints and bars ----------
function say(text, d) { msg = { text, t: d }; }
function setHint(text, hot = false) { if (hint.textContent !== text && text) hint.textContent = text; hint.classList.toggle('on', !!text); hint.classList.toggle('hot', hot); }
function hints(dt) {
  if (screen !== 'play' || paused || !panel.hidden) return setHint('');
  if (g.phase === 'replay') return replayCard();
  if (g.phase === 'slip') return setHint(tr('slip'));
  if (g.phase !== 'play') return setHint('');
  if (msg) { msg.t -= dt; if (msg.t > 0) return setHint(msg.text); msg = null; }
  if (mode === 'hunt') return setHint(g.nightT < 4 || g.slipT > 0 ? tr('huntShows') : '');
  if (mode === 'duel') return setHint('');
  if (g.night <= 3 && g.animals.some((a) => a.alarm > 0)) return setHint(tr('hintAlarm'), true);
  if (get('runs', 0) > 3) return setHint('');
  if (g.night === 2 && g.nightT > g.cfg.reveal + 1 && g.nightT < 12) return setHint(tr('hintCreep'));
  if (g.night > 1) return setHint('');
  const free = g.animals.filter((a) => a.state === 'free');
  if (g.nightT < 3.8) return setHint(tr('hintLook'));
  if (!input.moved) return setHint(tr(input.touch ? 'hintMoveTouch' : 'hintMoveMouse'));
  if (free.every((a) => a.kind === 'wolf')) return setHint(tr('hintKnown'));
  if (g.nightT < 14) return setHint(tr('hintPit'));
  if (g.nightT > 20 && g.nightT < 32) return setHint(tr('hintLight'));
  setHint('');
}
let hudKey = '';
function bars() {
  const play = screen === 'play' || screen === 'end'; hud.hidden = !play;
  const solo = mode === 'solo';
  actB.hidden = !(screen === 'play' && (solo || mode === 'duel') && (input.touch || solo) && panel.hidden);
  pad.hidden = !(screen === 'play' && ((mode === 'duel' && input.touch)));
  biteHunt();
  if (!play) return;
  const free = g.animals.filter((a) => a.state === 'free'), w = free.filter((a) => a.kind === 'wolf').length, sh = free.length - w;
  const key = [g.night, g.hearts, w, sh, g.score, g.streak, g.stolen, g.lives, mode, getLang(), match?.round].join();
  if (key !== hudKey) {
    hudKey = key;
    $('h-night').textContent = mode === 'duel' ? tr('duelRound', { n: match.round }) : tr('night', { n: g.night });
    const hearts = $('h-hearts'); hearts.hidden = !solo; hearts.setAttribute('aria-label', tr('hearts', { n: g.hearts }));
    hearts.replaceChildren(...Array.from({ length: MAX_HEARTS }, (_, i) => { const s = icon('heart'); if (i >= g.hearts) s.setAttribute('class', 'off'); return s; }));
    for (const [id, n, ic, t] of [['h-wolves', solo ? w : g.lives, 'wolf', solo ? 'wolvesLeft' : 'wolfLives'], ['h-sheep', sh, 'sheep', 'sheepLeft']]) { const e = $(id); e.replaceChildren(icon(ic), String(n)); e.setAttribute('aria-label', tr(t, { n })); }
    $('h-score').textContent = solo ? num(g.score) : mode === 'hunt' ? tr('huntQuota', { n: g.nightStolen, m: huntQuota(g.night) }) : tr('stolenLabel', { n: g.stolen });
    const m = $('h-mult'); m.hidden = !solo || multiplier(g) < 2; m.textContent = tr('streak', { n: multiplier(g) });
  }
  const left = Math.max(0, 1 - g.nightT / g.cfg.time), bar = $('h-dawn');
  bar.firstElementChild.style.transform = `scaleX(${left})`; bar.classList.toggle('late', left < 0.2); bar.setAttribute('aria-valuenow', Math.round(left * 100));
  actB.lastElementChild.style.transform = `scaleY(${g.dog.cool / DOGS[g.dogKind].cooldown})`;
  biteB.lastElementChild.style.transform = `scaleY(${(g.biteCool || 0) / 6})`;
}
function biteHunt() { // as the lone wolf the bite button sits where the bark button would be
  const want = screen === 'play' && mode === 'hunt' && panel.hidden, home = want ? stage : pad;
  if (biteB.parentElement !== home) home.append(biteB);
  biteB.style.cssText = want ? 'right:calc(var(--r) + 14px);bottom:calc(var(--b) + 14px);background:var(--red);color:var(--cream)' : '';
  biteB.hidden = mode !== 'duel' && !want;
}

function texts() {
  document.documentElement.lang = getLang(); document.title = tr('pageTitle');
  view.setAttribute('aria-label', tr('field')); r.labels = { fold: tr('fold'), pit: tr('pit') };
  $('b-pause').setAttribute('aria-label', tr('pause')); $('h-dawn').setAttribute('aria-label', tr('dawnIn'));
  $('pad-hint').textContent = tr('padHint'); pad.setAttribute('aria-label', tr('pad')); biteB.children[1].textContent = tr('bite');
  mute(); hudKey = '';
}
function mute() { document.body.classList.toggle('muted', muted); $('b-mute').setAttribute('aria-label', tr(muted ? 'unmute' : 'mute')); setMuted(muted); }

function layout() {
  const c = getComputedStyle(probe), px = (k) => parseFloat(c[k]) || 0, wide = g.layout === 'wide', touchDuel = mode === 'duel' && input.touch;
  stage.className = [g.layout, mode === 'duel' ? 'duel' : '', screen === 'title' ? 'menu' : ''].join(' ');
  const p = { t: px('paddingTop') + 60, r: px('paddingRight') + 5, b: px('paddingBottom') + 5, l: px('paddingLeft') + 5 };
  if (touchDuel) { if (wide) { p.r += 162; p.l += 78; } else p.b += 122; }
  r.resize(p);
  actB.firstElementChild.firstElementChild.setAttribute('href', '#i-' + g.dogKind); actB.children[1].textContent = tr('act_' + g.dogKind);
}

// ---------- loop ----------
function tick(now) { requestAnimationFrame(tick); if (!manual) frame(now); }
function frame(now) {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now;
  r.calm = calmMQ.matches;
  if (!paused) {
    if (hold > 0) hold -= dt;
    else {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        for (const a of g.animals) { a.px = a.x; a.py = a.y; } g.dog.px = g.dog.x; g.dog.py = g.dog.y;
        advance();
      }
    }
    if (endT > 0) { endT -= dt; if (endT <= 0) mode === 'solo' ? soloEnd(g.phase === 'won') : mode === 'hunt' ? huntEnd() : mode === 'duel' ? duelEnd() : title(); }
    if (screen === 'play') { ambience(dt); tinkle -= dt; if (g.bell !== null && tinkle <= 0 && g.phase === 'play') { const a = g.animals[g.bell]; if (a.state === 'free' && Math.hypot(a.vx, a.vy) > 40) sfx.tinkle(); tinkle = 0.45; } }
  }
  const first = mode === 'solo' && g.night === 1 && g.nightT < g.cfg.reveal + 0.4 && get('runs', 0) <= 3;
  const point = first && g.nightT > 0.5 ? (a) => a.kind === 'wolf' : null;
  const mark = mode === 'hunt' && (g.nightT < 4 || g.slipT > 0) || g.phase === 'done' ? (a) => a.me : null;
  r.draw(g, { alpha: paused || hold > 0 ? 1 : acc / STEP, dt: paused ? 0 : dt, hideAnimals: g.phase === 'card', point, mark, aim: screen === 'play' && (mode === 'solo' || mode === 'duel') && !input.useKeys ? input.aim(g) : null });
  hints(dt); bars();
}
function advance() {
  if (g.phase === 'card' && mode === 'solo') {
    if (shown !== 'c' + g.night) { shown = 'c' + g.night; nightCard(); }
    const seen = get('seen', []); // known news does not hold you up
    const known = g.cfg.news !== 'mix' && seen.includes(g.cfg.news) && get('runs', 0) > 2;
    if (g.phaseT > (known ? 2.6 : cardTime(g))) startPlay(g);
  }
  if (g.slipT > 0) g.slipT -= STEP;
  const was = g.phase, inp = mode === 'demo' ? ai.update(g, STEP) : input.read(g);
  if (mode === 'hunt') { const s = ai.update(g, STEP); inp.target = s.target; }
  if (g.phase === 'card' && mode !== 'solo') { g.phaseT += STEP; return; }
  step(g, inp);
  if (was === 'card' && g.phase === 'play') { hide(); if (mode === 'solo' && !get('seen', []).includes(g.cfg.news)) set('seen', [...get('seen', []), g.cfg.news]); }
  for (const e of g.events) react(e);
  g.events.length = 0;
}

// ---------- wiring ----------
$('b-pause').addEventListener('click', () => pause(true));
const toggleMute = () => { muted = !muted; set('muted', muted); wake(); mute(); };
$('b-mute').addEventListener('click', toggleMute);
actB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wake(); input.edge.act = true; });
biteB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wake(); input.edge.bite = true; });
addEventListener('pointerdown', wake, true); addEventListener('keydown', (e) => {
  wake();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (paused) pause(false); else pause(true); }
  if (e.code === 'KeyM') toggleMute();
}, true);
addEventListener('contextmenu', (e) => e.preventDefault());
for (const t of ['gesturestart', 'dblclick']) addEventListener(t, (e) => e.preventDefault());
addEventListener('resize', () => { const l = layoutNow(); if (l !== g.layout) { if (screen === 'title') return title(); if (mode === 'solo') setLayout(g, l); } layout(); });
document.addEventListener('visibilitychange', () => { last = 0; input.clear(); if (document.hidden) pause(true); });
Object.defineProperty(input, 'live', { get: () => screen === 'play' && !paused });

input.onDevice = () => { if (g) layout(); };
setLang(pickLang(get('lang', null), navigator.language));
if (!owned().includes(run.dog)) run.dog = 'fly';
title(); texts();
requestAnimationFrame(tick);
if (location.hostname === 'localhost') window.__game = { get g() { return g; }, input, r, Shepherd, get screen() { return screen; }, set manual(v) { manual = v; }, frame, startSolo, startHunt };
