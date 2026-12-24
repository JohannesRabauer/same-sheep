// Cut-paper artwork: every shape is drawn from code. Origin of an animal is the ground between its feet.
export const INK = '#2b1b33';
export const SHADE = '#1f1430'; // the shadow that tells the truth: the darkest thing on the moonlit grass
export const FONT = 'Rockwell, "Rockwell Nova", "Roboto Slab", "Noto Serif", Cambria, Georgia, serif';
export const PAL = {
  lit: { ground: '#80a5b5', cutA: '#6c92a5', cutB: '#97b9c4', wool: '#fff6e0', curl: '#c9b9b4', line: INK, face: '#6a5170', eye: '#fffdf4', mouth: '#c8576a', wood: '#a06a4a', woodHi: '#c98f62', straw: '#e6bd63', strawCut: '#c4943f', roof: '#b4432a', roofCut: '#7f2c28', pit: '#241a30', stone: '#8f93a6', stoneHi: '#b9bdcb', water: '#4b7696', petal: ['#fff6e0', '#e7a5b0'] },
  dark: { ground: '#2c4763', cutA: '#365474', cutB: '#253d57', wool: '#8d9dbb', curl: '#6b7b9c', line: '#1d1530', face: '#3d3355', eye: '#d5dcec', mouth: '#7a4260', wood: '#5a4a60', woodHi: '#74607a', straw: '#77704f', strawCut: '#5e5745', roof: '#7a3440', roofCut: '#55243a', pit: '#130d1f', stone: '#4d5876', stoneHi: '#647094', water: '#1f3450', petal: ['#5d7395', '#51668a'] },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Palettes between dark and lit, for faces that walk through the edge of the moonlight. */
const BETWEEN = Array.from({ length: 9 }, (_, i) => Object.fromEntries(['wool', 'curl', 'line', 'face', 'eye', 'mouth'].map((k) => {
  const [a, b] = [hex(PAL.dark[k]), hex(PAL.lit[k])]; return [k, `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * i / 8)).join()})`];
})));
export const palAt = (light) => BETWEEN[Math.max(0, Math.min(8, Math.round(light * 8)))];
export const DOG_PAL = {
  fly: { a: '#4a3f5c', b: '#fff6e0', c: '#c8324f' },
  bruno: { a: '#5b3420', b: '#f3dfb8', c: '#f0b429' },
  nell: { a: '#a5552b', b: '#f3dfb8', c: '#3f7f86' },
  jack: { a: '#c98f3d', b: '#fff0cf', c: '#31506b' },
};

function scallop(p, cx, cy, rx, ry, n, bump, from = 0) {
  for (let i = 0; i <= n; i++) {
    const a = from + (i / n) * Math.PI * 2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    if (!i) p.moveTo(x, y);
    else { const m = from + ((i - 0.5) / n) * Math.PI * 2; p.quadraticCurveTo(cx + Math.cos(m) * (rx + bump), cy + Math.sin(m) * (ry + bump), x, y); }
  }
  p.closePath();
}
function legs(p, xs, len, w, phase) {
  xs.forEach((x, i) => {
    const s = Math.sin(phase + (i % 2 ? Math.PI : 0)) * 4.5;
    p.moveTo(x - w, -len - 6); p.lineTo(x + w, -len - 6); p.lineTo(x + w + s, 0); p.lineTo(x - w + s, 0); p.closePath();
  });
}

// ---- shadow silhouettes, all facing right ----
export function shadowPath(kind, phase = 0) {
  const p = new Path2D();
  if (kind === 'wolf') {
    legs(p, [-20, -13, 12, 19], 17, 2.6, phase);
    p.moveTo(-24, -20); p.quadraticCurveTo(-24, -37, -6, -36); p.quadraticCurveTo(10, -36, 18, -44);
    // ears: two tall points
    p.lineTo(17, -51); p.lineTo(18, -70); p.lineTo(26, -56); p.lineTo(29, -57); p.lineTo(34, -71); p.lineTo(38, -52);
    // long snout
    p.lineTo(58, -43); p.lineTo(60, -39); p.lineTo(57, -36); p.lineTo(38, -35); p.quadraticCurveTo(30, -30, 24, -18); p.quadraticCurveTo(0, -10, -24, -20); p.closePath();
    // bushy tail
    p.moveTo(-20, -34); p.quadraticCurveTo(-34, -38, -46, -22); p.quadraticCurveTo(-50, -14, -45, -8); p.quadraticCurveTo(-30, -14, -20, -24); p.closePath();
    return p;
  }
  legs(p, [-17, -10, 10, 17], 10, 2.6, phase);
  scallop(p, 0, -26, 24, 15, 11, 7);
  p.moveTo(40, -34); p.ellipse(29, -34, 11, 9, 0.35, 0, 6.3);
  p.moveTo(24, -36); p.ellipse(19, -34, 7, 3.6, -0.5, 0, 6.3); // drooping ear
  if (kind === 'ram') { // a curled horn: points, but no snout
    p.moveTo(28, -42);
    p.bezierCurveTo(26, -62, 2, -62, 4, -46); p.bezierCurveTo(5, -36, 18, -36, 17, -45);
    p.bezierCurveTo(12, -41, 9, -45, 12, -49); p.bezierCurveTo(16, -54, 24, -50, 22, -38); p.closePath();
  }
  return p;
}
export function dogShadow(phase) {
  const p = new Path2D();
  legs(p, [-16, -10, 11, 17], 13, 2.4, phase);
  p.moveTo(-20, -18); p.quadraticCurveTo(-20, -30, 0, -29); p.lineTo(16, -33); p.lineTo(20, -43); p.lineTo(31, -42); p.lineTo(44, -34); p.lineTo(42, -29); p.lineTo(30, -28); p.quadraticCurveTo(24, -14, 10, -14); p.lineTo(-20, -14); p.closePath();
  p.moveTo(-18, -27); p.quadraticCurveTo(-34, -34, -37, -46); p.quadraticCurveTo(-28, -40, -16, -20); p.closePath();
  return p;
}

// ---- bodies ----
const dot = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); };
/** Body without the head, so that the head can look around. */
export function drawBody(c, pal, phase) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = pal.line; c.lineWidth = 3;
  const l = new Path2D(); legs(l, [-14, -7, 8, 15], 9, 2.3, phase); c.fillStyle = pal.face; c.stroke(l); c.fill(l);
  c.fillStyle = pal.wool; c.beginPath(); c.ellipse(-24, -25, 6, 5, 0, 0, 6.3); c.stroke(); c.fill();
  const b = new Path2D(); scallop(b, 0, -24, 21, 13, 11, 7); c.stroke(b); c.fill(b);
  c.strokeStyle = pal.curl; c.lineWidth = 2;
  for (const [x, y, r] of [[-13, -25, 4], [-3, -31, 4], [-4, -19, 4], [7, -25, 4]]) { c.beginPath(); c.arc(x, y, r, 0.3, 3.4); c.stroke(); }
}
/**
 * The face. mood: calm, graze, wary, scared, happy. look: where the pupils point (-1..1), already mirrored for the way the animal faces.
 * Sheep, rams and wolves get exactly the same face: only what everyone can see (dog, whistle, fright) may change it.
 */
