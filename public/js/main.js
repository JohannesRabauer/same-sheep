import { createGame, step, STEP, DOGS, FEAST, MAX_HEARTS, WOLF_LIVES, multiplier, startPlay, goOn, nextHunt, setLayout, huntQuota, takeGift } from './sim.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Shepherd, huntSkill } from './ai.js';
import { sfx, wake, setMuted, ambience } from './sound.js';
import { tr, num, setLang, getLang } from './strings.js';
import { get, set } from './store.js';
import { GOALS, DOG_NEEDS, checkpointFor, rankOf, dogsFor, newlyDone, nearest, summary, dailyKey, dailySetup } from './goals.js';
import { shadowPath, drawDog, drawSheep, drawBody, drawHead, drawWolf, drawGoose, PAL, INK, SHADE } from './art.js';
import * as series from './series.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), view = $('view'), hud = $('hud'), panel = $('panel'), hint = $('hint'), actB = $('b-act'), biteB = $('b-bite'), pad = $('pad'), sides = $('sides');
const calmMQ = matchMedia('(prefers-reduced-motion: reduce)');
const r = new Renderer(view), input = new Input(view, pad, r);
const probe = document.createElement('div');
probe.style.cssText = 'position:absolute;visibility:hidden;padding:var(--t) var(--r) var(--b) var(--l)'; stage.append(probe);

let g, ai = null, screen = 'title', mode = 'solo', daily = null, acc = 0, last = 0, hold = 0, paused = false, muted = series.getMuted(get('muted', false)), endT = 0;
let run = { dog: get('dog', 'fly') }, match = null, msg = null, tinkle = 0, browse = null, shown = '', unlockedNow = [], manual = false, heartUp = false, cardT = 0, tally = [0, 0, 0], first = 2;

const layoutNow = () => (innerWidth > innerHeight ? 'wide' : 'tall');
const seedNow = () => (Math.random() * 4294967296) >>> 0;
const best = (k = 'solo') => get('best', {})[k] || 0;

// ---------- small DOM helper ----------
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'on') e.addEventListener('click', () => { wake(); sfx.tap(); v(); }); else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (v !== false && v !== undefined) e.setAttribute(k, v);
  e.append(...kids.filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
const btn = (label, on, cls = '') => h('button', { type: 'button', class: 'gs-btn ' + cls, on }, label);
const iconBtn = (html, label, on) => h('button', { type: 'button', class: 'gs-btn icon', 'aria-label': label, html, on });
const card = (...kids) => h('div', { class: 'gs-card' }, ...kids), wide = (...kids) => h('div', { class: 'gs-card wide' }, ...kids);
const title_ = (t) => h('h2', { class: 'gs-title small' }, t), para = (t, cls = 'gs-tag') => h('p', { class: cls }, t), row = (...k) => h('div', { class: 'gs-row' }, ...k);
function icon(id) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.append(u); return s; }
/** guard: the card wakes up a moment later, so that a key still held from the game cannot press it */
function show(node, guard = false) {
  panel.replaceChildren(node); panel.hidden = false; panel.classList.toggle('scene', screen === 'title'); node.scrollTop = 0;
  const main = node.querySelector('.main') || node.querySelector('button'), focus = () => main?.focus({ preventScroll: true, focusVisible: false });
  if (guard) { node.inert = true; setTimeout(() => { node.inert = false; if (node.isConnected) focus(); }, 600); } else focus();
}
const hide = () => { panel.hidden = true; panel.replaceChildren(); document.activeElement?.blur?.(); };

function picture(w, hh, paint, k = 2) { const c = h('canvas', { 'aria-hidden': 'true' }); c.width = w * k; c.height = hh * k; const x = c.getContext('2d'); x.scale(k, k); paint(x); return c; }
/** A strip of moonlit meadow with animals and their shadows. */
const strip = (kinds, w = 360, hh = 112, scale = 1) => picture(w, hh, (x) => kinds.forEach((k, i) => {
  x.save(); x.translate(w * (i + 0.5) / kinds.length - 20 * scale, hh - 9); x.scale(scale, scale);
  x.save(); x.transform(1, 0, -0.62, 1.32, 0, 0); x.fillStyle = SHADE; x.fill(shadowPath(k)); x.restore();
  drawSheep(x, PAL.lit, 0, 'calm', { x: 0.4, y: 0.2 }); x.restore();
}));
const dogCanvas = (kind) => picture(76, 62, (x) => { x.translate(37, 56); x.scale(0.98, 0.98); drawDog(x, kind, 0, false, 'happy'); });
const logo = () => picture(58, 52, (x) => { x.translate(19, 48); x.scale(0.56, 0.56); x.save(); x.transform(1, 0, -0.5, 1.05, 0, 0); x.fillStyle = INK; x.fill(shadowPath('wolf')); x.restore(); drawSheep(x, PAL.lit, 0, 'calm', { x: -0.4, y: 0.4 }); });
const giftArt = (k) => picture(64, 56, (x) => {
  x.translate(28, 50); const bell = () => { x.fillStyle = '#f5c13d'; x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(5, -8); x.quadraticCurveTo(7, -22, 14, -22); x.quadraticCurveTo(21, -22, 23, -8); x.closePath(); x.fill(); x.stroke(); };
  if (k === 'goose') { x.scale(1.05, 1.05); drawGoose(x, 0.4); } else if (k === 'rested') { x.scale(0.85, 0.85); drawDog(x, run.dog, 0, true, 'sleep'); } else if (k === 'leader') { x.scale(0.95, 0.95); drawSheep(x, PAL.lit, 0, 'happy'); bell(); } else if (k === 'wool') { x.scale(1.15, 1.15); drawBody(x, PAL.lit, 0); x.scale(0.9, 0.9); drawHead(x, PAL.lit, 'happy'); } else {
    x.fillStyle = INK; x.beginPath(); x.arc(4, -22, 25, 0, 6.3); x.fill();
    if (k === 'flies') for (const [px, py, r] of [[-8, -30, 4], [8, -38, 3], [14, -20, 5], [-2, -12, 3], [2, -25, 3.4]]) { x.fillStyle = '#e9e07a'; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); } else { x.strokeStyle = PAL.lit.woodHi; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(-6, 0); x.lineTo(-6, -40); x.lineTo(8, -40); x.stroke(); x.fillStyle = '#ffe08a'; x.beginPath(); x.rect(1, -35, 14, 18); x.fill(); }
  }
});
const mark = (n) => h('span', { class: 'mark', html: series.ICONS['player' + n] });
const player = (n) => tr('player' + n);

