// DEEPDELVE's rules: the dive, the dawn, mining and placing, the collection,
// and the two ways a run ends. State lives here; drawing lives elsewhere.

import {
  TILE, WORLD_H, REACH, DAY_SECONDS, MAX_STACK, PLACE_SLOTS, GEMS, BLOCKS,
  B, depthMeters, gemForBlock, isOre,
} from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Effects } from './effects.js';
import { Camera } from './render.js';
import { clamp } from './rng.js';

export class Game {
  constructor({ canvas, art, audio, hud, renderer, input, seed = 1 }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.art = art;
    this.audio = audio;
    this.hud = hud;
    this.renderer = renderer;
    this.input = input;
    this.seed = seed >>> 0;
    this.time = 0;
    this.state = 'title';
    this.deathFade = 0;
    this.mineTick = 0;
    this.shotFreeze = false;
    this.shotTick = null;
    this.effects = new Effects();
    this.resetRun(this.seed);
  }

  // ---------------------------------------------------------------- run setup

  resetRun(seed) {
    this.seed = seed >>> 0;
    this.world = new World(this.seed);
    this.player = new Player(this.world);
    this.camera = new Camera();
    this.camera.setWorldHeight(this.world.h * TILE);
    this.camera.follow(this.player, true);

    this.inventory = {};
    for (const id of PLACE_SLOTS) this.inventory[id] = 0;
    this.inventory[B.LOAM] = 10;
    this.inventory[B.STONE] = 6;
    this.selected = 0;

    this.gemCounts = {};
    for (const gem of GEMS) this.gemCounts[gem.key] = 0;

    this.day = 1;
    this.dayTime = 0;
    this.bestDepth = 0;
    this.stats = { mined: 0, placed: 0 };
    this.toasts = [];
    this.banner = null;
    this.logOpen = false;
    this.paused = false;
    this.mineTarget = null;
    this.mineProgress = 0;
    this.mineSwing = 0;
    this.mineKey = null;
    this.flash = 0;
    this.deathFade = 0;
    this.deathCause = '';
    this.effects.particles.length = 0;
    this.effects.texts.length = 0;

    this.world.onLand = (landed) => {
      const player = this.player;
      if (this.state !== 'play') return;
      if (player.placeFootprint(landed.x, landed.y)) {
        player.hurt(1, 'crushed');
        this.effects.burst(
          landed.x * TILE + TILE / 2,
          landed.y * TILE + TILE / 2,
          ['#c9ab74', '#8a7454'], 10,
        );
      }
    };
  }

  start(seed = (Math.random() * 0xffffff) | 0) {
    this.resetRun(seed);
    this.state = 'play';
    this.audio.ensure();
    this.toast('Find all seven gems. The floor hides the last.', '#ffd98a');
  }

  toTitle(seed = this.seed) {
    this.resetRun(seed);
    this.state = 'title';
  }

  restart() {
    this.start();
  }

  // --------------------------------------------------------------- read-only

  get score() {
    return GEMS.reduce((sum, gem) => sum + gem.value * (this.gemCounts[gem.key] ?? 0), 0);
  }

  get foundCount() {
    return GEMS.filter((gem) => (this.gemCounts[gem.key] ?? 0) > 0).length;
  }

  get surge() {
    return 1 + Math.min(4.4, (this.day - 1) * 0.22);
  }

  // ------------------------------------------------------------------- input

  handleInput() {
    const input = this.input;

    if (input.hit('KeyM')) {
      const muted = this.audio.toggleMute();
      this.toast(muted ? 'Sound off' : 'Sound on', '#8b94a8');
    }

    if (this.state === 'title') {
      if (input.clickedLeft || input.anyHit(['Space', 'Enter'])) {
        this.audio.ensure();
        this.start();
      }
      return;
    }

    if (this.state === 'dead' || this.state === 'win') {
      if (input.clickedLeft || input.anyHit(['KeyR', 'Enter', 'Space'])) this.restart();
      return;
    }

    if (input.hit('KeyP')) {
      this.paused = !this.paused;
      this.audio.click();
      return;
    }
    if (this.paused) return;

    if (input.hit('KeyE') || (this.logOpen && input.hit('Escape'))) {
      this.logOpen = !this.logOpen;
      this.audio.click();
      return;
    }
    if (this.logOpen) {
      if (input.clickedLeft) {
        this.logOpen = false;
        this.audio.click();
      }
      return;
    }

    if (input.clickedLeft) this.audio.ensure();

    for (let i = 0; i < PLACE_SLOTS.length; i += 1) {
      if (input.hit(`Digit${i + 1}`) || input.hit(`Numpad${i + 1}`)) {
        this.selected = i;
        this.audio.click();
        this.placeAtCursor();
      }
    }

    if (input.clickedRight) this.placeAtCursor();
    if (input.hit('KeyR') && this.player.health <= 0) this.restart();
  }

