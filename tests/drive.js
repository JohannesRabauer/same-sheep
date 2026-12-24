// Paste into the browser console on localhost: plays the real page with real pointer events, without waiting for frames.
(() => {
  const G = window.__game, v = document.getElementById('view'); let now = performance.now(); G.manual = true;
  window.errs = window.errs || []; if (!window.hooked) { window.hooked = 1; addEventListener('error', (e) => errs.push(e.message)); }
  const send = (t, x, y) => { const p = G.r.toScreen(x, y); v.dispatchEvent(new PointerEvent(t, { pointerType: 'mouse', pointerId: 1, clientX: p.x, clientY: p.y, bubbles: true })); };
  const ch = new MessageChannel(), breathe = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); }); // timers are throttled in a hidden tab
  const draw = G.r.draw.bind(G.r); let skip = 0, count = 0; G.r.draw = (g, o) => { if (!skip || count++ % skip === 0) draw(g, o); };
  window.fr = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60; G.frame(now); } };
  window.see = () => { const g = G.g; return `N${g.night} ${g.phase} t${g.nightT.toFixed(1)} h${g.hearts} s${g.score} x${g.streak} dog ${g.dog.x | 0},${g.dog.y | 0} | ` + g.animals.map((a) => (a.state !== 'free' ? null : `#${a.id} ${a.x | 0},${a.y | 0}${a.light > 0.5 ? ` [${a.kind}]` : ''}${a.alarm ? ' !!' : ''}`)).filter(Boolean).join('; ') + ` | light ${g.patches.map((p) => `${p.x | 0},${p.y | 0}`).join(' ')}${g.lantern ? ` lantern ${g.lantern.x | 0},${g.lantern.y | 0} ${g.lantern.on > 0 ? 'on' : g.lantern.cool > 0 ? 'cooling' : 'ready'}` : ''}`; };
  window.go = (pts, dur) => { const t0 = G.g.t, n = G.g.night; for (const [t, x, y, a] of [...pts, [dur]]) { while (G.g.t - t0 < t && G.g.night === n) fr(); if (x === undefined) break; send('pointermove', x, y); if (a) send('pointerdown', x, y); } return see(); };
  window.auto = async (skill, until, max = 60000) => {
    const ai = new G.Shepherd(skill, 7), log = []; let lt = G.g.t, lp = ''; skip = 8;
    for (let i = 0; i < max; i++) {
      const g = G.g; if (g.phase === 'card') { const b = document.querySelector('.gifts button') || document.querySelector('.gs-card .main'); if (b) { b.click(); } }
      const m = ai.update(g, Math.max(0, g.t - lt)); lt = g.t; const p = m.target || g.dog; send('pointermove', p.x, p.y); if (m.act) send('pointerdown', p.x, p.y);
      fr(); const k = G.screen + g.night + g.phase; if (k !== lp) { lp = k; log.push([k, g.t | 0, g.hearts, g.score].join(' ')); }
      if (until(G.g, G)) break;
      if (i % 60 === 59) await breathe();
    }
    skip = 0; fr(2);
    return [log.join(', '), 'errors: ' + errs.join()];
  };
})();
// Two people on one touch screen: a shepherd finger on the meadow, a wolf thumb on the pad.
window.duel = async (skill, wolfStyle, until, max = 9000) => {
  const G = window.__game, v = document.getElementById('view'), pad = document.getElementById('pad'), bite = document.getElementById('b-bite'), ai = new G.Shepherd(skill, 5), log = [];
  const { wolfBot } = window.bots, w = wolfBot(wolfStyle, 4);
  v.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 9, clientX: 200, clientY: 200, bubbles: true })); dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 9 })); window.fr(2);
  const r = pad.getBoundingClientRect(), ox = r.x + 70, oy = r.y + r.height / 2; let lt = G.g.t, lp = '', wait = 0;
  const ev = (el, t, id, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, bubbles: true }));
  const at = (p) => { const H = G.g.H, o = 46 / G.r.s; let f = p.y + o; if (f > H - 130) f = (p.y + o * H / 130) / (1 + o / 130); const s = G.r.toScreen(p.x, f); return [s.x, s.y]; }; // finger position that puts the dog on p
  ev(v, 'pointerdown', 11, ...at(G.g.dog)); ev(pad, 'pointerdown', 12, ox, oy);
  for (let i = 0; i < max; i++) {
    const g = G.g; if (until(g, G)) break;
    const m = ai.update(g, Math.max(0, g.t - lt)); lt = g.t; ev(v, 'pointermove', 11, ...at(m.target || g.dog));
    if (g.phase === 'play') { const k = w(g); ev(pad, 'pointermove', 12, ox + (k.wolf?.x || 0) * 42, oy + (k.wolf?.y || 0) * 42); if (k.bite) ev(bite, 'pointerdown', 13, 0, 0); }
    window.fr(); const k = g.phase + g.lives + ' stolen ' + g.stolen; if (k !== lp) { lp = k; log.push(k + ' t' + g.nightT.toFixed(0)); }
  }
  ev(v, 'pointerup', 11, 0, 0); ev(pad, 'pointerup', 12, 0, 0); return log.join(', ');
};