// ---------- title ----------
const done = () => get('goals', []);
const owned = () => dogsFor(done().length);
const furthest = () => get('far', done().includes('ten') ? 10 : get('late', false) ? 6 : 1); // before this was saved, the goals tell
const gate = () => checkpointFor(furthest());

function title() {
  screen = 'title'; daily = null; match = null; paused = false; browse = browse || run.dog; tally = [0, 0, 0]; first = 2;
  demo(); renderTitle();
}
/** The computer plays behind the menu; when it is done, it starts again without closing the card you are reading. */
function demo() {
  mode = 'demo'; endT = 0; msg = null;
  g = createGame({ seed: seedNow(), layout: layoutNow(), dog: 'fly', night: 4 }); ai = new Shepherd('strong', 3); startPlay(g); g.moon = 0;
  r.fx = []; input.clear(); layout();
}
function langRow(redraw) {
  return h('div', { class: 'gs-lang', role: 'group', 'aria-label': tr('lang') }, ...['de', 'en'].map((l) => h('button', { type: 'button', 'aria-pressed': String(getLang() === l), 'aria-label': l === 'de' ? 'Deutsch' : 'English', lang: l, on: () => { setLang(l); series.setLang(l); set('lang', l); texts(); redraw(); } }, l.toUpperCase())));
}
function renderTitle() {
  const dogs = Object.keys(DOG_NEEDS), have = owned(), ok = have.includes(browse), from = gate();
  const turn = (d) => { browse = dogs[(dogs.indexOf(browse) + d + 4) % 4]; if (have.includes(browse)) { run.dog = browse; set('dog', browse); } renderTitle(); panel.querySelector(d < 0 ? '.dogs button:first-child' : '.dogs button:last-child').focus(); };
  const sound = iconBtn(series.ICONS[muted ? 'soundOff' : 'soundOn'], tr(muted ? 'soundOff' : 'soundOn'), () => { toggleMute(); renderTitle(); });
  const node = h('div', { class: 'gs-card title' },
    h('h1', { class: 'gs-title' }, logo(), 'Same Sheep'), para(tr('tagline')), h('gs-legal', { game: 'same-sheep' }),
    best() ? para(tr('bestLine', { n: best() }) + ' · ' + tr('rank_' + rankOf(furthest())), 'gs-note') : null,
    h('div', { class: 'dogs' + (ok ? '' : ' locked'), role: 'group', 'aria-label': tr('chooseDog') },
      h('button', { type: 'button', on: () => turn(-1), 'aria-label': tr('prevDog') }, '‹'), dogCanvas(browse),
      h('div', { 'aria-live': 'polite' }, h('b', {}, tr('dog_' + browse) + (ok ? '' : ` (${tr('locked')})`)), h('span', {}, ok ? tr('dogText_' + browse) : tr('unlockAt', { n: DOG_NEEDS[browse] }))),
      h('button', { type: 'button', on: () => turn(1), 'aria-label': tr('nextDog') }, '›')),
    btn(tr('play'), () => startSolo(), 'main'),
    row(btn(tr('two'), duelIntro), btn(tr('daily'), dailyIntro)),
    row(btn(tr('goals'), goalsScreen), btn(tr('help'), () => helpScreen(renderTitle))),
    row(from ? btn(tr('startAt', { n: from }), () => startSolo({ night: from })) : null, btn(tr('hunt'), startHunt)),
    h('div', { class: 'gs-foot' }, langRow(renderTitle), sound, btn(tr('more'), () => series.openMoreGames('same-sheep', getLang()))));
  show(node);
}
function goalsScreen() {
  const d = done();
  show(wide(title_(tr('goals')), para(tr('goalsText'), 'gs-note'), h('ul', { class: 'gs-goals two' }, ...GOALS.map((k) => h('li', { class: d.includes(k) ? 'done' : '' }, tr('goal_' + k)))), para(tr('goalsCount', { n: d.length, m: GOALS.length })), btn(tr('back'), renderTitle, 'main')));
}
function helpScreen(back) {
  show(wide(title_(tr('help')),
    h('div', { class: 'legend' }, ...[['sheep', 'legendSheep'], ['wolf', 'legendWolf'], ['ram', 'legendRam']].map(([k, t]) => h('div', {}, strip([k], 150, 112, 1), tr(t)))),
    h('ol', { class: 'helps' }, ...[1, 2, 3, 4, 5, 6].map((i) => h('li', {}, tr('help' + i)))),
    h('h3', {}, tr('helpKeysTitle')), h('ul', { class: 'helps' }, ...['helpKeysTouch', 'helpKeysMouse', 'helpKeysKeys'].map((k) => h('li', {}, tr(k)))), btn(tr('back'), back, 'main')));
}
const dogName = (d) => tr('dog_' + d);
function dailyIntro() {
  const today = dailyKey(new Date()), o = dailySetup(today), d = get('daily', {});
  show(card(title_(tr('dailyTitle')), h('p', { class: 'gs-new' }, tr('dailyMotto', { motto: tr('news_' + o.motto) })), para(tr('newsText_' + o.motto)), para(tr('dailyText', { dog: dogName(o.dog) }), 'gs-note'),
    d.key === today ? para(tr('dailyBest', { n: d.score }), 'gs-note') : null, btn(tr('play'), () => startSolo({ daily: today }), 'main'), btn(tr('back'), renderTitle)));
}

