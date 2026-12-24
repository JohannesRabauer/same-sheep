// A computer shepherd. It plays by eye like a person: it knows an animal only after seeing its
// shadow, and it can mix up two animals that pass close to each other in the dark.
import { makeRng, lightAt } from './sim.js';

export const SKILLS = {
  novice: { look: 0.7, swap: 0.5, think: 0.7, careful: 0, speed: 0.6, act: false, err: 0.12, sus: 0.3 },
  fair: { look: 0.45, swap: 0.18, think: 0.4, careful: 0.6, speed: 0.8, act: false, err: 0.04, sus: 0.6 },
  strong: { look: 0.25, swap: 0.03, think: 0.2, careful: 1, speed: 1, act: true, err: 0, sus: 1 },
};
/** The computer shepherd gets better with every night you survive as the wolf. */
export function huntSkill(night) {
  const t = Math.min(1, (night - 1) / 7), mix = (a, b) => a + (b - a) * t;
  return { look: mix(1.2, 0.25), swap: mix(0.6, 0.03), think: mix(1, 0.2), careful: mix(0.1, 1), speed: mix(0.42, 1), act: false, err: 0, sus: mix(0.2, 1) };
}
const hyp = (x, y) => Math.sqrt(x * x + y * y); // far faster than Math.hypot

export class Shepherd {
  constructor(skill, seed = 1) { this.k = typeof skill === 'string' ? SKILLS[skill] : skill; this.rng = makeRng(seed); this.reset(-1); }
  reset(key) { this.key = key; this.know = new Map(); this.sus = new Map(); this.wait = 0; this.goal = null; this.aim = null; this.think = 0; this.stolen = null; }

  update(g, dt) {
    const key = g.night * 100 + g.round * 10 + g.lives;
    if (key !== this.key) this.reset(key);
    if (g.phase !== 'play') return { skip: g.phase === 'card' && g.phaseT > 1.5 };
    const free = g.animals.filter((a) => a.state === 'free');
    this.watch(g, free, dt);
    this.think -= dt;
    if (this.think <= 0) { this.think = this.k.think * (0.7 + this.rng() * 0.6); this.goal = this.choose(g, free); }
    return this.move(g, free);
  }

