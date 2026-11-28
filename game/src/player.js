// The delver: a small box that walks, jumps, falls and climbs rope through the block grid, stopped
// by solid cells on each axis in turn. It also answers whether a cell is in reach or inside it.
import { EMBER, PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, climbing: false, walk: 0 };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.walk = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Whether any cell the body covers is rope. */
  function onRope() {
    const x0 = Math.floor(body.x + 0.05);
    const x1 = Math.floor(body.x + PLAYER.width - 0.05);
    const y0 = Math.floor(body.y);
    const y1 = Math.floor(body.y + PLAYER.height - 0.1);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.climbable(cx, cy)) return true;
    return false;
  }

  /**
   * Advance one step with `move` (-1, 0, 1), `jump`, and `up`/`down` for rope. Returns 'ember' when
   * the body touches a vent, 'fell' when it has left the bottom of the world, else ''.
   */
  function update(dt, move, jump, up, down) {
    const rope = onRope();
    body.climbing = false;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;

    if (rope && (up || down)) {
      body.climbing = true;
      body.vy = up ? -PLAYER.climb : PLAYER.climb * 0.85;
    } else if (rope) {
      body.climbing = true;
      body.vy = Math.min(body.vy, 2.2);
    } else {
      if (jump && body.onGround) body.vy = -PLAYER.jump;
      body.vy = Math.min(body.vy + PLAYER.gravity * dt, 28);
    }

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else {
        body.y = Math.ceil(ny) + 0.001;
      }
      body.vy = 0;
    }
    if (blocked(body.x, body.y)) body.y -= 0.35; // a block landed on the delver: shrug it off
    body.walk += Math.abs(body.vx) * dt;

    const fx = Math.floor(body.x + PLAYER.width / 2);
    const fy = Math.floor(body.y + PLAYER.height - 0.25);
    if (world.get(fx, fy) === EMBER || world.get(fx, fy + 1) === EMBER) return 'ember';
    if (body.y > world.height + 2) return 'fell';
    return '';
  }

  /** Whether a cell is within reach of the delver's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** The cells the body covers right now. */
  function cells() {
    const out = [];
    for (let cy = Math.floor(body.y); cy <= Math.floor(body.y + PLAYER.height - 1e-3); cy += 1) {
      for (let cx = Math.floor(body.x); cx <= Math.floor(body.x + PLAYER.width - 1e-3); cx += 1) out.push([cx, cy]);
    }
    return out;
  }

  return { body, spawn, update, reaches, overlaps, cells, onRope };
}