// ---------- starting ----------
function begin(opts) {
  hide(); r.fx = []; acc = 0; hold = 0; paused = false; endT = 0; msg = null; shown = ''; input.clear(); input.mode = mode; unlockedNow = [];
  g = createGame({ layout: layoutNow(), ...opts }); screen = 'play'; layout();
}
function startSolo({ night = 1, daily: d = null } = {}) {
  mode = 'solo'; daily = d; ai = null;
  const o = d ? dailySetup(d) : { seed: seedNow(), dog: run.dog, checkpoint: night > 1 };
  run.night = night; begin({ mode, night, ...o }); set('runs', get('runs', 0) + 1); if (night === 1) sfx.moon();
}
function startHunt() { mode = 'hunt'; run.huntNights = 0; begin({ mode, seed: seedNow() }); huntAi(); huntCard(); }
function huntAi() { ai = new Shepherd(huntSkill(g.night), seedNow()); }
function huntCard() {
  show(card(title_(g.night === 1 ? tr('huntNews') : tr('night', { n: g.night })), h('div', { class: 'reveal' }, strip(['sheep', 'wolf', 'sheep'])), para(tr('huntText', { n: huntQuota(g.night) })), btn(tr('go'), () => { hide(); startPlay(g); }, 'main')));
}
/** Who does what with which keys. Player 1 is always on the left, player 2 on the right. */
function roles() {
  const w = wolfPlayer(), t = input.touch;
  return h('div', { class: 'sides' }, ...[1, 2].map((n) => { const wolf = n === w;
    return h('div', { class: 'p' + n }, h('b', {}, mark(n), player(n)), wolf ? strip(['wolf'], 120, 84, 0.78) : picture(120, 84, (x) => { x.translate(54, 72); x.scale(1.3, 1.3); drawDog(x, 'fly', 0, false, 'run'); }), h('strong', {}, tr(wolf ? 'duelWolf' : 'duelShepherd')), h('span', {}, tr(wolf ? 'duelWolfText' : 'duelShepherdText')),
      h('em', {}, t ? tr(wolf ? 'duelTouchWolf' : 'duelTouchShepherd') : tr('keys' + n) + (wolf ? '' : ' ' + tr('orMouse')))); }));
}
function duelIntro() {
  if (!match) match = { round: 1, first, seed: seedNow(), scores: [], caught: [] };
  show(wide(title_(tr('two')), roles(), para(tr('duelRules')), para(tr('duelMore', { n: FEAST }), 'gs-note'), row(btn(tr('back'), title), btn(tr('go'), duelRound, 'main'))));
}
function duelRound() { // both rounds share one sky; who hides where is dealt afresh
  mode = 'duel'; ai = null; input.wolfIs = r.wolf = wolfPlayer(); r.herder = 3 - input.wolfIs;
  begin({ mode, seed: match.seed, round: match.round, target: match.round === 2 ? match.scores[match.first] : null }); startPlay(g);
}
const wolfPlayer = () => (match.round === 1 ? match.first : 3 - match.first);
const stole = (n, k) => tr(k === 0 ? 'stolenNone' : k === 1 ? 'stolenOne' : 'stolenBy', { p: player(n), n: k });

