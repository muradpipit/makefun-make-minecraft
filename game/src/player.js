// The delver: acceleration, tile collision, wall-climbing, fall damage and the
// small state the renderer needs (walking phase, facing, swing).

import {
  TILE, GRAVITY, WALK_SPEED, CLIMB_SPEED, JUMP_SPEED, MAX_FALL, MAX_HEALTH,
} from './config.js';
import { clamp } from './rng.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.w = 20;
    this.h = 36;
    this.reset();
  }

  reset() {
    const world = this.world;
    const cx = Math.floor(world.w / 2) + 0.5;
    const row = world.surfaceRowAt(Math.floor(cx));
    this.x = cx * TILE - this.w / 2;
    this.y = row * TILE - this.h;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.onWall = 0;
    this.facing = 1;
    this.walk = 0;
    this.climbing = false;
    this.health = MAX_HEALTH;
    this.hurtFlash = 0;
    this.invuln = 0;
    this.fallStartY = this.y;
    this.hurtThisFrame = 0;
    this.hurtCause = '';
    this.justJumped = false;
    this.swing = 0;
  }

  get row() {
    return Math.floor((this.y + this.h * 0.5) / TILE);
  }

  get centerX() {
    return this.x + this.w / 2;
  }

  get centerY() {
    return this.y + this.h / 2;
  }

  rect() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  solid(px, py) {
    return this.world.isSolid(Math.floor(px / TILE), Math.floor(py / TILE));
  }

  touchingWall(direction) {
    const px = direction > 0 ? this.x + this.w + 2 : this.x - 2;
    return this.solid(px, this.y + this.h * 0.55) || this.solid(px, this.y + 8);
  }

  update(dt, input) {
    this.hurtThisFrame = 0;
    this.justJumped = false;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3);

    const left = input.down('KeyA') || input.down('ArrowLeft');
    const right = input.down('KeyD') || input.down('ArrowRight');
    const up = input.down('KeyW') || input.down('ArrowUp') || input.down('Space');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    if (dir !== 0) {
      this.vx += dir * 1900 * dt;
      this.facing = dir;
    } else {
      this.vx *= Math.pow(0.0015, dt);
    }
    this.vx = clamp(this.vx, -WALK_SPEED, WALK_SPEED);

    // Wall climb: hold up against either wall to haul yourself out of a shaft.
    const wall = this.touchingWall(1) ? 1 : this.touchingWall(-1) ? -1 : 0;
    this.onWall = wall;
    this.climbing = !this.onGround && wall !== 0 && up && !input.down('ShiftLeft');

    if (this.climbing) {
      this.vy = -CLIMB_SPEED;
      this.walk += dt * 1.4;
    } else if (up && this.onGround) {
      this.vy = -JUMP_SPEED;
      this.onGround = false;
      this.justJumped = true;
      this.fallStartY = this.y;
    } else {
      this.vy = Math.min(this.vy + GRAVITY * dt, MAX_FALL);
    }

    this.moveX(dt);
    this.moveY(dt, dir);
    this.walk += Math.abs(this.vx) * dt * 0.045;
  }

  moveX(dt) {
    const step = this.vx * dt;
    if (step === 0) return;
    this.x += step;
    const top = Math.floor((this.y + 4) / TILE);
    const bottom = Math.floor((this.y + this.h - 4) / TILE);
    if (step > 0) {
      const col = Math.floor((this.x + this.w) / TILE);
      for (let row = top; row <= bottom; row += 1) {
        if (this.world.isSolid(col, row)) {
          this.x = col * TILE - this.w - 0.01;
          this.vx = 0;
          return;
        }
      }
    } else {
      const col = Math.floor(this.x / TILE);
      for (let row = top; row <= bottom; row += 1) {
        if (this.world.isSolid(col, row)) {
          this.x = (col + 1) * TILE + 0.01;
          this.vx = 0;
          return;
        }
      }
    }
  }

  moveY(dt, dir) {
    const wasOnGround = this.onGround;
    const startY = this.y;
    this.y += this.vy * dt;
    const left = Math.floor((this.x + 3) / TILE);
    const right = Math.floor((this.x + this.w - 3) / TILE);
    this.onGround = false;

    // Sweep every row the body crosses: a fast fall must never skip a floor.
    if (this.vy > 0) {
      const startRow = Math.floor((startY + this.h) / TILE);
      const endRow = Math.floor((this.y + this.h) / TILE);
      for (let row = startRow; row <= endRow; row += 1) {
        for (let col = left; col <= right; col += 1) {
          if (this.world.isSolid(col, row)) {
            this.y = row * TILE - this.h - 0.01;
            this.vy = 0;
            this.land(wasOnGround);
            return;
          }
        }
      }
    } else if (this.vy < 0) {
      const startRow = Math.floor(startY / TILE);
      const endRow = Math.floor(this.y / TILE);
      for (let row = startRow; row >= endRow; row -= 1) {
        for (let col = left; col <= right; col += 1) {
          if (this.world.isSolid(col, row)) {
            this.y = (row + 1) * TILE + 0.01;
            this.vy = 0;
            return;
          }
        }
      }
    }

    // Resting exactly on a tile edge: the loop above needs contact next frame.
    if (!this.onGround && this.vy >= 0) {
      const row = Math.floor((this.y + this.h + 1) / TILE);
      for (let col = left; col <= right; col += 1) {
        if (this.world.isSolid(col, row)) {
          this.onGround = true;
          break;
        }
      }
    }
    if (!this.onGround && this.vy > 0 && dir === 0) this.fallStartY = Math.min(this.fallStartY, this.y);
  }

  land(wasOnGround) {
    if (wasOnGround) {
      this.fallStartY = this.y;
      return;
    }
    this.onGround = true;
    const fall = this.y - this.fallStartY;
    this.fallStartY = this.y;
    if (fall > TILE * 4.5) {
      const damage = Math.min(3, Math.ceil((fall - TILE * 4.5) / (TILE * 2.6)));
      this.hurt(damage, 'fell');
    }
  }

  hurt(amount, cause = '') {
    if (amount <= 0 || this.invuln > 0) return;
    this.hurtCause = cause;
    this.health = Math.max(0, this.health - amount);
    this.hurtFlash = 1;
    this.invuln = 0.9;
    this.hurtThisFrame = amount;
    this.vy = Math.min(this.vy, -180);
  }

  heal(amount) {
    this.health = Math.min(MAX_HEALTH, this.health + amount);
  }

  placeFootprint(tx, ty) {
    return (
      tx * TILE < this.x + this.w &&
      (tx + 1) * TILE > this.x &&
      ty * TILE < this.y + this.h &&
      (ty + 1) * TILE > this.y
    );
  }
}
