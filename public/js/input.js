// Turns mouse, touch and keys into the plain input object the rules expect.
export class Input {
  constructor(el, pad, r) {
    this.r = r; this.keys = new Set(); this.mode = 'solo'; this.touch = matchMedia('(pointer: coarse)').matches; this.moved = false; this.wolfIs = 2; this.across = false; // across: the shepherd sits at the top edge
    this.ptr = null; this.mouse = null; this.edge = {}; this.stick = null; this.wolfVec = { x: 0, y: 0 };
    addEventListener('pointerdown', (e) => { // laptops with a touch screen: follow what is really used
      const t = e.pointerType !== 'mouse'; if (t === this.touch || (!t && this.mode === 'duel')) return;
      this.touch = t; this.onDevice?.();
    }, true);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.pointerType === 'mouse') { this.mouse = { x: e.clientX, y: e.clientY }; if (this.mode === 'hunt') this.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: true }; else this.edge.act = true; this.edge.skip = true; return; }
      this.mouse = null; this.edge.skip = true;
      if (this.ptr) { if (this.mode === 'hunt') this.edge.bite = true; else this.edge.act = true; return; }
      this.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.moved = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { this.mouse = { x: e.clientX, y: e.clientY }; this.moved = true; this.useKeys = false; }
      if (this.ptr && this.ptr.id === e.pointerId) { this.ptr.x = e.clientX; this.ptr.y = e.clientY; }
    });
    const up = (e) => { if (this.ptr && this.ptr.id === e.pointerId) this.ptr = null; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    pad.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || this.stick) return; e.preventDefault(); this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { pad.setPointerCapture(e.pointerId); } catch { /* synthetic */ } });
    pad.addEventListener('pointermove', (e) => { const s = this.stick; if (!s || s.id !== e.pointerId) return; const dx = (e.clientX - s.x) / 42, dy = (e.clientY - s.y) / 42, m = Math.max(1, Math.hypot(dx, dy)); this.wolfVec = { x: dx / m, y: dy / m }; });
    const padUp = (e) => { if (this.stick && this.stick.id === e.pointerId) { this.stick = null; this.wolfVec = { x: 0, y: 0 }; } };
    addEventListener('pointerup', padUp); addEventListener('pointercancel', padUp);
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return;
      if (/^(Arrow|Space|Enter)/.test(e.code) && this.live) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      const herds = this.mode !== 'duel' || (this.wolfIs === 2 ? /^Key[WASD]/ : /^Arrow/).test(e.code); // the wolf's keys must not take the mouse away from the shepherd
      if (/^(Arrow|Key[WASD])/.test(e.code)) { this.moved = true; if (herds) this.useKeys = true; }
      if (this.mode === 'duel') { // player 1 always has the left keys, player 2 the right ones, whatever the role
        const n = e.code === 'Space' ? 1 : /Enter/.test(e.code) ? 2 : 0; if (n) this.edge[n === this.wolfIs ? 'bite' : 'act'] = true; return;
      }
      if (e.code === 'Space') { this.edge.skip = true; if (this.mode === 'hunt') this.edge.bite = true; else this.edge.act = true; }
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (this.mode === 'solo') this.edge.skip = true; else { this.edge.bite = true; this.edge.skip = true; } }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.clear());
  }
  clear() { this.keys.clear(); this.ptr = null; this.stick = null; this.wolfVec = { x: 0, y: 0 }; this.edge = {}; }
  dir(wasd, arrows) {
    const k = (c) => (this.keys.has(c) ? 1 : 0); let x = 0, y = 0;
    if (wasd) { x += k('KeyD') - k('KeyA'); y += k('KeyS') - k('KeyW'); }
    if (arrows) { x += k('ArrowRight') - k('ArrowLeft'); y += k('ArrowDown') - k('ArrowUp'); }
    return x || y ? { x: Math.sign(x), y: Math.sign(y) } : null;
  }
  aim(g) { // where the pointer sends the dog; on touch a little above the finger, so it stays visible
    const p = this.ptr || (this.useKeys ? null : this.mouse); if (!p) return null;
    const w = this.r.toWorld(p.x, p.y);
    if (this.ptr && !this.ptr.mouse) { const room = Math.min(1, Math.max(0, (this.across ? w.y : g.H - w.y) / 130)); w.y += (this.across ? 46 : -46) / this.r.s * room; }
    return { x: Math.max(20, Math.min(g.W - 20, w.x)), y: Math.max(24, Math.min(g.H - 14, w.y)) };
  }
  read(g) {
    const e = this.edge; this.edge = {};
    if (this.mode === 'hunt') {
      let wolf = this.dir(true, true);
      const me = g.animals.find((a) => a.me);
      if (!wolf && this.ptr && me) { const w = this.r.toWorld(this.ptr.x, this.ptr.y), dx = w.x - me.x, dy = w.y - me.y, m = Math.hypot(dx, dy); if (m > 26) { const s = Math.min(1, m / 170); wolf = { x: dx / m * s, y: dy / m * s }; } }
      return { wolf, bite: e.bite, skip: e.skip };
    }
    const duel = this.mode === 'duel', left = this.wolfIs === 1, dir = duel ? this.dir(!left, left) : this.dir(true, true);
    return { dir, target: dir ? null : this.aim(g), act: e.act, skip: e.skip, wolf: duel ? this.dir(left, !left) || this.wolfVec : null, bite: duel && e.bite };
  }
}
