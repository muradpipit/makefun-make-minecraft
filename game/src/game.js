// The rules of a run: the world, the delver, the carried blocks and the hotbar, the day clock, the
// six gems found, the hearts, the haze, and how a run ends (the Void Emerald, or nothing left to
// lose). One step advances the falling ground, the body, mining and placing, and the day counter,
// which seeds a fresh vein each time it turns: deeper days mean rarer ore.
import {
  BLOCKS, CLAY, DAY_SECONDS, GEMS, GLOWCAP, GRANITE, GRAVEL, HAZE_DEPTH, HAZE_EVERY, HOTBAR, INVULN,
  LOAM, MAX_HEARTS, ORE, PLAYER, ROPE, SAND, SHALE, START_DAY, TILE, VAULT, VIEW,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createEffects } from './effects.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const START_CARRIED = { [LOAM]: 14, [CLAY]: 8, [SHALE]: 0, [GRANITE]: 0, [SAND]: 0, [GRAVEL]: 0, [ROPE]: 8, [GLOWCAP]: 2 };

export function createGame(random, audio) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const effects = createEffects();
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    day: START_DAY,
    dayTimer: 0,
    time: 0,
    hearts: MAX_HEARTS,
    invuln: 0,
    score: 0,
    found: GEMS.map(() => 0),
    deepest: 0,
    dug: 0,
    placed: 0,
    slot: 0,
    carried: { ...START_CARRIED },
    mining: null,
    hazeClock: 0,
    message: '',
    messageLife: 0,
    hazeWarning: false,
    shake: 0,
    logOpen: false,
  };

  function reset() {
    world.generate();
    player.spawn(Math.min(world.width - 3, world.state.mineX + 3));
    Object.assign(run, {
      day: START_DAY, dayTimer: 0, time: 0, hearts: MAX_HEARTS, invuln: 0, score: 0,
      found: GEMS.map(() => 0), deepest: 0, dug: 0, placed: 0, slot: 0,
      carried: { ...START_CARRIED }, mining: null, hazeClock: 0, hazeWarning: false, shake: 0, logOpen: false,
    });
    effects.clear();
    run.message = '';
    run.messageLife = 0;
    camera.x = 0;
    camera.y = 0;
    follow(1);
  }

  function say(text, life = 2.4) {
    run.message = text;
    run.messageLife = life;
  }

  /** Ease the camera toward the delver, kept inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** Hurt the delver for one heart, unless the last hit still rings. */
  function hurt(reason, knock = true) {
    if (run.invuln > 0 || run.mode !== MODE_PLAY) return;
    run.hearts -= 1;
    run.invuln = INVULN;
    run.shake = 12;
    audio.hurt();
    say(reason, 2.6);
    const b = player.body;
    effects.burst(b.x + PLAYER.width / 2, b.y + PLAYER.height / 2, '#ff5a5a', 14, 3.2, 0.5);
    if (knock) b.vy = -7;
    if (run.hearts <= 0) {
      run.hearts = 0;
      run.mode = MODE_LOST;
      audio.lose();
    }
  }

  /** Finish a dig at a cell: collect its block or gem, with sparks, sound and a floating number. */
  function breakCell(cx, cy) {
    const id = world.get(cx, cy);
    const taken = world.dig(cx, cy);
    if (taken === 0) return false;
    run.dug += 1;
    const def = BLOCKS[taken];
    const tier = taken > ORE ? taken - ORE : 0;
    const px = cx + 0.5;
    const py = cy + 0.5;
    if (tier) {
      const gem = GEMS[tier - 1];
      run.found[tier - 1] += 1;
      run.score += gem.value;
      effects.sparkle(px, py, gem.color, 14 + tier * 3);
      effects.text(px, py, `+${gem.value}`, gem.glow);
      audio.gem(tier);
      if (tier === 6) {
        if (world.state.voidAt) world.state.voidAt.found = true;
        run.mode = MODE_WON;
        say('The Void Emerald is yours.', 6);
        audio.win();
      } else if (tier >= 4) {
        say(`${gem.name}! ${gem.value} points`, 3);
      }
    } else {
      effects.burst(px, py, def.shades[0], 7, 2.4, 0.5);
      audio.breakBlock(taken === SAND || taken === GRAVEL);
      if (taken in run.carried) run.carried[taken] += 1;
      if (taken === LOAM) run.carried[CLAY] += 1;
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (!id || run.carried[id] <= 0) return false;
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    effects.burst(cx + 0.5, cy + 0.5, BLOCKS[id].shades[0], 4, 1.3, 0.3);
    audio.place();
    return true;
  }

  /** The day turns: the deep seeds a new vein and everything rare gets a little likelier. */
  function newDay() {
    run.day += 1;
    const luck = run.day - START_DAY;
    const bloom = world.bloom(luck);
    audio.day();
    audio.bloom();
    if (bloom) {
      const gem = GEMS[bloom.tier - 1];
      say(`Day ${run.day.toLocaleString('en-US')} · the deep stirs: a ${gem.name} vein wakes at ${bloom.depth} m`, 4.2);
      effects.sparkle(bloom.x + 0.5, bloom.y + 0.5, gem.color, 10);
    } else {
      say(`Day ${run.day.toLocaleString('en-US')} · the deep stirs`, 3);
    }
    if (luck >= 1 && luck % 4 === 0) say(`Day ${run.day.toLocaleString('en-US')} · rare finds run ${luck} days deep`, 3.4);
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY || run.logOpen) return;
    run.time += dt;
    run.invuln = Math.max(0, run.invuln - dt);
    run.messageLife = Math.max(0, run.messageLife - dt);
    run.shake = Math.max(0, (run.shake ?? 0) - dt * 40);
    effects.update(dt);

    run.dayTimer += dt;
    if (run.dayTimer >= DAY_SECONDS) {
      run.dayTimer -= DAY_SECONDS;
      newDay();
    }

    // Falling ground: loose blocks drop a tile at a time and can catch the delver on the head.
    const landed = world.settle(dt);
    if (landed.length) {
      const bodyCells = player.cells().map(([x, y]) => `${x},${y}`);
      for (const cell of landed) {
        if (!bodyCells.includes(`${cell.x},${cell.y}`)) continue;
        if (cell.burned) {
          effects.burst(cell.x + 0.5, cell.y + 0.5, '#ff9a4a', 8, 2, 0.4);
          hurt('Sift fell into a vent and flared');
        } else {
          hurt('Rubble came down on you');
        }
      }
    }

    const wasGround = player.body.onGround;
    const touch = player.update(dt, controls.move, controls.jump, controls.up, controls.down);
    if (touch === 'ember') hurt('Burned on an ember vent');
    if (!wasGround && player.body.onGround) audio.land();

    const b = player.body;
    const depth = world.depthAt(Math.floor(b.x + PLAYER.width / 2), Math.floor(b.y + PLAYER.height));
    run.deepest = Math.max(run.deepest, depth);

    // The void haze: the last stretch to the Void Emerald costs hearts for every breath spent there.
    if (depth >= HAZE_DEPTH) {
      run.hazeClock += dt;
      if (!run.hazeWarning) {
        run.hazeWarning = true;
        say('Void haze. It is eating you. Take what is here and climb.', 4.4);
      }
      if (run.hazeClock >= HAZE_EVERY) {
        run.hazeClock = 0;
        hurt('The void haze gnaws at you');
      }
    } else {
      run.hazeClock = 0;
      run.hazeWarning = false;
    }

    if (controls.slot >= 0) run.slot = controls.slot;

    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    const inReach = player.reaches(cell.x, cell.y);
    if (controls.dig && inReach && run.mode === MODE_PLAY) {
      const id = world.get(cell.x, cell.y);
      const def = BLOCKS[id];
      if (id !== 0 && id !== VAULT && def.hard !== Infinity) {
        if (!run.mining || run.mining.x !== cell.x || run.mining.y !== cell.y) {
          run.mining = { x: cell.x, y: cell.y, progress: 0, total: def.hard };
        }
        run.mining.progress += dt;
        audio.pick();
        if (run.mining.progress >= def.hard) {
          breakCell(cell.x, cell.y);
          world.settle(1); // whatever was held up by the block lets go at once
          run.mining = null;
        }
      } else {
        run.mining = null;
      }
    } else {
      run.mining = null;
    }
    if (controls.place) {
      if (placeAt(cell.x, cell.y)) run.mining = null;
      controls.place = false;
    }

    follow(0.16);
  }

  reset();
  return { world, player, run, camera, effects, reset, step, follow, cellAt, placeAt, breakCell, hurt, say };
}