export function drawHead(c, pal, mood = 'calm', look = { x: 0.6, y: 0 }, blink = false, chew = 0) {
  c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = pal.line; c.lineWidth = 2.6;
  c.translate(16, -28); if (mood === 'graze') { c.translate(3, 7); c.rotate(0.62 + Math.sin(chew) * 0.05); } else if (mood === 'scared') c.translate(-1, -4); else if (mood === 'wary') c.translate(0, -3);
  const ear = { calm: 0.5, graze: 0.3, wary: -0.55, scared: -1.0, happy: 0.1 }[mood];
  c.fillStyle = pal.face;
  for (const [ex, ey, turn] of [[-1, -1, Math.PI - ear], [20, -4, ear * 0.8]]) { c.save(); c.translate(ex, ey); c.rotate(turn); c.beginPath(); c.ellipse(6, 0, 8, 3.7, 0, 0, 6.3); c.stroke(); c.fill(); c.restore(); }
  c.beginPath(); c.ellipse(10, 0, 11.5, 10, 0.2, 0, 6.3); c.stroke(); c.fill();
  const t = new Path2D(); scallop(t, 6, -9, 8, 3.8, 6, 3); c.fillStyle = pal.wool; c.stroke(t); c.fill(t);
  const wide = mood === 'scared' ? 5 : mood === 'wary' ? 4.5 : 4;
  for (const ex of [6.5, 15]) {
    if (blink || mood === 'happy' || mood === 'graze') { c.strokeStyle = pal.eye; c.lineWidth = 2; c.beginPath(); c.arc(ex, mood === 'happy' ? 0 : -3, 3, mood === 'happy' ? 3.4 : 0.3, mood === 'happy' ? 6.0 : 2.8); c.stroke(); } else { dot(c, ex, -2, wide, pal.eye); dot(c, ex + look.x * (wide - 2.2), -2 + look.y * (wide - 2.2), mood === 'scared' ? 1.6 : 2.2, pal.line); }
  }
  if (mood === 'scared') { c.fillStyle = pal.mouth; c.beginPath(); c.ellipse(13, 6, 3.4, 2.8, 0, 0, 6.3); c.fill(); } else { c.strokeStyle = pal.eye; c.lineWidth = 1.6; c.beginPath(); if (mood === 'happy') c.arc(12, 3.5, 3.4, 0.2, 2.9); else { c.moveTo(10, 5.6); c.lineTo(15, 5.2 + Math.sin(chew) * 0.8); } c.stroke(); }
  c.restore();
}
export function drawSheep(c, pal, phase, mood, look) { drawBody(c, pal, phase); drawHead(c, pal, mood, look); }

