import { PAL, INK, shadowPath, dogShadow, drawSheep, drawWolf, drawDog, drawGround, drawFence, emblem } from './art.js';

const FRAMES = 6, lerp = (a, b, t) => a + (b - a) * t;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// The moon stands low behind you: shadows fall away, up and to the right.
const SHEAR = 0.62, TALL = 1.32;

export class Renderer {
  constructor(el) { this.el = el; this.c = el.getContext('2d', { alpha: false }); this.fx = []; this.shake = 0; this.calm = false; this.labels = { fold: '', pit: '' }; this.key = ''; }

  resize(pad) { // pad: css pixels kept free for bars and buttons
    const r = this.el.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cw = r.width; this.ch = r.height; this.pad = pad;
    this.el.width = Math.round(r.width * this.dpr); this.el.height = Math.round(r.height * this.dpr);
    this.key = '';
  }

  fit(g) {
    const { pad } = this, w = this.cw - pad.l - pad.r, h = this.ch - pad.t - pad.b;
    this.s = Math.min(w / g.W, h / g.H);
    this.ox = pad.l + (w - g.W * this.s) / 2; this.oy = pad.t + (h - g.H * this.s) * (g.layout === 'tall' ? 0.25 : 0.5);
    const key = [g.layout, g.mods.includes('swap'), this.s.toFixed(4), this.ox | 0, this.oy | 0, this.cw, this.ch].join();
    if (key === this.key) return;
    this.key = key;
    const px = this.px = this.s * this.dpr, W = g.W * px, H = g.H * px;
    this.ground = {};
    for (const k of ['lit', 'dark']) { const c = canvas(W, H), x = c.getContext('2d'); x.scale(px, px); drawGround(x, g, PAL[k], k === 'lit'); this.ground[k] = c; }
    this.layer = canvas(W, H); this.mask = canvas(W / 4, H / 4);
    this.sprites = {};
    for (const k of ['lit', 'dark']) for (let f = 0; f < FRAMES; f++) {
      const c = canvas(84 * px, 60 * px), x = c.getContext('2d'); x.scale(px, px); x.translate(38, 54);
      drawSheep(x, PAL[k], f / FRAMES * 6.283); this.sprites[k + f] = c;
    }
    this.shadows = {};
    for (const k of ['sheep', 'ram', 'wolf']) this.shadows[k] = Array.from({ length: FRAMES }, (_, f) => shadowPath(k, f / FRAMES * 6.283));
    this.drawSurround(g);
  }

