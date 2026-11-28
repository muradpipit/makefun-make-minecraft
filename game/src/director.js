// The dive's rules: what the pick does, what falls, when a day turns, when the
// run is won or lost. It owns the session state that the painter and panel read.

import {
  TILE, VIEW_W, VIEW_H, COLS, PHYS, ID, BLOCKS, LADDER, GEM_BY_ID,
  POCKET, metersAt,
} from './tuning.js';
import { Mine } from './layers.js';
import { Delver } from './delver.js';
import { clamp } from './rngx.js';

const GEM_COUNT = LADDER.length;

export class Session {
  constructor(seed, sfx) {
    this.baseSeed = seed;
    this.sfx = sfx;
    this.mode = 'title';
    this.time = 0;
    this.logOpen = false;
    this.slot = 0;
    this.aim = { x: -1, y: -1, valid: false };
    this.particles = [];
    this.floaters = [];
    this.toasts = [];
    this.flash = 0;
    this.dawnGlow = 0;
    this.shake = 0;
    this.cam = { x: 0, y: 0 };
    this.newRun(seed);
    this.mode = 'title';
  }

  newRun(seed) {
    this.seed = seed >>> 0;
    this.mine = new Mine(this.seed).generate();
    this.delver = new Delver(this.mine);
    this.day = 1;
    this.clock = 0;
    this.bloom = 1;
    this.found = new Set();
    this.score = 0;
    this.inventory = { [ID.PEAT]: 14 };
    this.stats = { mined: 0, placed: 0, deepest: 0, falls: 0 };
    this.cut = { x: -1, y: -1, t: 0 };
    this.particles.length = 0;
    this.floaters.length = 0;
    this.toasts.length = 0;
    this.slot = 0;
    this.logOpen = false;
    this.cam.x = clamp(this.delver.cx - VIEW_W / 2, 0, COLS * TILE - VIEW_W);
    this.cam.y = clamp(this.delver.cy - VIEW_H / 2, 0, this.mine.rows * TILE - VIEW_H);
    this.stats.deepest = metersAt(this.delver.row);
  }

  begin() {
    if (this.mode === 'title') {
      this.mode = 'play';
      this.say('The mine is yours. Dig down, or dig sideways — it grows either way.');
      this.sfx.place();
    }
  }

  restart() {
    this.newRun(this.seed + 1);
    this.mode = 'play';
    this.say('A fresh shaft. The deep has forgotten you.');
  }

  say(text, tone = 'plain') {
    this.toasts.unshift({ text, tone, life: 4.2 });
    if (this.toasts.length > 4) this.toasts.pop();
  }

  burst(px, py, color, count = 8, spread = 130) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * spread;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0.4 + Math.random() * 0.5,
        max: 0.9,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  float(px, py, text, color) {
    this.floaters.push({ x: px, y: py, text, color, life: 1.2 });
  }

  tileUnderPointer(px, py) {
    const wx = px + this.cam.x;
    const wy = py + this.cam.y;
    return { x: Math.floor(wx / TILE), y: Math.floor(wy / TILE) };
  }

  reachable(tx, ty) {
    const dx = (tx + 0.5) * TILE - this.delver.cx;
    const dy = (ty + 0.5) * TILE - this.delver.cy;
    return Math.hypot(dx, dy) <= PHYS.reachTiles * TILE;
  }

  gemForRow(row) {
    const fits = LADDER.filter((gem) => !gem.floorOnly && row >= gem.rows[0] && row <= gem.rows[1]);
    if (!fits.length) return LADDER[0];
    return fits[Math.floor(Math.random() * fits.length)];
  }

  // One in-game day passes: rare rock blooms more readily and the deep opens.
  dawn() {
    this.day += 1;
    this.clock = 0;
    this.bloom = Math.min(5.4, 1 + 0.22 * (this.day - 1));
    const opened = this.mine.enrich(this.delver.row, this.bloom);
    this.dawnGlow = 1;
    this.sfx.dawn();
    this.say(`Day ${this.day} — the deep stirs${opened ? `, ${opened} fresh seams open` : ''}. Rare bloom ×${this.bloom.toFixed(1)}`, 'dawn');
    this.burst(this.delver.cx, this.delver.cy - 40, '#ffe6a8', 18, 60);
  }

  hurt(amount) {
    const dead = this.delver.hurt(amount);
    this.shake = 0.45;
    this.flash = 1;
    this.sfx.hurt();
    if (dead) {
      this.mode = 'lost';
      this.sfx.lose();
    }
  }

  mineStep(dt, pointerDown, px, py) {
    const target = this.tileUnderPointer(px, py);
    const id = this.mine.get(target.x, target.y);
    const def = BLOCKS[id];
    const inReach = this.reachable(target.x, target.y);
    const mineable = !!def.solid && Number.isFinite(def.cut) && id !== ID.BEDROCK;
    const valid = pointerDown && inReach && mineable;
    this.aim = { x: target.x, y: target.y, valid, reach: inReach };

    if (!valid) {
      this.cut.x = -1;
      this.cut.t = 0;
      if (pointerDown && def.solid && !mineable && inReach) this.say('Understone will not answer a pick.', 'warn');
      return;
    }

    if (this.cut.x !== target.x || this.cut.y !== target.y) {
      this.cut = { x: target.x, y: target.y, t: 0 };
    }
    this.cut.t += dt;
    if (Math.floor(this.cut.t * 9) !== Math.floor((this.cut.t - dt) * 9)) {
      this.sfx.pick();
      this.burst((target.x + 0.5) * TILE, (target.y + 0.5) * TILE, def.shades ? def.shades[1] : '#ffca7a', 2, 45);
    }
    if (this.cut.t >= def.cut) this.breakTile(target.x, target.y, id);
  }