  // ------------------------------------------------------------------ mining

  tileUnderCursor() {
    if (!this.input.mouse.inside) return null;
    const x = Math.floor(this.input.mouse.x / TILE);
    const y = Math.floor((this.input.mouse.y + this.camera.y) / TILE);
    if (x < 0 || x >= this.world.w || y < 0 || y >= this.world.h) return null;
    return { x, y };
  }

  inReach(tx, ty) {
    const dx = (tx + 0.5) * TILE - this.player.centerX;
    const dy = (ty + 0.5) * TILE - this.player.centerY;
    return Math.hypot(dx, dy) <= REACH * TILE;
  }

  updateMining(dt) {
    if (this.shotFreeze) return;
    const tile = this.tileUnderCursor();
    const id = tile ? this.world.get(tile.x, tile.y) : B.AIR;
    const hard = tile ? this.world.hardnessOf(tile.x, tile.y) : Infinity;
    const valid = tile && id !== B.AIR && hard !== Infinity && this.inReach(tile.x, tile.y);
    this.mineTarget = valid ? tile : null;

    if (!valid) {
      this.mineProgress = 0;
      this.mineKey = null;
      this.mineSwing = 0;
      return;
    }

    if (this.input.mouse.left) {
      const key = `${tile.x},${tile.y}`;
      if (key !== this.mineKey) {
        this.mineKey = key;
        this.mineProgress = 0;
      }
      this.mineSwing += dt;
      this.mineProgress += dt / hard;
      this.mineTick -= dt;
      if (this.mineTick <= 0) {
        this.mineTick = 0.12;
        const block = BLOCKS[id];
        const gem = gemForBlock(id);
        const colors = gem ? gem.colors : block.tone;
        this.effects.burst(
          (tile.x + 0.5) * TILE,
          (tile.y + 0.5) * TILE,
          colors, 2,
          { speed: 55, life: 0.35, size: 2, gravity: 260 },
        );
        this.audio.dig(gem ? 'gloam' : block.name.toLowerCase());
      }
      if (this.mineProgress >= 1) this.finishMining(tile.x, tile.y);
    } else {
      this.mineProgress = 0;
      this.mineKey = null;
      this.mineSwing *= 0.7;
    }
  }

  finishMining(x, y) {
    const id = this.world.breakTile(x, y);
    if (!id) return;
    const px = (x + 0.5) * TILE;
    const py = (y + 0.5) * TILE;
    const gem = gemForBlock(id);
    this.stats.mined += 1;
    this.mineProgress = 0;
    this.mineKey = null;

    if (gem) {
      this.collectGem(gem, px, py);
    } else {
      const block = BLOCKS[id];
      if (block.placeable) {
        this.inventory[id] = Math.min(MAX_STACK, (this.inventory[id] ?? 0) + 1);
      }
      this.audio.dig(block.name.toLowerCase());
      this.effects.burst(px, py, block.tone, 12, { speed: 150, life: 0.6 });
      this.effects.shake(1.6);
    }

    if (id === B.STONE || id === B.CLAY || id === B.GLOAM) {
      const bloom = this.world.maybeBloom(x, y, this.surge);
      if (bloom) {
        this.toast(`A ${bloom.name} vein blooms in the fresh rock!`, bloom.colors[1]);
        this.effects.burst(px, py, bloom.colors, 10, { speed: 90, glow: true, life: 0.8 });
        this.audio.gem(bloom.pitch * 0.75);
      }
    }

    this.checkWin();
  }

  collectGem(gem, px, py) {
    const first = (this.gemCounts[gem.key] ?? 0) === 0;
    this.gemCounts[gem.key] = (this.gemCounts[gem.key] ?? 0) + 1;
    this.audio.gem(gem.pitch, gem.block === B.VOIDEMERALD);
    this.effects.burst(px, py, gem.colors, 16, { speed: 130, glow: true, life: 0.9 });
    this.effects.floatText(px, py - 10, `+1 ${gem.name}`, gem.colors[1]);
    this.effects.shake(gem.block === B.VOIDEMERALD ? 9 : 3);
    this.toast(`${gem.name} +1  ·  ${gem.value} value`, gem.colors[1]);
    if (first) this.toast(`NEW GEM: ${gem.name} — ${gem.hint}`, gem.glow);

    if (gem.block === B.VOIDEMERALD) {
      this.banner = {
        text: 'THE VOID EMERALD',
        sub: 'The mine floor gives up its only secret.',
        life: 3.4,
      };
    }
  }

  // ----------------------------------------------------------------- placing