  drawSurround(g) { // dark wood around the meadow
    const c = this.back = canvas(this.el.width, this.el.height), x = c.getContext('2d'), d = this.dpr;
    x.scale(d, d); x.fillStyle = '#12211f'; x.fillRect(0, 0, this.cw, this.ch);
    let a = 9; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const n = this.cw * this.ch / 900;
    for (let i = 0; i < n; i++) {
      const px = r() * this.cw, py = (i / n) * (this.ch + 40), h = 26 + r() * 26;
      x.fillStyle = r() < 0.5 ? '#182c29' : '#15312c';
      x.beginPath(); x.moveTo(px, py - h); x.lineTo(px + h * 0.34, py); x.lineTo(px - h * 0.34, py); x.fill();
      x.strokeStyle = '#21413b'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py - h * 0.8); x.lineTo(px, py - 3); x.stroke();
    }
  }

  toWorld(cx, cy) { return { x: (cx - this.ox) / this.s, y: (cy - this.oy) / this.s }; }
  toScreen(x, y) { return { x: this.ox + x * this.s, y: this.oy + y * this.s }; }

  // ---- effects ----
  puff(x, y, n, color, speed = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (0.4 + Math.random()); this.fx.push({ k: 'puff', x, y: y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 4 + Math.random() * 6, color, t: 0, d: 0.5 + Math.random() * 0.5 }); } }
  text(x, y, s, color, big) { this.fx.push({ k: 'text', x, y: y - 46, s, color, big, t: 0, d: big ? 1.5 : 1 }); }
  ring(x, y, r, color, d = 0.4) { this.fx.push({ k: 'ring', x, y, r, color, t: 0, d }); }
  jolt(n) { if (!this.calm) this.shake = Math.max(this.shake, n); }

  draw(g, o) {
    this.fit(g);
    const { c, px, dpr } = this, al = o.alpha ?? 1, dt = o.dt;
    const pos = (a) => ({ x: lerp(a.px ?? a.x, a.x, al), y: lerp(a.py ?? a.y, a.y, al) });
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.back, 0, 0);
    this.shake = Math.max(0, this.shake - dt * 28);
    const sx = this.shake ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const X = Math.round((this.ox + sx) * dpr), Y = Math.round((this.oy + sy) * dpr);
    c.drawImage(this.ground.dark, X, Y);

    // moonlight: mask, then lit ground and shadows only where the mask lets them through
    const m = this.mask.getContext('2d'), ms = px / 4;
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, this.mask.width, this.mask.height); m.setTransform(ms, 0, 0, ms, 0, 0);
    const disc = (x, y, r, inner) => { const q = m.createRadialGradient(x, y, r * inner, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); m.fillStyle = q; m.beginPath(); m.arc(x, y, r, 0, 6.3); m.fill(); };
    for (const p of g.patches) for (const l of p.lobes) disc(p.x + Math.cos(l.a) * p.r * l.d, p.y + Math.sin(l.a) * p.r * l.d, p.r * l.s, 0.82);
    m.globalCompositeOperation = 'destination-out'; for (const f of g.fogs) disc(f.x, f.y, f.r, 0.6);
    m.globalCompositeOperation = 'source-over';
    if (g.lantern?.on > 0) disc(g.lantern.x, g.lantern.y, g.lantern.r * Math.min(1, g.lantern.on * 3), 0.82);
    const dog = pos(g.dog);
    if (g.lamp > 0) disc(dog.x, dog.y, 215 * Math.min(1, g.lamp * 5), 0.84);
    if (g.moon > 0) { m.fillStyle = `rgba(255,255,255,${g.moon})`; m.fillRect(0, 0, g.W, g.H); }

    const l = this.layer.getContext('2d');
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'copy'; l.drawImage(this.mask, 0, 0, this.layer.width, this.layer.height);
    l.globalCompositeOperation = 'source-in'; l.drawImage(this.ground.lit, 0, 0);
    l.globalCompositeOperation = 'source-atop'; l.fillStyle = INK;
    const seen = o.hideAnimals ? [] : g.animals.filter((a) => a.state === 'free' && !(g.phase === 'slip' && a.me && !g.dealt));
    const cast = (path, p, face, size) => { l.setTransform(px, 0, 0, px, p.x * px, p.y * px); l.transform(1, 0, -SHEAR, TALL, 0, 0); l.scale(face * size, size); l.fill(path); };
    l.globalAlpha = 0.9;
    for (const a of seen) if (a.light > 0.02) cast(this.shadows[a.kind][Math.floor(a.step / 9) % FRAMES], pos(a), a.face, a.lamb ? 0.72 : 1);
    if (!o.hideAnimals) cast(dogShadow(g.dog.run / 14), dog, g.dog.face, 0.95);
    l.globalAlpha = 1;
    c.drawImage(this.layer, X, Y);

    c.setTransform(px, 0, 0, px, X, Y);
    this.drawPens(c, g, o);
    if (g.lantern) this.drawLantern(c, g);
    drawFence(c, g, PAL.dark, -1e9, g.H * 0.45);
    if (!o.hideAnimals) {
      const list = seen.map((a) => ({ a, ...pos(a) })); list.push({ dog: true, ...dog }); list.sort((p, q) => p.y - q.y);
      for (const it of list) it.dog ? this.drawDogAt(c, g, it) : this.drawAnimal(c, g, it, o);
    }
    drawFence(c, g, PAL.dark, g.H * 0.45, 1e9);
    if (g.fogs.length) { c.save(); c.beginPath(); c.rect(0, 0, g.W, g.H); c.clip(); }
    for (const f of g.fogs) { const q = c.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.r); q.addColorStop(0, 'rgba(176,196,186,.4)'); q.addColorStop(0.6, 'rgba(176,196,186,.24)'); q.addColorStop(1, 'rgba(176,196,186,0)'); c.fillStyle = q; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.3); c.fill(); }
    if (g.fogs.length) c.restore();
    if (g.phase === 'dawn' || g.phase === 'clear') { c.fillStyle = `rgba(240,150,70,${Math.min(0.2, g.phaseT * 0.12)})`; c.fillRect(0, 0, g.W, g.H); }
    if (g.flashAge < 0 && g.phase === 'play' && !g.mods.includes('storm')) { const t = 1 + g.flashAge / 0.9; this.star(c, g, t); }
    if (g.phase === 'replay' && g.replay) this.drawReplay(c, g);
    if (g.phase === 'slip') { c.globalAlpha = Math.min(1, g.phaseT * 1.6, Math.max(0, 2.4 - g.phaseT) * 1.7); c.save(); c.beginPath(); c.rect(0, 0, g.W, g.H); c.clip(); c.fillStyle = '#12211f'; c.fillRect(0, 0, g.W, g.H); c.fillStyle = '#1d3834'; for (let i = 0; i < 9; i++) { const q = g.W * ((i * 0.37 + g.phaseT * 0.12) % 1.2) - g.W * 0.1; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(q + k * 52, g.H * ((i * 0.61) % 1) + (k % 2) * 22, 48, 0, 6.3); c.fill(); } } c.restore(); }
    this.drawFx(c, dt, o);
    if (o.aim && g.phase === 'play') { c.strokeStyle = 'rgba(255,250,240,.65)'; c.lineWidth = 2 / this.s; c.beginPath(); c.arc(o.aim.x, o.aim.y, 9 / this.s, 0, 6.3); c.stroke(); }
    c.setTransform(px, 0, 0, px, X, Y); c.strokeStyle = '#0d1817'; c.lineWidth = 5; c.strokeRect(0, 0, g.W, g.H);
  }

  star(c, g, t) {
    const x = g.W * (0.1 + 0.8 * t), y = g.H * (0.06 + 0.22 * t);
    const q = c.createLinearGradient(x, y, x - 190, y - 60); q.addColorStop(0, 'rgba(255,250,220,.95)'); q.addColorStop(1, 'rgba(255,250,220,0)');
    c.strokeStyle = q; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 190, y - 60); c.stroke();
    c.fillStyle = '#fffbe6'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 15, a = i * 0.628 + t * 3; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill();
  }

  drawAnimal(c, g, { a, x, y }, o) {
    const f = Math.floor(a.step / 9) % FRAMES, k = a.lamb ? 0.74 : 1;
    const hop = a.fear > 0.3 ? Math.abs(Math.sin(a.step / 13)) * 7 * a.fear : 0;
    const shiver = a.alarm > 0 ? Math.sin(g.t * 50) * 2 : 0;
    c.fillStyle = 'rgba(12,26,25,.34)'; c.beginPath(); c.ellipse(x, y, 23 * k, 7 * k, 0, 0, 6.3); c.fill();
    c.save(); c.translate(x + shiver, y - hop); c.scale(a.face * k, k);
    c.drawImage(this.sprites['dark' + f], -38, -54, 84, 60);
    if (a.light > 0.02) { c.globalAlpha = Math.min(1, a.light); c.drawImage(this.sprites['lit' + f], -38, -54, 84, 60); c.globalAlpha = 1; }
    c.restore();
    if (g.bell === a.id) {
      const by = y - hop - 14, bx = x + a.face * 17; c.fillStyle = '#f0b429'; c.strokeStyle = INK; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(bx - 9, by + 8); c.quadraticCurveTo(bx - 7, by - 9, bx, by - 9); c.quadraticCurveTo(bx + 7, by - 9, bx + 9, by + 8); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(bx, by + 10, 3, 0, 6.3); c.fill(); c.stroke();
    }
    if (a.alarm > 0) { // red triangle with a mark: shape and colour
      const ay = y - 82 - Math.abs(Math.sin(g.t * 6)) * 5; c.lineJoin = 'round'; c.fillStyle = '#d8472b'; c.strokeStyle = '#fffaf0'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, ay - 21); c.lineTo(x + 21, ay + 15); c.lineTo(x - 21, ay + 15); c.closePath(); c.stroke(); c.fill();
      c.fillStyle = '#fffaf0'; c.fillRect(x - 2.5, ay - 9, 5, 13); c.fillRect(x - 2.5, ay + 7, 5, 5);
      c.strokeStyle = '#d8472b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y - 22, 40, -1.57, -1.57 + 6.283 * a.alarm); c.stroke();
    }
    if (g.freeze > 0) { c.strokeStyle = 'rgba(200,226,232,.8)'; c.lineWidth = 2.5; c.setLineDash([5, 7]); c.beginPath(); c.ellipse(x, y - 2, 34, 14, 0, 0, 6.3); c.stroke(); c.setLineDash([]); }
    if (o.mark && o.mark(a)) { // "that is you": a tight ring and an arrow from above
      const ay = y - 66 - Math.abs(Math.sin(g.t * 5)) * 8; c.lineWidth = 5; c.strokeStyle = '#f0b429'; c.beginPath(); c.ellipse(x, y - 4, 38, 15, 0, 0, 6.3); c.stroke();
      c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(x, ay); c.lineTo(x - 17, ay - 24); c.lineTo(x + 17, ay - 24); c.closePath(); c.stroke(); c.fill();
    }
    if (o.point && o.point(a)) { c.strokeStyle = '#d8472b'; c.lineWidth = 5; c.setLineDash([13, 9]); c.lineDashOffset = -g.t * 30; c.beginPath(); c.ellipse(x + 22, y - 46, 62, 62, 0, 0, 6.3); c.stroke(); c.setLineDash([]); }
  }

  drawDogAt(c, g, { x, y }) {
    c.fillStyle = 'rgba(12,26,25,.4)'; c.beginPath(); c.ellipse(x, y, 22, 7, 0, 0, 6.3); c.fill();
    const lying = g.dog.still > 0.25;
    c.save(); c.translate(x, y); c.scale(g.dog.face * 1.08, 1.08 * (g.dog.act > 0.2 ? 1.12 : 1)); drawDog(c, g.dogKind, g.dog.run / 14, lying); c.restore();
  }

  drawLantern(c, g) {
    const l = g.lantern, on = l.on > 0, ready = !on && l.cool <= 0;
    if (ready) { c.strokeStyle = 'rgba(240,180,41,.75)'; c.lineWidth = 3; c.setLineDash([9, 9]); c.lineDashOffset = -g.t * 20; c.beginPath(); c.ellipse(l.x, l.y, 40, 24, 0, 0, 6.3); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x, l.y - 62); c.lineTo(l.x + 17, l.y - 62); c.stroke();
    c.strokeStyle = PAL.dark.woodHi; c.lineWidth = 5; c.stroke();
    c.fillStyle = on ? '#ffe08a' : ready ? '#d99a26' : '#4a544a'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.rect(l.x + 9, l.y - 56, 17, 22); c.fill(); c.stroke();
    if (on) { c.strokeStyle = '#f0b429'; c.lineWidth = 4; c.beginPath(); c.arc(l.x, l.y, 24, -1.57, -1.57 + 6.283 * l.on / 7); c.stroke(); }
  }

  drawPens(c, g, o) {
    for (const kind of ['fold', 'pit']) {
      const p = g.pens[kind], tx = -p.ny, ty = p.nx, ids = o.hideAnimals ? [] : g[kind];
      ids.forEach((id, i) => {
        const a = g.animals[id], col = i % 4, row = Math.floor(i / 4) % 3;
        const x = p.x - p.nx * (30 + row * 27) + tx * (col - 1.5) * 38, y = p.y - p.ny * (30 + row * 27) + ty * (col - 1.5) * 38 + 14;
        c.save(); c.translate(x, y); c.scale((i % 2 ? -1 : 1) * 0.6, 0.6);
        if (a.kind === 'wolf') { if (kind === 'pit') c.translate(0, 8 + Math.sin(g.t * 2 + i) * 4); drawWolf(c, kind === 'pit' ? PAL.dark : PAL.lit, 0); } else c.drawImage(this.sprites[(kind === 'pit' ? 'dark' : 'lit') + 0], -38, -54, 84, 60);
        c.restore();
      });
      // sign at the mouth: picture and word
      const side = -1, bx = p.x + p.nx * 20 + tx * side * (p.half + 78) * (p.nx ? 1 : 1), by = p.y + p.ny * 20 + ty * side * (p.half + 78);
      const x = p.nx ? p.x - p.nx * 53 : bx, y = p.nx ? p.y - p.half - 50 : by + (p.ny > 0 ? -62 : 34);
      const w = 124; c.fillStyle = kind === 'fold' ? '#f3e6c4' : '#1a2422'; c.strokeStyle = kind === 'fold' ? INK : '#d8472b'; c.lineWidth = 3.5;
      c.beginPath(); c.roundRect(x - w / 2, y - 23, w, 46, 6); c.fill(); c.stroke();
      emblem(c, kind, x - 41, y + 1, 0.85, kind === 'fold' ? INK : '#f3e6c4');
      c.fillStyle = kind === 'fold' ? INK : '#f3e6c4'; c.font = '700 23px Rockwell, "Roboto Slab", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.labels[kind], x + 17, y + 1.5, 80);
    }
  }

  drawReplay(c, g) {
    const r = g.replay, tr = r.track, t = Math.min(1, Math.max(0, (g.phaseT - 0.35) / 1.7));
    c.fillStyle = 'rgba(12,24,24,.62)'; c.fillRect(0, 0, g.W, g.H);
    if (!tr.length) return;
    const n = Math.max(1, Math.floor(tr.length * t));
    c.strokeStyle = '#f0b429'; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([2, 13]); c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(tr[i].x, tr[i].y - 10); c.stroke(); c.setLineDash([]);
    const ghost = (p, face) => {
      c.fillStyle = '#d3d8a6'; c.beginPath(); c.ellipse(p.x + 16, p.y - 30, 84, 74, 0, 0, 6.3); c.fill();
      c.save(); c.translate(p.x, p.y); c.transform(1, 0, -SHEAR, TALL, 0, 0); c.scale(face, 1); c.fillStyle = INK; c.fill(this.shadows[r.kind][0]); c.restore();
      c.save(); c.translate(p.x, p.y); c.scale(face, 1); c.drawImage(this.sprites.lit0, -38, -54, 84, 60); c.restore();
    };
    ghost(tr[0], tr[0].f);
    const e = tr[n - 1]; c.save(); c.translate(e.x, e.y); c.scale(e.f, 1); c.drawImage(this.sprites.lit0, -38, -54, 84, 60); c.restore();
    if (t >= 1) { c.save(); c.translate(e.x, e.y); c.scale(e.f, 1); if (r.kind === 'wolf') drawWolf(c, PAL.lit, 0); c.restore(); c.strokeStyle = '#d8472b'; c.lineWidth = 6; c.beginPath(); c.arc(e.x, e.y - 24, 52, 0, 6.3); c.stroke(); }
  }

  drawFx(c, dt) {
    this.fx = this.fx.filter((f) => (f.t += dt) < f.d);
    for (const f of this.fx) {
      const u = f.t / f.d; c.globalAlpha = Math.min(1, (1 - u) * 2);
      if (f.k === 'puff') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.96; f.vy = f.vy * 0.96 + 60 * dt; c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - u * 0.5), 0, 6.3); c.fill(); } else if (f.k === 'ring') { c.strokeStyle = f.color; c.lineWidth = 7 * (1 - u) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - (1 - u) ** 3), 0, 6.3); c.stroke(); } else {
        const size = Math.max(f.big ? 40 : 30, (f.big ? 22 : 16) / this.s), y = f.y - u * 34;
        c.font = `800 ${size}px Rockwell, "Roboto Slab", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const w = c.measureText(f.s).width / 2 + 8, W = (this.layer.width / this.px), x = Math.max(w, Math.min(W - w, f.x));
        c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = INK; c.strokeText(f.s, x, y); c.fillStyle = f.color; c.fillText(f.s, x, y);
      }
      c.globalAlpha = 1;
    }
  }
}