// ---------- cards between nights ----------
function giftCard() {
  show(card(title_(tr('giftTitle')), h('div', { class: 'gifts' }, ...g.offer.map((k) => h('button', { type: 'button', class: 'gs-btn', on: () => { takeGift(g, k); sfx.saved(); nightCard(); } }, giftArt(k), h('span', {}, h('b', {}, tr('gift_' + k)), h('small', {}, tr('giftText_' + k)))))), para(tr('giftText'), 'gs-note')), true);
}
const listed = (l) => l.filter((m) => m !== 'hungry' && m !== g.cfg.news).map((m) => tr('mod_' + m)).join(', ');
function nightCard() {
  const gained = heartUp; heartUp = false;
  const c = g.cfg, n = c.sheep + c.wolves, kinds = { rams: ['sheep', 'ram', 'wolf'], hungry: ['wolf', 'sheep'], pack: ['wolf', 'wolf', 'sheep', 'wolf'] }[c.news], also = g.night > 10 ? listed(c.mods) : '';
  show(card(para(tr('night', { n: g.night }), 'gs-label mid'), title_(tr('news_' + c.news)), gained ? h('p', { class: 'gs-new' }, tr('popHeart')) : null, kinds ? h('div', { class: 'reveal' }, strip(kinds)) : null, para(tr('newsText_' + c.news)), also ? para(tr('also', { list: also })) : null,
    para(c.wolves === 1 ? tr('wolfTonight', { n }) : tr('wolvesTonight', { w: c.wolves, n }), 'gs-note'), btn(tr('go'), () => { startPlay(g); hide(); }, 'main')), true);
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
const fresh_ = (t) => h('p', { class: 'gs-new' }, t);
const awardLines = (fresh) => [...fresh.map((k) => para(tr('goalDone', { goal: tr('goal_' + k) }), 'gs-tag good')), ...unlockedNow.map((d) => fresh_(tr('unlocked', { name: dogName(d) })))];
const goalLine = (fresh, near) => (!fresh.length && near ? para(tr('nextGoal', { goal: tr('goal_' + near) }), 'gs-note') : null);

/** What was within reach: the kindest reason to play again. */
function nearly() {
  const w = g.animals.filter((a) => a.kind === 'wolf' && (a.state === 'free' || a.state === 'late')).length, n = g.night + 1;
  return g.lost.why === 'dawn' || w > 3 || !w ? null : w === 1 ? tr('nearOne', { n }) : tr('nearMany', { w, n });
}
function soloEnd(won) {
  const s = summary(g, !!daily), k = daily ? 'daily' : g.startNight > 1 ? 'late' : 'solo';
  let old = 0;
  if (daily) { const d = get('daily', {}); old = d.key === daily ? d.score : 0; if (g.score > old) set('daily', { key: daily, score: g.score }); } else old = saveBest(k, g.score);
  const far = furthest(), wasGate = gate(); if (!daily && g.night > far) set('far', g.night);
  const rankUp = rankOf(furthest()) > rankOf(far), opened = gate() > wasGate, all = g.sorted + g.wrongs, close = won ? null : nearly();
  const fresh = award(s), near = nearest(s, done());
  const share = tr(daily ? 'shareDaily' : 'shareRun', { date: daily, n: g.night, s: g.score, w: g.stats.wolves });
  won ? sfx.won() : sfx.over();
  const copyB = btn(tr('copy'), async () => { let ok = true; try { await navigator.clipboard.writeText(share + ' ' + location.href.split(/[?#]/)[0]); } catch { ok = false; } copyB.textContent = tr(ok ? 'copied' : 'copyFail'); });
  screen = 'end';
  show(card(
    title_(won ? tr('won') : tr('reached', { n: g.night })), para(won ? tr('wonText') : tr('over_' + g.lost.why)),
    h('div', {}, h('div', { class: 'gs-result' }, num(g.score)), para(tr('score'), 'gs-note')),
    g.score > old ? fresh_(tr('newBest')) : para(tr('nearBest', { n: old - g.score })),
    rankUp ? fresh_(tr('newRank', { rank: tr('rank_' + rankOf(furthest())) })) : null,
    close ? para(close, 'gs-tag strong') : null, all > 2 ? para(tr('sortedLine', { a: g.sorted, b: all })) : null,
    ...awardLines(fresh), opened ? para(tr('unlockedStart', { n: gate() }), 'gs-tag good') : null, won ? null : goalLine(fresh, near), para(tr('goalsCount', { n: done().length, m: GOALS.length }), 'gs-note'),
    won ? btn(tr('goOn'), () => { hide(); goOn(g); screen = 'play'; layout(); }, 'main') : btn(tr('again'), () => startSolo({ night: g.startNight, daily }), 'main'), row(btn(tr(won ? 'finish' : 'menu'), title), copyB)), true);
}
function huntEnd() {
  const w = g.result.why, need = huntQuota(g.night), ok = w !== 'caught' && g.nightStolen >= need;
  if (ok) run.huntNights++;
  const fresh = award({ huntNights: run.huntNights }), old = ok ? 0 : saveBest('hunt', g.stolen);
  if (!ok) sfx.over(); else sfx.clear();
  screen = 'end';
  show(card(title_(tr('done_' + w)),
    para(w === 'caught' ? tr('huntCaught') : (w === 'feast' ? tr('huntFeast') + ' ' : '') + (ok ? tr('huntNext') : tr('huntFail', { n: need - g.nightStolen }))),
    h('div', { class: 'gs-result' }, num(g.stolen)), para(tr('huntTotal', { n: g.stolen }), 'gs-note'),
    ok ? null : g.stolen > old ? fresh_(tr('newBest')) : para(tr('bestLine', { n: old })), ok ? null : para(tr('huntOver', { n: run.huntNights })), ...awardLines(fresh),
    ok ? btn(tr('nextNight'), () => { nextHunt(g); unlockedNow = []; endT = 0; shown = ''; screen = 'play'; huntAi(); huntCard(); layout(); }, 'main') : btn(tr('again'), startHunt, 'main'), btn(tr('menu'), title)), true);
}
function duelEnd() {
  const p = wolfPlayer(), q = 3 - p; match.scores[p] = g.stolen; match.caught[p] = WOLF_LIVES - g.lives;
  screen = 'end';
  if (match.round === 1) {
    const happened = g.result.why; match.round = 2; input.wolfIs = q;
    return show(wide(title_(tr('done_' + happened)), para(stole(p, g.stolen), 'gs-tag strong'), roles(), para(tr('toBeat', { p: player(q), n: g.stolen + 1 }), 'gs-tag strong'), btn(tr('swap'), duelRound, 'main')), true);
  }
  const [, a, b] = match.scores, [, ca, cb] = match.caught, win = a !== b ? (a > b ? 1 : 2) : ca !== cb ? (ca < cb ? 1 : 2) : 0;
  if (win) tally[win]++; first = 3 - match.first; // next time the other one starts as the wolf
  const fresh = award({ duels: 1 }); sfx.won();
  show(card(h('h2', { class: 'gs-title small' }, win ? mark(win) : null, win ? tr('winner', { p: player(win) }) : tr('draw')),
    h('div', { class: 'gs-result duo' }, mark(1), `${a} : ${b}`, mark(2)), para(a === b ? (win ? tr('tieCaught', { p: player(win) }) : tr('drawText')) : tr('done_' + g.result.why)),
    tally[1] + tally[2] > 1 ? para(tr('tally', { a: tally[1], b: tally[2] })) : null, ...awardLines(fresh),
    btn(tr('rematch'), () => { match = { round: 1, first, seed: seedNow(), scores: [], caught: [] }; duelRound(); }, 'main'), btn(tr('menu'), title)), true);
}
function pause(on) {
  if (screen !== 'play' || on === paused || (on && !panel.hidden)) return;
  paused = on; input.clear();
  const again = () => { paused = false; if (mode === 'duel') { match = { round: 1, first: match.first, seed: seedNow(), scores: [], caught: [] }; duelRound(); } else if (mode === 'hunt') startHunt(); else startSolo({ night: g.startNight, daily }); };
  if (on) {
    const draw = () => show(card(title_(tr('pause')), g.gifts.length ? para(g.gifts.map((k) => tr('gift_' + k)).join(', '), 'gs-note') : null, btn(tr('resume'), () => pause(false), 'main'), btn(tr('restart'), again), btn(tr('help'), () => helpScreen(draw)), btn(tr('menu'), title), h('div', { class: 'gs-foot' }, langRow(draw), iconBtn(series.ICONS[muted ? 'soundOff' : 'soundOn'], tr(muted ? 'soundOff' : 'soundOn'), () => { toggleMute(); draw(); }))));
    draw();
  }
  else { hide(); last = 0; }
}

// ---------- events to picture and sound ----------
function react(e) {
  const quiet = mode === 'demo', S = quiet ? {} : sfx, s = (k, ...a) => { if (!quiet) S[k](...a); };
  switch (e.type) {
    case 'fold': if (!e.home) { r.puff(e.x, e.y, 6, '#fff6e0', 80); if (e.points) r.text(e.x, e.y, '+' + e.points, '#fff6e0'); } s('fold', e.home ? 0 : g.streak); break;
    case 'pit': r.tumble(g, e, g.pit.at(-1)); r.puff(e.x, e.y, 14, '#fff6e0', 190); r.ring(e.x, e.y, 120, '#f5c13d', 0.5); r.jolt(9); if (!quiet) hold = 0.13; s('pit', g.streak); if (e.points) r.text(e.x, e.y, e.dark >= 10 ? tr('popDark', { n: e.points }) : '+' + num(e.points), '#f5c13d', true); break;
    case 'alpha': r.puff(e.x, e.y, 26, '#fff6e0', 230); r.jolt(14); s('howl', 0.2); r.text(e.x, e.y, tr('popAlpha'), '#ffa08c', true); break;
    case 'act': if (e.kind === 'fly') { r.ring(e.x, e.y - 15, 270, '#fff6e0', 0.45); s('bark'); } else if (e.kind === 'jack') { r.ring(e.x, e.y, 700, '#c8e2e8', 0.7); s('whistle'); } else if (e.kind === 'nell') { s('bell'); const a = g.animals[e.id]; r.ring(a.x, a.y - 20, 60, '#f5c13d'); } else s('lamp'); break;
    case 'notready': s('no'); break;
    case 'alarm': s('alarm'); break;
    case 'saved': s('saved'); r.text(e.x, e.y, tr('popSaved', { n: e.points }), '#c4ecc8'); break;
    case 'eaten': r.puff(e.x, e.y, 20, '#fff6e0', 170); r.jolt(12); s('howl'); r.text(e.x, e.y, tr('popEaten'), '#ffa08c', true); break;
    case 'wolfinfold': r.jolt(12); s('wrong'); s('howl', 0.1); r.text(e.x, e.y, tr('popWrongFold'), '#ffa08c', true); break;
    case 'sheepinpit': r.jolt(10); s('wrong'); s('bleat', 0.8); r.text(e.x, e.y, tr('popWrongPit'), '#ffa08c', true); break;
    case 'wrongpit': r.jolt(8); s('wrong'); r.text(e.x, e.y, tr('popWrongPit'), '#ffa08c', true); break;
    case 'trio': s('saved'); r.text(e.x, e.y - 40, tr('popTrio', { n: e.points }), '#c4ecc8', true); break;
    case 'star': s('star'); say(tr('hintStar'), 1.8); break;
    case 'gust': s('gust'); if (g.night <= 12 || daily) say(tr('hintGust'), 1.6); break;
    case 'late': s('bleat', 0.9); s('bleat', 1.2); say(tr('hintLate'), 2.6); break;
    case 'goose': s('honk'); r.jolt(9); r.puff(e.x, e.y, 14, '#fff6e0', 170); r.text(e.x, e.y, tr('popGoose'), '#f5c13d', true); r.ring(e.x, e.y - 20, 80, '#c8324f', 0.8); say(tr('hintGoose'), 2.6); break;
    case 'awake': s('bark'); break;
    case 'hunger': s('howl', 0.1); say(tr('duelHintHunger'), 3); break;
    case 'storm': s('thunder'); say(tr('hintStorm'), 1.5); break;
    case 'lantern': r.ring(e.x, e.y - 40, 150, '#f5c13d', 0.5); s('lantern'); break;
    case 'clear': s('clear'); r.text(g.W / 2, g.H / 2, tr('popClear'), '#f5c13d', true); if (!g.mistakes && !quiet) r.text(g.W / 2, g.H / 2 + 70, tr('popPerfect'), '#c4ecc8', true); break;
    case 'heart': heartUp = true; s('saved'); break; // shown on the next card
    case 'dawn': s('dawn'); r.text(g.W / 2, g.H / 2, tr('popDawn'), '#f5c13d', true); break;
    case 'dawnloss': if (e.cost) { s('howl'); r.jolt(8); for (const p of e.at) r.ring(p.x, p.y - 20, 90, '#ffa08c', 0.7); } break;
    case 'stolen': r.puff(e.x, e.y, 20, '#fff6e0', 170); s('howl', 0.09); r.jolt(6); r.text(e.x, e.y, tr('popStolen'), '#ffa08c', true); break;
    case 'feast': r.jolt(14); s('howl', 0.2); r.text(e.x, e.y, tr('popFeast', { n: e.points }), '#ffa08c', true); break;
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
  hint.classList.toggle('replay', g.phase === 'replay');
  if (screen !== 'play' || paused || !panel.hidden) return setHint('');
  if (g.phase === 'replay') return replayCard();
  if (g.phase === 'slip') return setHint(tr('slip'));
  if (g.phase !== 'play') return setHint('');
  if (msg) { msg.t -= dt; if (msg.t > 0) return setHint(msg.text); msg = null; }
  if (mode === 'hunt') return setHint(g.nightT < 4 || g.slipT > 0 ? tr('huntShows') : '');
  if (mode === 'duel') {
    const t = g.nightT; if (g.hold > 0) return setHint(tr('duelHintFind'));
    if (match.round > 1 || tally[1] + tally[2] > 0) return setHint('');
    return setHint(t < 10 ? tr('duelHintLook') : t < 17 ? tr('duelHintBite') : '');
  }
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
  const play = screen === 'play' || screen === 'end', solo = mode === 'solo', live = screen === 'play' && panel.hidden; hud.hidden = $('h-dawn').hidden = !play;
  actB.hidden = !(live && g.phase !== 'replay' && (solo || (mode === 'duel' && input.touch)));
  pad.hidden = !(screen === 'play' && mode === 'duel' && input.touch); sides.hidden = !(live && mode === 'duel' && !input.touch);
  biteHunt();
  if (!play) return;
  const free = g.animals.filter((a) => a.state === 'free' || a.state === 'late'), w = free.filter((a) => a.kind === 'wolf').length, sh = free.length - w;
  const key = [g.night, g.hearts, w, sh, g.score, g.streak, g.stolen, g.lives, mode, getLang(), match?.round, input.touch, g.nightStolen].join();
  if (key !== hudKey) {
    hudKey = key;
    $('h-night').textContent = mode === 'duel' ? tr('duelRound', { n: match.round }) : tr('night', { n: g.night });
    const hearts = $('h-hearts'); hearts.hidden = !solo; hearts.setAttribute('aria-label', tr('hearts', { n: g.hearts }));
    hearts.replaceChildren(...Array.from({ length: MAX_HEARTS }, (_, i) => { const s = icon('heart'); if (i >= g.hearts) s.setAttribute('class', 'off'); return s; }));
    for (const [id, n, ic, t] of [['h-wolves', solo ? w : g.lives, 'wolf', solo ? 'wolvesLeft' : 'wolfLives'], ['h-sheep', sh, 'sheep', 'sheepLeft']]) { const e = $(id); e.replaceChildren(icon(ic), String(n)); e.setAttribute('aria-label', tr(t, { n })); }
    const goal = mode === 'hunt' ? huntQuota(g.night) : mode === 'duel' && g.target !== null ? g.target : null, got = mode === 'hunt' ? g.nightStolen : g.stolen, sc = $('h-score');
    sc.textContent = solo ? num(g.score) : goal === null ? num(got) : `${got} / ${goal}`; sc.setAttribute('aria-label', solo ? tr('score') + ': ' + num(g.score) : goal === null ? tr('stolenLabel', { n: got }) : tr('stolenOf', { n: got, m: goal })); sc.classList.toggle('stolen', !solo);
    const m = $('h-mult'); m.hidden = !solo || multiplier(g) < 2; m.textContent = tr('streak', { n: multiplier(g) });
    if (mode === 'duel') { const wp = wolfPlayer(); sides.replaceChildren(...[1, 2].map((n) => h('div', { class: 'p' + n }, mark(n), h('div', {}, h('b', {}, tr(n === wp ? 'duelWolf' : 'duelShepherd')), h('span', {}, tr('keys' + n))), h('i')))); $('pad-hint').replaceChildren(mark(wp), tr('padHint')); }
  }
  const left = Math.max(0, 1 - g.nightT / g.cfg.time), bar = $('h-dawn');
  bar.firstElementChild.style.transform = `scaleX(${left})`; bar.classList.toggle('late', left < 0.2); bar.setAttribute('aria-valuenow', Math.round(left * 100));
  const bite = (g.biteCool || 0) / (g.biteWait || 6), trick = g.dog.cool / (g.dog.wait || DOGS[g.dogKind].cooldown);
  actB.lastElementChild.style.transform = `scaleY(${trick})`; biteB.lastElementChild.style.transform = `scaleY(${bite})`;
  if (!sides.hidden) [...sides.children].forEach((e, i) => { e.lastElementChild.style.transform = `scaleX(${i + 1 === wolfPlayer() ? bite : trick})`; });
}
function biteHunt() { // as the lone wolf the bite button sits where the trick button would be
  const want = screen === 'play' && mode === 'hunt' && panel.hidden, home = want ? stage : pad;
  if (biteB.parentElement !== home) home.append(biteB);
  biteB.classList.toggle('lone', want); biteB.hidden = mode !== 'duel' && !want;
}

function texts() {
  document.documentElement.lang = getLang(); document.title = tr('pageTitle');
  view.setAttribute('aria-label', tr('field')); r.labels = { fold: tr('fold'), pit: tr('pit') };
  $('b-pause').setAttribute('aria-label', tr('pause')); $('h-dawn').setAttribute('aria-label', tr('dawnIn'));
  pad.setAttribute('aria-label', tr('pad')); biteB.children[1].textContent = tr('bite');
  $('b-pause').innerHTML = series.ICONS.pause; mute(); hudKey = '';
}
function mute() { const b = $('b-mute'); b.innerHTML = series.ICONS[muted ? 'soundOff' : 'soundOn']; b.setAttribute('aria-label', tr(muted ? 'soundOff' : 'soundOn')); b.setAttribute('aria-pressed', String(!muted)); setMuted(muted); }

function layout() {
  const c = getComputedStyle(probe), px = (k) => parseFloat(c[k]) || 0, w = g.layout === 'wide', duel = mode === 'duel', touchDuel = duel && input.touch, demo = screen === 'title';
  const safe = { t: px('paddingTop'), r: px('paddingRight'), b: px('paddingBottom'), l: px('paddingLeft') }, W = innerWidth, H = innerHeight;
  const fit = (p) => Math.min((W - p.l - p.r) / g.W, (H - p.t - p.b) / g.H);
  const add = (t, rr, b, l) => ({ t: safe.t + t, r: safe.r + rr, b: safe.b + b, l: safe.l + l });
  let p = demo ? add(12, 6, 6, 6) : add(66, 6, 76, 6), side = false;
  const wolfOne = duel && input.wolfIs === 1; input.across = touchDuel && !w && wolfOne;
  if (touchDuel) p = w ? add(56, wolfOne ? 82 : 146, 8, wolfOne ? 146 : 82) : wolfOne ? add(56 + 70, 6, 112, 6) : add(56 + 112, 6, 76, 6);
  else if (w && !demo && H < 520) { const q = add(22, 116, 48, 116); if (fit(q) > fit(p)) { p = q; side = !duel; } if (duel) p = add(56, 6, 62, 6); }
  stage.className = ['gs', g.layout, duel ? 'duel' : '', demo ? 'menu' : '', side ? 'side' : '', touchDuel ? 'touch' : '', duel ? 'w' + input.wolfIs : ''].join(' ');
  r.resize(p); r.fit(g);
  const st = stage.style, set_ = (k, v) => st.setProperty(k, Math.round(v) + 'px'); set_('--fx', r.ox); set_('--fy', r.oy); set_('--fw', g.W * r.s); set_('--fb', r.oy + g.H * r.s);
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
    if (endT > 0) { endT -= dt; if (endT <= 0) mode === 'solo' ? soloEnd(g.phase === 'won') : mode === 'hunt' ? huntEnd() : mode === 'duel' ? duelEnd() : demo(); }
    if (screen === 'play') { ambience(dt); tinkle -= dt; if (g.bell !== null && tinkle <= 0 && g.phase === 'play') { const a = g.animals[g.bell]; if (a.state === 'free' && Math.hypot(a.vx, a.vy) > 40) sfx.tinkle(); tinkle = 0.45; } }
  }
  const first = mode === 'solo' && g.night === 1 && g.nightT < g.cfg.reveal + 0.4 && get('runs', 0) <= 3;
  const point = first && g.nightT > 0.5 ? (a) => a.kind === 'wolf' : null;
  const mine = mode === 'hunt' && (g.nightT < 4 || g.slipT > 0) || g.phase === 'done' ? (a) => a.me : null;
  r.draw(g, { alpha: paused || hold > 0 ? 1 : acc / STEP, dt: paused ? 0 : dt, hideAnimals: g.phase === 'card', point, mark: mine, aim: screen === 'play' && (mode === 'solo' || mode === 'duel') && !input.useKeys ? input.aim(g) : null });
  hints(dt); bars();
}
function advance() {
  if (g.phase === 'card' && mode === 'solo') {
    if (shown !== 'c' + g.night) { shown = 'c' + g.night; if (g.offer) giftCard(); else nightCard(); }
    const seen = get('seen', []); // known news does not hold you up
    const known = seen.includes(g.cfg.news) && get('runs', 0) > 2;
    if (!g.offer && known) { cardT += STEP; if (cardT > 2.8) startPlay(g); } else cardT = 0;
  }
  if (mode === 'demo' && g.offer) takeGift(g, g.offer[0]);
  if (g.slipT > 0) g.slipT -= STEP;
  const was = g.phase, inp = mode === 'demo' ? ai.update(g, STEP) : input.read(g);
  if (mode === 'hunt') { const s = ai.update(g, STEP); inp.target = s.target; }
  if (g.phase === 'card' && mode === 'demo') { startPlay(g); g.moon = 0; return; }
  if (g.phase === 'card' && mode !== 'solo') { g.phaseT += STEP; return; }
  step(g, inp);
  if (was === 'card' && g.phase === 'play') { hide(); if (mode === 'solo' && !get('seen', []).includes(g.cfg.news)) set('seen', [...get('seen', []), g.cfg.news]); }
  for (const e of g.events) react(e);
  g.events.length = 0;
}

// ---------- wiring ----------
$('b-pause').addEventListener('click', () => pause(true));
function toggleMute() { muted = !muted; set('muted', muted); series.setMuted(muted); wake(); mute(); }
$('b-mute').addEventListener('click', () => { toggleMute(); $('b-mute').blur(); }); // otherwise Enter and space would press it again during play
actB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wake(); input.edge.act = true; });
biteB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wake(); input.edge.bite = true; });
addEventListener('pointerdown', wake, true); addEventListener('keydown', (e) => {
  wake();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (paused) pause(false); else pause(true); }
  if (e.code === 'KeyM') toggleMute();
}, true);
addEventListener('contextmenu', (e) => e.preventDefault());
for (const t of ['gesturestart', 'dblclick']) addEventListener(t, (e) => e.preventDefault());
addEventListener('resize', () => { const l = layoutNow(); if (l !== g.layout) { if (screen === 'title') return demo(); if (mode === 'solo') setLayout(g, l); } layout(); });
document.addEventListener('visibilitychange', () => { last = 0; input.clear(); if (document.hidden) pause(true); });
Object.defineProperty(input, 'live', { get: () => screen === 'play' && !paused });

input.onDevice = () => { if (g) layout(); };
setLang(series.getLang(get('lang', null)));
if (!owned().includes(run.dog)) run.dog = 'fly';
title(); texts();
requestAnimationFrame(tick);
if (location.hostname === 'localhost') window.__game = { get g() { return g; }, input, r, Shepherd, get screen() { return screen; }, set manual(v) { manual = v; }, frame, startSolo, startHunt, giftCard, end: soloEnd };
