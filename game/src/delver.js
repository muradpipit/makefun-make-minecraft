// The delver: a small box with a lamp. Movement, wall-climbing and the price
// of a long drop live here, apart from the mine's rules.

import { TILE, PHYS, BLOCKS } from './tuning.js';

const WIDTH = 20;
const HEIGHT = 28;

export class Delver {
  constructor(mine) {
    this.w = WIDTH;
    this.h = HEIGHT;
    this.health = PHYS.maxHealth;
    this.place(mine);
  }

  place(mine) {
    const spot = mine.spawn;
    this.x = spot.x * TILE + (TILE - WIDTH) / 2;
    this.y = spot.y * TILE - HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.againstWall = 0;
    this.facing = 1;
    this.step = 0;
    this.invuln = 0;
    this.airPeak = this.y;
    this.hurtAt = -99;
  }

  get cx() { return this.x + this.w / 2; }

  get cy() { return this.y + this.h / 2; }

  get col() { return Math.floor(this.cx / TILE); }

  get row() { return Math.floor(this.cy / TILE); }

  boxHits(mine, px, py) {
    const x0 = Math.floor(px / TILE);
    const x1 = Math.floor((px + this.w - 0.01) / TILE);
    const y0 = Math.floor(py / TILE);
    const y1 = Math.floor((py + this.h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        if (BLOCKS[mine.get(tx, ty)].solid) return true;
      }
    }
    return false;
  }

  hurt(amount) {
    this.health = Math.max(0, this.health - amount);
    this.invuln = 0.8;
    return this.health <= 0;
  }

  update(dt, mine, move) {
    const events = { landed: 0, fell: 0 };
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    const accel = move.left ? -1 : move.right ? 1 : 0;
    if (accel !== 0) this.facing = accel;
    const speed = PHYS.walk;
    this.vx += (accel * speed - this.vx) * Math.min(1, dt * 16);

    const wallLeft = this.boxHits(mine, this.x - 2, this.y + 2)
      || this.boxHits(mine, this.x - 2, this.y + this.h - 4);
    const wallRight = this.boxHits(mine, this.x + this.w + 2, this.y + 2)
      || this.boxHits(mine, this.x + this.w + 2, this.y + this.h - 4);
    this.againstWall = wallLeft ? -1 : wallRight ? 1 : 0;
    const wantsClimb = move.up && this.againstWall !== 0;

    if (wantsClimb) {
      this.vy = -PHYS.climb;
      this.onGround = false;
    } else {
      this.vy = Math.min(this.vy + PHYS.gravity * dt, 1000);
    }
    if (move.jump && this.onGround) {
      this.vy = -PHYS.jump;
      this.onGround = false;
    }

    this.slideX(dt, mine);
    this.slideY(dt, mine, events);

    if (this.onGround) this.airPeak = this.y;
    else this.airPeak = Math.min(this.airPeak, this.y);

    if (this.vx !== 0 && this.onGround) this.step += dt * Math.abs(this.vx) * 0.05;
    return events;
  }

  slideX(dt, mine) {
    let remaining = this.vx * dt;
    const steps = Math.max(1, Math.ceil(Math.abs(remaining) / 6));
    const slice = remaining / steps;
    for (let i = 0; i < steps; i += 1) {
      if (this.boxHits(mine, this.x + slice, this.y)) {
        this.vx = 0;
        break;
      }
      this.x += slice;
    }
  }

  slideY(dt, mine, events) {
    let remaining = this.vy * dt;
    const steps = Math.max(1, Math.ceil(Math.abs(remaining) / 6));
    const slice = remaining / steps;
    for (let i = 0; i < steps; i += 1) {
      if (this.boxHits(mine, this.x, this.y + slice)) {
        if (this.vy > 0) {
          events.landed = Math.round(this.vy);
          this.onGround = true;
          this.vy = 0;
          break;
        }
        this.vy = 0;
        break;
      }
      this.y += slice;
    }
    const under = this.boxHits(mine, this.x, this.y + 2);
    if (!under) this.onGround = false;
  }
}