  watch(g, free, dt) {
    const { k, rng, know, sus } = this;
    for (const a of free) {
      if (a.litFor > k.look && (know.get(a.id) === undefined || rng() < dt * 4)) know.set(a.id, rng() < k.err ? a.kind !== 'wolf' : a.kind === 'wolf');
    }
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j];
      if (a.light > 0.5 || b.light > 0.5 || hyp(a.x - b.x, a.y - b.y) > 72) continue;
      if (rng() < k.swap * dt) {
        const t = know.get(a.id), u = know.get(b.id);
        if (u === undefined) know.delete(a.id); else know.set(a.id, u);
        if (t === undefined) know.delete(b.id); else know.set(b.id, t);
      }
    }
    if (g.mode === 'solo') return;
    // Against a hidden player: who walks too much, and who was near when one vanished?
    if (this.stolen === null) this.stolen = g.stolen;
    if (g.stolen > this.stolen) {
      this.stolen = g.stolen;
      const e = g.lastTheft;
      if (e) for (const a of free) if (hyp(a.x - e.x, a.y - e.y) < 190) sus.set(a.id, (sus.get(a.id) || 0) + 0.55 * k.sus);
    }
    for (const a of free) {
      let s = sus.get(a.id) || 0;
      if (a.fear < 0.15 && hyp(a.vx, a.vy) > 74 && g.panic <= 0) s += dt * 0.7 * k.sus;
      s = Math.max(0, s - dt * 0.05);
      if (know.get(a.id) === false) s = 0;
      sus.set(a.id, s);
      if (s > 1 && know.get(a.id) === undefined) know.set(a.id, true);
    }
  }

  choose(g, free) {
    const { know, k } = this, { pit, fold } = g.pens;
    const nearest = (list, p) => list.reduce((b, a) => { const m = hyp(a.x - p.x, a.y - p.y) + hyp(a.x - g.dog.x, a.y - g.dog.y) * 0.4; return !b || m < b.m ? { a, m } : b; }, null)?.a;
    const wolves = free.filter((a) => know.get(a.id) === true), sheep = free.filter((a) => know.get(a.id) === false);
    const doubt = free.filter((a) => know.get(a.id) === undefined);
    const alarmed = k.act && free.find((a) => a.alarm > 0);
    if (alarmed) return { id: alarmed.id, scare: true };
    if (wolves.length) return { id: nearest(wolves, pit).id, pen: pit, want: true };
    if (doubt.length && this.rng() < 0.7) return { id: nearest(doubt, g.dog).id, light: true };
    if (sheep.length) return { id: nearest(sheep, fold).id, pen: fold, want: false };
    return doubt.length ? { id: doubt[0].id, light: true } : null;
  }

  move(g, free) {
    const { goal, k, know } = this, d = g.dog;
    const a = goal && free.find((o) => o.id === goal.id);
    if (!a) return { target: null };
    if (goal.scare) return { target: { x: a.x, y: a.y } };
    let to;
    if (goal.light) {
      if (g.lantern && g.lantern.cool <= 0 && k.act) return { target: { x: g.lantern.x, y: g.lantern.y } };
      const p = g.patches.reduce((b, q) => { const m = hyp(q.x - a.x, q.y - a.y); return !b || m < b.m ? { q, m } : b; }, null);
      if (!p || lightAt(g, a.x, a.y) > 0.5) return { target: null, act: k.act && g.dogKind === 'bruno' && d.cool <= 0 };
      to = p.q;
    } else {
      const p = goal.pen, out = (a.x - p.x) * p.nx + (a.y - p.y) * p.ny, side = Math.abs((a.x - p.x) * -p.ny + (a.y - p.y) * p.nx);
      if (k.careful) { // somebody wrong about to slip in as well? clear the mouth first
        const bad = free.find((o) => o !== a && know.get(o.id) !== goal.want && hyp(o.x - p.x, o.y - p.y) < 125 && hyp(o.x - p.x, o.y - p.y) < hyp(a.x - p.x, a.y - p.y) + 40);
        if (bad && this.rng() < k.careful) {
          const m = hyp(bad.x - p.x, bad.y - p.y) || 1;
          return this.go(g, bad.x - (bad.x - p.x) / m * 60 + p.nx * 8, bad.y - (bad.y - p.y) / m * 60 + p.ny * 8, bad);
        }
      }
      to = out < side * 0.8 + 30 ? { x: p.x + p.nx * 190, y: p.y + p.ny * 190 } : { x: p.x - p.nx * 40, y: p.y - p.ny * 40 };
    }
    const dx = a.x - to.x, dy = a.y - to.y, m = hyp(dx, dy) || 1;
    return this.go(g, a.x + dx / m * 64, a.y + dy / m * 64, a);
  }

  go(g, x, y, around) {
    const d = g.dog, k = this.k;
    x = Math.max(26, Math.min(g.W - 26, x)); y = Math.max(30, Math.min(g.H - 16, y));
    const ex = x - d.x, ey = y - d.y, L = hyp(ex, ey) || 1;
    const t = ((around.x - d.x) * ex + (around.y - d.y) * ey) / (L * L);
    if (t > 0.05 && t < 1) { // run round the animal, not through it
      const cx = d.x + ex * t - around.x, cy = d.y + ey * t - around.y, c = hyp(cx, cy);
      if (c < 120) {
        const s = c > 1 ? 1 : 0, ux = s ? cx / c : -ey / L, uy = s ? cy / c : ex / L;
        x = around.x + ux * 150; y = around.y + uy * 150;
      }
    }
    // A slow player's pointer lags behind.
    const gx = x - d.x, gy = y - d.y, m = hyp(gx, gy) || 1, reach = Math.min(m, 74 * k.speed);
    return { target: { x: d.x + gx / m * reach, y: d.y + gy / m * reach } };
  }
}