/** A wolf without its disguise, a scrap of fleece still on its back. mood: grin, caught */
export function drawWolf(c, pal, phase, mood = 'grin') {
  const dim = pal === PAL.dark; c.save(); c.scale(0.92, 0.92); c.fillStyle = dim ? '#5a5f80' : '#7d809c'; c.strokeStyle = pal.line; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round';
  const p = shadowPath('wolf', phase); c.stroke(p); c.fill(p);
  c.fillStyle = dim ? '#a9adc4' : '#e9e4e4'; c.beginPath(); c.moveTo(38, -42); c.lineTo(57, -42); c.lineTo(58, -38); c.lineTo(38, -36); c.closePath(); c.fill();
  const f = new Path2D(); scallop(f, -6, -34, 14, 6, 7, 5); c.fillStyle = pal.wool; c.lineWidth = 3; c.stroke(f); c.fill(f);
  dot(c, 59, -41, 3, pal.line);
  if (mood === 'caught') { c.strokeStyle = pal.line; c.lineWidth = 2.6; for (const x of [29, 39]) { c.beginPath(); c.moveTo(x - 3, -51); c.lineTo(x + 3, -45); c.moveTo(x + 3, -51); c.lineTo(x - 3, -45); c.stroke(); } } else { for (const x of [29, 39]) { dot(c, x, -48, 4.4, '#f5c13d'); dot(c, x + 1.6, -47.5, 1.9, pal.line); } c.strokeStyle = pal.line; c.lineWidth = 2.6; c.beginPath(); c.moveTo(24, -54); c.lineTo(32, -51); c.moveTo(44, -53); c.lineTo(37, -51); c.stroke(); }
  c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(46, -37); c.lineTo(49, -32); c.lineTo(52, -37.5); c.fill();
  c.restore();
}