  placeAtCursor() {
    const tile = this.tileUnderCursor();
    if (!tile || !this.input.mouse.inside) return;
    const id = PLACE_SLOTS[this.selected];
    const block = BLOCKS[id];
    if ((this.inventory[id] ?? 0) <= 0) {
      this.toast(`No ${block.name} left — mine some first.`, '#ff8a8a');
      return;
    }
    if (!this.inReach(tile.x, tile.y)) {
      this.toast('Too far to reach.', '#ff8a8a');
      return;
    }
    if (this.world.get(tile.x, tile.y) !== B.AIR) return;
    if (this.player.placeFootprint(tile.x, tile.y)) {
      this.toast('You are standing there.', '#ff8a8a');
      return;
    }
    const supported =
      this.world.isSolid(tile.x - 1, tile.y) ||
      this.world.isSolid(tile.x + 1, tile.y) ||
      this.world.isSolid(tile.x, tile.y - 1) ||
      this.world.isSolid(tile.x, tile.y + 1);
    if (!supported) {
      this.toast('Needs a wall or floor to hold it.', '#ff8a8a');
      return;
    }

    this.world.set(tile.x, tile.y, id);
    this.inventory[id] -= 1;
    this.stats.placed += 1;
    this.audio.place();
    this.effects.burst(
      (tile.x + 0.5) * TILE,
      (tile.y + 0.5) * TILE,
      block.tone, 6,
      { speed: 70, life: 0.4 },
    );
  }

  // ---------------------------------------------------------------- the clock

  updateTimers(dt) {
    for (let i = this.toasts.length - 1; i >= 0; i -= 1) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
    }
    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= -0.4) this.banner = null;
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
  }

  updateDay(dt) {
    this.dayTime += dt;
    if (this.dayTime < DAY_SECONDS) return;
    this.dayTime -= DAY_SECONDS;
    this.day += 1;
    this.dawn();
  }

  dawn() {
    const veins = this.world.dailyStir(this.day, this.player.row);
    const seams = veins.reduce((sum, vein) => sum + vein.count, 0);
    this.audio.day();
    this.banner = {
      text: `DAY ${this.day}`,
      sub: seams > 0
        ? `The deep stirs — ${seams} fresh seams open. Vein growth +${Math.round((this.surge - 1) * 100)}%`
        : `The deep stirs. Vein growth +${Math.round((this.surge - 1) * 100)}%`,
      life: 3.2,
    };
    if (this.player.health < 5) {
      this.player.heal(1);
      this.toast('You catch your breath at dawn. +1 heart', '#39ff9e');
    }
    // Show nearest new vein so the player knows where the night went.
    const near = veins
      .slice()
      .sort((a, b) => Math.abs(a.row - this.player.row) - Math.abs(b.row - this.player.row))[0];
    if (near) {
      this.toast(`${near.gem.name} seams opened around ${depthMeters(near.row)} m`, near.gem.colors[1]);
    }
  }

  // -------------------------------------------------------------------- ends

  checkWin() {
    if (this.state !== 'play') return;
    if (this.foundCount < GEMS.length) return;
    this.state = 'win';
    this.deathFade = 0;
    this.audio.win();
    this.banner = null;
    this.effects.shake(6);
  }

  die(cause) {
    if (this.state !== 'play') return;
    this.state = 'dead';
    this.deathCause = cause;
    this.deathFade = 0;
    this.audio.death();
    this.effects.shake(10);
  }

  // ------------------------------------------------------------------ update

  update(dt) {
    const step = Math.min(dt, 0.05);
    this.time += step;
    this.effects.update(step);
    this.updateTimers(step);
    this.handleInput();

    if (this.state === 'play' && !this.paused && !this.logOpen) {
      this.updateDay(step);
      this.player.update(step, this.input);
      this.world.update(step);
      this.updateMining(step);
      this.camera.follow(this.player);
      this.camera.update(step);
      this.bestDepth = Math.max(this.bestDepth, depthMeters(this.player.row));

      if (this.player.hurtThisFrame > 0) {
        this.audio.hurt();
        this.effects.shake(6);
        this.flash = 1;
        this.toast(
          this.player.hurtCause === 'crushed' ? 'CRUSHED!' : 'That landing hurt.',
          '#ff8a8a',
        );
      }
      if (this.player.health <= 0) {
        this.die(this.player.hurtCause === 'crushed'
          ? 'Falling sift buried you in the dark.'
          : 'You fell too far and the dark kept you.');
      }
      this.checkWin();
    } else if (this.state === 'title') {
      this.camera.y = 0;
      this.player.walk += step * 0.6;
    } else if (this.state === 'dead' || this.state === 'win') {
      this.deathFade += step;
    }

    if (this.shotTick) this.shotTick(this, step);
    this.input.endFrame();
  }

  render() {
    this.renderer.drawScene(this);
    this.hud.draw(this);
  }

  toast(text, color = '#f3e8cf') {
    this.toasts.unshift({ text, color, life: 2.6 });
    if (this.toasts.length > 4) this.toasts.pop();
  }
}
