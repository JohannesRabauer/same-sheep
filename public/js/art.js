// Linocut artwork: every shape is cut from code. Origin of an animal is the ground between its feet.
export const INK = '#1b2e2f';
export const PAL = {
  lit: { ground: '#d3d8a6', cutA: '#b2bd82', cutB: '#e8eac6', wool: '#fffaf0', curl: '#cdbf9f', line: '#22312f', face: '#40353a', eye: '#fffaf0', wood: '#94602f', woodHi: '#c08a4c', straw: '#e9c56a', strawCut: '#c79a3d', roof: '#bb4a2c', roofCut: '#8f3520', pit: '#2a2622', stone: '#a7a68e', stoneHi: '#cfceb2' },
  dark: { ground: '#24453f', cutA: '#2f5850', cutB: '#1b3733', wool: '#93aaa6', curl: '#6f8885', line: '#142523', face: '#1f2d2e', eye: '#c9d6cf', wood: '#54503a', woodHi: '#6e6a4c', straw: '#6f6c42', strawCut: '#57552f', roof: '#7c3d31', roofCut: '#592c27', pit: '#0f1716', stone: '#4c625b', stoneHi: '#5f776e' },
};
export const DOG_PAL = {
  fly: { a: '#2b2a2e', b: '#fffaf0', c: '#d8472b' },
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
export function drawSheep(c, pal, phase) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = pal.line; c.lineWidth = 2.4;
  const l = new Path2D(); legs(l, [-14, -7, 8, 15], 9, 2.3, phase); c.fillStyle = pal.face; c.fill(l);
  const b = new Path2D(); scallop(b, 0, -24, 21, 13, 11, 7); c.fillStyle = pal.wool; c.fill(b); c.stroke(b);
  c.strokeStyle = pal.curl; c.lineWidth = 2; // knife cuts in the wool
  for (const [x, y, r] of [[-13, -25, 4], [-3, -31, 4], [-4, -19, 4], [8, -25, 4], [-14, -15, 3], [6, -14, 3]]) { c.beginPath(); c.arc(x, y, r, 0.3, 3.4); c.stroke(); }
  c.fillStyle = pal.face; c.strokeStyle = pal.line; c.lineWidth = 2;
  c.beginPath(); c.ellipse(26, -29, 9.5, 7.6, 0.4, 0, 6.3); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(17.5, -29, 6, 3, -0.6, 0, 6.3); c.fill(); c.stroke();
  const t = new Path2D(); scallop(t, 20, -36, 6, 3.4, 5, 3); c.fillStyle = pal.wool; c.fill(t); c.lineWidth = 1.6; c.stroke(t);
  c.fillStyle = pal.eye; c.beginPath(); c.arc(28, -31, 1.9, 0, 6.3); c.fill();
}
export function drawWolf(c, pal, phase) {
  c.save(); c.scale(0.92, 0.92); c.fillStyle = pal === PAL.lit ? '#6f7a80' : '#46585b'; c.strokeStyle = pal.line; c.lineWidth = 2.4; c.lineJoin = 'round';
  const p = shadowPath('wolf', phase); c.stroke(p); c.fill(p);
  c.fillStyle = '#f0b429'; c.beginPath(); c.ellipse(36, -46, 3, 1.8, 0.4, 0, 6.3); c.fill();
  c.restore();
}
export function drawDog(c, kind, phase, lying, dark) {
  const k = DOG_PAL[kind], line = '#14201f'; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = line;
  if (lying) { c.translate(0, 9); }
  const l = new Path2D(); legs(l, [-14, -8, 10, 16], lying ? 3 : 12, 2.6, lying ? 0 : phase); c.fillStyle = k.b; c.stroke(l); c.fill(l);
  c.fillStyle = k.a; const w = Math.sin(phase * 0.5) * 4;
  c.beginPath(); c.moveTo(-17, -26); c.quadraticCurveTo(-33, -30 + w, -37, -44 + w); c.quadraticCurveTo(-25, -40, -14, -18); c.closePath(); c.stroke(); c.fill();
  c.beginPath(); c.moveTo(-20, -17); c.quadraticCurveTo(-21, -30, -2, -29); c.lineTo(16, -32); c.quadraticCurveTo(26, -16, 12, -13); c.lineTo(-18, -12); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = k.b; c.beginPath(); c.moveTo(13, -30); c.quadraticCurveTo(24, -20, 14, -12); c.quadraticCurveTo(6, -18, 13, -30); c.fill();
  c.fillStyle = k.a; c.beginPath(); c.moveTo(14, -34); c.lineTo(17, -46); c.lineTo(23, -42); c.lineTo(31, -41); c.lineTo(43, -33); c.quadraticCurveTo(42, -27, 32, -27); c.quadraticCurveTo(18, -25, 14, -34); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = k.b; c.beginPath(); c.moveTo(29, -40); c.lineTo(43, -33); c.quadraticCurveTo(41, -27, 32, -28); c.closePath(); c.fill();
  c.fillStyle = line; c.beginPath(); c.arc(42, -33, 2.2, 0, 6.3); c.fill(); c.beginPath(); c.arc(28, -36, 1.9, 0, 6.3); c.fill();
  c.strokeStyle = k.c; c.lineWidth = 4; c.beginPath(); c.moveTo(13, -31); c.lineTo(20, -24); c.stroke();
  if (dark) { /* the dog stays bright so that you always find it */ }
}

function rand(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

export function drawGround(c, g, pal, lit) {
  const r = rand(77), { W, H } = g;
  c.fillStyle = pal.ground; c.fillRect(0, 0, W, H);
  c.lineCap = 'round';
  // the carver's strokes follow the lie of the land
  for (let i = 0; i < W * H / 620; i++) {
    const x = r() * W, y = r() * H, a = Math.sin(x / 170) * 0.5 + Math.cos(y / 130) * 0.6, len = 8 + r() * 20;
    c.strokeStyle = r() < 0.6 ? pal.cutA : pal.cutB; c.lineWidth = 1.2 + r() * 2;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2 - 3, x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
  }
  for (let i = 0; i < W * H / 9000; i++) {
    const x = 20 + r() * (W - 40), y = 24 + r() * (H - 40);
    c.strokeStyle = pal.cutA; c.lineWidth = 2.4;
    for (const k of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + k * 0.5, y); c.lineTo(x + k * 1.3, y - 9 + Math.abs(k) * 0.4); c.stroke(); }
    if (i % 4 === 0) { c.fillStyle = lit ? (i % 8 ? '#bb4a2c' : '#fffaf0') : pal.cutA; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 9 + Math.cos(k * 1.257) * 3, y - 6 + Math.sin(k * 1.257) * 3, 2, 0, 6.3); c.fill(); } }
  }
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
  c.restore();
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