/** mood: calm, run, alert, bark, sleep, happy */
export function drawDog(c, kind, phase, lying, mood = 'calm', look = { x: 0.6, y: 0 }) {
  const k = DOG_PAL[kind], line = '#1d1530'; c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = line;
  if (lying) c.translate(0, 9);
  const l = new Path2D(); legs(l, [-14, -8, 10, 16], lying ? 3 : 12, 2.6, lying ? 0 : phase); c.fillStyle = k.b; c.stroke(l); c.fill(l);
  const wag = Math.sin(phase * 0.5) * (mood === 'happy' ? 11 : 4);
  c.fillStyle = k.a; c.beginPath(); c.moveTo(-17, -26); c.quadraticCurveTo(-33, -30 + wag, -37, -44 + wag); c.quadraticCurveTo(-25, -40, -14, -18); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = k.b; c.beginPath(); c.moveTo(-32, -37 + wag); c.lineTo(-37, -44 + wag); c.lineTo(-28, -41 + wag); c.fill();
  c.fillStyle = k.a; c.beginPath(); c.moveTo(-20, -17); c.quadraticCurveTo(-21, -30, -2, -29); c.lineTo(16, -32); c.quadraticCurveTo(26, -16, 12, -13); c.lineTo(-18, -12); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = k.b; c.beginPath(); c.moveTo(13, -30); c.quadraticCurveTo(24, -20, 14, -12); c.quadraticCurveTo(6, -18, 13, -30); c.fill();
  // head
  c.save(); c.translate(20, -34); if (mood === 'sleep') { c.translate(3, 10); c.rotate(0.35); } else if (mood === 'alert') c.translate(0, -3); else if (mood === 'bark') c.rotate(-0.22);
  c.fillStyle = k.a; const up = mood === 'alert' || mood === 'bark' ? 5 : mood === 'run' ? -5 : 0;
  for (const [x, w] of [[-3, 0], [8, 0]]) { c.beginPath(); c.moveTo(x - 4, -5); c.lineTo(x - 3 - (up < 0 ? 7 : 0), -15 - up); c.lineTo(x + 5, -7); c.closePath(); c.stroke(); c.fill(); }
  const open = mood === 'bark' ? 6 : mood === 'run' || mood === 'happy' ? 3 : 0;
  if (open) { c.fillStyle = '#c8576a'; c.beginPath(); c.moveTo(8, 4); c.lineTo(20, 4); c.quadraticCurveTo(20, 6 + open * 1.4, 13, 6 + open); c.closePath(); c.stroke(); c.fill(); }
  c.fillStyle = k.a; c.beginPath(); c.ellipse(4, -1, 12, 10, 0.1, 0, 6.3); c.stroke(); c.fill();
  c.fillStyle = k.b; c.beginPath(); c.ellipse(15, 1.5, 9, 5.2, 0.1, 0, 6.3); c.stroke(); c.fill(); c.beginPath(); c.ellipse(7, -5, 3.2, 7, 0.2, 0, 6.3); c.fill();
  dot(c, 23, -1, 2.8, line);
  if (mood === 'sleep') { c.lineWidth = 2; c.strokeStyle = line; for (const x of [2, 11]) { c.beginPath(); c.arc(x, -3, 3, 0.3, 2.8); c.stroke(); } } else for (const x of [2, 11]) { dot(c, x, -3.5, 4.4, line); dot(c, x, -3.5, 3.6, '#fffdf4'); dot(c, x + look.x * 1.5, -3.5 + look.y * 1.5, 2, line); }
  c.restore();
  c.strokeStyle = line; c.lineWidth = 7; c.beginPath(); c.moveTo(12, -29); c.lineTo(18, -23); c.stroke(); c.strokeStyle = k.c; c.lineWidth = 4; c.stroke();
  c.restore();
}