  breakTile(x, y, id) {
    const gem = GEM_BY_ID.get(id);
    const def = BLOCKS[id];
    this.mine.set(x, y, ID.AIR);
    this.stats.mined += 1;
    this.shake = Math.max(this.shake, 0.18);
    this.cut = { x: -1, y: -1, t: 0 };
    this.burst((x + 0.5) * TILE, (y + 0.5) * TILE, def.shades ? def.shades[1] : gem.glow, 9, 110);

    if (gem) {
      this.found.add(gem.key);
      this.score += gem.worth;
      this.sfx.chime(gem.pitch);
      this.float((x + 0.5) * TILE, y * TILE, `${gem.label} +${gem.worth}`, gem.glow);
      this.say(`${gem.label} logged — ${this.found.size}/${GEM_COUNT} stones`, 'gem');
      this.burst((x + 0.5) * TILE, (y + 0.5) * TILE, gem.glow, 18, 170);
      if (gem.key === 'voidemerald') this.say('The Void Emerald is yours. The floor goes quiet.', 'gem');
      if (this.found.size >= GEM_COUNT) {
        this.mode = 'won';
        this.sfx.win();
      }
    } else if (def.holds) {
      this.inventory[id] = Math.min(PHYS.stack, (this.inventory[id] ?? 0) + 1);
    } else if (def.solid && Math.random() < 0.006 * this.bloom) {
      const seam = this.gemForRow(y);
      this.mine.set(x, y, seam.id);
      this.float((x + 0.5) * TILE, y * TILE, `a ${seam.label} seam blooms`, seam.glow);
      this.burst((x + 0.5) * TILE, (y + 0.5) * TILE, seam.glow, 10, 90);
    }

    const moved = this.mine.settle();
    if (moved) this.burst((x + 0.5) * TILE, (y + 0.8) * TILE, '#c9b089', Math.min(14, 4 + moved), 90);
    if (this.delver.health <= 0) this.mode = 'lost';
  }

  placeStep(px, py) {
    const target = this.tileUnderPointer(px, py);
    const block = POCKET[this.slot];
    if ((this.inventory[block] ?? 0) <= 0) {
      this.say('None of that in your pocket.', 'warn');
      return;
    }
    if (!this.reachable(target.x, target.y)) {
      this.say('Too far to set a block there.', 'warn');
      return;
    }
    if (this.mine.get(target.x, target.y) !== ID.AIR) return;
    const near = this.mine.solid(target.x - 1, target.y)
      || this.mine.solid(target.x + 1, target.y)
      || this.mine.solid(target.x, target.y - 1)
      || this.mine.solid(target.x, target.y + 1);
    if (!near) {
      this.say('A block needs a neighbour to hold it.', 'warn');
      return;
    }
    const bx = target.x * TILE;
    const by = target.y * TILE;
    const overlap = this.delver.x < bx + TILE && this.delver.x + this.delver.w > bx
      && this.delver.y < by + TILE && this.delver.y + this.delver.h > by;
    if (overlap) return;
    this.mine.set(target.x, target.y, block);
    this.inventory[block] -= 1;
    this.stats.placed += 1;
    this.sfx.place();
    this.burst(bx + TILE / 2, by + TILE / 2, BLOCKS[block].shades[1], 4, 40);
  }

  updateCamera(dt) {
    const wantX = clamp(this.delver.cx - VIEW_W / 2, 0, COLS * TILE - VIEW_W);
    const wantY = clamp(this.delver.cy - VIEW_H * 0.56, 0, this.mine.rows * TILE - VIEW_H);
    const ease = 1 - Math.pow(0.0015, dt);
    this.cam.x += (wantX - this.cam.x) * ease;
    this.cam.y += (wantY - this.cam.y) * ease;
  }

  update(dt, input) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.dawnGlow = Math.max(0, this.dawnGlow - dt * 0.9);
    this.shake = Math.max(0, this.shake - dt * 2.2);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 240 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    for (let i = this.toasts.length - 1; i >= 0; i -= 1) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
    }

    if (this.mode !== 'play') {
      this.aim = { x: -1, y: -1, valid: false };
      this.updateCamera(dt);
      return;
    }

    const delver = this.delver;
    const move = {
      left: input.left,
      right: input.right,
      up: input.up,
      jump: input.jump,
    };
    const events = delver.update(dt, this.mine, move);
    if (events.landed > 880 && delver.invuln <= 0) {
      const fallHurt = events.landed > 1000 ? 2 : 1;
      this.stats.falls += 1;
      this.hurt(fallHurt);
      this.burst(delver.cx, delver.y + delver.h, '#8b7a68', 10, 90);
    }

    this.stats.deepest = Math.max(this.stats.deepest, metersAt(delver.row));
    this.clock += dt;
    if (this.clock >= PHYS.daySeconds) this.dawn();

    this.mineStep(dt, input.mine, input.px, input.py);
    if (input.place) this.placeStep(input.px, input.py);

    this.updateCamera(dt);
    if (this.mode === 'play' && this.delver.health <= 0) {
      this.mode = 'lost';
      this.sfx.lose();
    }
  }
}

export { GEM_COUNT };