/** The goose that guards the fold. honk 0..1 */
export function drawGoose(c, honk) {
  c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3; c.translate(0, honk > 0 ? -Math.abs(Math.sin(honk * 18)) * 7 : 0);
  c.strokeStyle = '#e08a2c'; c.beginPath(); c.moveTo(-3, -6); c.lineTo(-3, 0); c.lineTo(2, 0); c.moveTo(5, -6); c.lineTo(5, 0); c.lineTo(10, 0); c.stroke(); c.strokeStyle = INK;
  c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(-20, -20); c.quadraticCurveTo(-8, -3, 8, -8); c.quadraticCurveTo(16, -14, 12, -28); c.quadraticCurveTo(9, -40, 16, -42); c.quadraticCurveTo(22, -40, 19, -28); c.lineTo(19, -26); c.quadraticCurveTo(22, -8, 6, -5); c.quadraticCurveTo(-14, -2, -20, -20); c.closePath(); c.stroke(); c.fill();
  c.beginPath(); c.moveTo(-8, -17); if (honk > 0) c.lineTo(-20, -40); c.quadraticCurveTo(-2, -24, 6, -16); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = '#e08a2c'; c.beginPath(); c.moveTo(20, -40); c.lineTo(31, -38 - (honk > 0 ? 4 : 0)); c.lineTo(21, -35); if (honk > 0) { c.lineTo(30, -31); c.lineTo(20, -33); } c.closePath(); c.stroke(); c.fill(); dot(c, 17, -38.5, 1.7, INK);
  c.restore();
}

function rand(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

export function drawGround(c, g, pal, lit) {
  const r = rand(77), { W, H } = g;
  c.fillStyle = pal.ground; c.fillRect(0, 0, W, H);
  c.lineCap = 'round';
  // the carver's strokes follow the lie of the land
  for (let i = 0; i < W * H / 1100; i++) {
    const x = r() * W, y = r() * H, a = Math.sin(x / 170) * 0.5 + Math.cos(y / 130) * 0.6, len = 8 + r() * 20;
    c.strokeStyle = r() < 0.6 ? pal.cutA : pal.cutB; c.lineWidth = 1.2 + r() * 2;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2 - 3, x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
  }
  for (let i = 0; i < W * H / 9000; i++) {
    const x = 20 + r() * (W - 40), y = 24 + r() * (H - 40);
    c.strokeStyle = pal.cutA; c.lineWidth = 2.4;
    for (const k of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + k * 0.5, y); c.lineTo(x + k * 1.3, y - 9 + Math.abs(k) * 0.4); c.stroke(); }
    if (i % 4 === 0) { c.fillStyle = pal.petal[i % 8 ? 0 : 1]; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 9 + Math.cos(k * 1.257) * 3, y - 6 + Math.sin(k * 1.257) * 3, 2, 0, 6.3); c.fill(); } }
  }
  // a puddle at the edge: under the clouds it is black, in the moonlight the moon lies in it
  const wx = W - 96, wy = H - 58; c.lineWidth = 3; c.strokeStyle = pal.line; c.fillStyle = pal.water; c.beginPath(); c.ellipse(wx, wy, 62, 27, -0.05, 0, 6.3); c.fill(); c.stroke();
  if (lit) { c.fillStyle = '#fff6e0'; c.beginPath(); c.ellipse(wx - 8, wy, 25, 14, 0, 0, 6.3); c.fill(); c.strokeStyle = pal.water; c.lineWidth = 2.5; for (const [x, y, l] of [[-24, 5, 30], [-4, -4, 26]]) { c.beginPath(); c.moveTo(wx + x, wy + y); c.lineTo(wx + x + l, wy + y); c.stroke(); } } else { c.strokeStyle = pal.cutA; c.lineWidth = 2; c.beginPath(); c.moveTo(wx - 24, wy + 6); c.lineTo(wx + 2, wy + 6); c.stroke(); }
  drawPen(c, g.pens.fold, pal, 'fold', r); drawPen(c, g.pens.pit, pal, 'pit', r);
}

function drawPen(c, p, pal, kind, r) {
  c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.ny, p.nx)); // +x points out of the pen
  const h = p.half, d = p.depth;
  if (kind === 'fold') {
    c.fillStyle = pal.straw; c.fillRect(-d, -h, d, h * 2);
    c.strokeStyle = pal.strawCut; c.lineWidth = 2;
    for (let i = 0; i < 60; i++) { const x = -d + r() * (d - 14), y = -h + 6 + r() * (h * 2 - 12), a = r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); c.stroke(); }
    c.fillStyle = pal.roof; c.fillRect(-d, -h - 6, 26, h * 2 + 12);
    c.strokeStyle = pal.roofCut; c.lineWidth = 2.5; for (let y = -h; y < h + 6; y += 11) { c.beginPath(); c.moveTo(-d + 3, y); c.lineTo(-d + 22, y); c.stroke(); }
  } else {
    c.fillStyle = pal.stone; c.fillRect(-d, -h, d, h * 2);
    c.fillStyle = pal.pit; c.beginPath(); c.ellipse(-d / 2 - 8, 0, d / 2 - 8, h - 12, 0, 0, 6.3); c.fill();
    c.strokeStyle = pal.stoneHi; c.lineWidth = 3;
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; c.beginPath(); c.moveTo(-d / 2 - 8 + Math.cos(a) * (d / 2 - 5), Math.sin(a) * (h - 9)); c.lineTo(-d / 2 - 8 + Math.cos(a) * (d / 2 + 3), Math.sin(a) * (h - 1)); c.stroke(); }
  }
  c.strokeStyle = pal.line; c.lineWidth = 3; c.strokeRect(-d, -h, d, h * 2); c.restore();
}

export function drawFence(c, g, pal, y0, y1) {
  for (const [kind, p] of Object.entries(g.pens)) {
    const tx = -p.ny, ty = p.nx, posts = [];
    for (const s of [-1, 1]) {
      const cx = p.x + tx * s * p.half, cy = p.y + ty * s * p.half;
      const wx = cx + p.nx * 58 + tx * s * 41, wy = cy + p.ny * 58 + ty * s * 41;
      posts.push([[cx - p.nx * p.depth, cy - p.ny * p.depth], [cx - p.nx * 60, cy - p.ny * 60], [cx, cy], [wx, wy]]);
    }
    for (const line of posts) {
      const mid = (line[0][1] + line[3][1]) / 2; if (mid < y0 || mid >= y1) continue;
      c.lineCap = 'round';
      for (const [dy, w] of [[-9, 5], [-19, 5]]) {
        c.strokeStyle = pal.line; c.lineWidth = w + 3; c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))); c.stroke();
        c.strokeStyle = kind === 'fold' ? pal.woodHi : pal.stoneHi; c.lineWidth = w; c.stroke();
      }
      for (const [x, y] of line) { c.fillStyle = pal.line; c.fillRect(x - 6, y - 28, 12, 31); c.fillStyle = kind === 'fold' ? pal.wood : pal.stone; c.fillRect(x - 4, y - 26, 8, 27); }
    }
  }
}

export function emblem(c, kind, x, y, s, color) { // heads for the signs, head-on
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color; const p = new Path2D();
  if (kind === 'pit') { p.moveTo(-14, -16); p.lineTo(-6, -7); p.lineTo(6, -7); p.lineTo(14, -16); p.lineTo(13, 0); p.lineTo(4, 14); p.lineTo(-4, 14); p.lineTo(-13, 0); p.closePath(); } else {
    scallop(p, 0, -5, 10, 7, 8, 4); p.moveTo(8, 4); p.ellipse(0, 4, 8, 10, 0, 0, 6.3); p.moveTo(-8, 2); p.ellipse(-13, 3, 6, 3, -0.4, 0, 6.3); p.moveTo(19, 3); p.ellipse(13, 3, 6, 3, 0.4, 0, 6.3);
  }
  c.fill(p); c.restore();
}
