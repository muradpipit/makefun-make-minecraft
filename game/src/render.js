// The look of the mine: sky and far hills at the surface, layered rock below,
// falling sift, the delver's lamp, and the light that dies with depth.

import {
  TILE, VIEW_W, VIEW_H, WORLD_W, SURFACE_ROW, B, BLOCKS, GEMS, depthMeters,
} from './config.js';
import { clamp, lerp, hash2 } from './rng.js';
import { drawDelver } from './art.js';

const WORLD_PX = VIEW_H;

export class Camera {
  constructor() {
    this.y = 0;
    this.target = 0;
  }

  follow(player, snap = false) {
    const worldHeight = this.worldHeight;
    const focus = player.centerY - VIEW_H * 0.56;
    this.target = clamp(focus, 0, Math.max(0, worldHeight - VIEW_H));
    if (snap) this.y = this.target;
  }

  setWorldHeight(worldHeight) {
    this.worldHeight = worldHeight;
  }

  update(dt) {
    const t = 1 - Math.pow(0.0008, dt);
    this.y = lerp(this.y, this.target, t);
  }
}

export class Renderer {
  constructor(canvas, art) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.art = art;
    this.time = 0;
  }

  drawScene(game) {
    const ctx = this.ctx;
    const { camera, world } = game;
    this.time = game.time;
    ctx.save();
    const shake = game.effects.shakeOffset();
    ctx.translate(shake.x, shake.y);

    this.drawBackdrop(game);
    this.drawTiles(game);

    for (const drop of world.falling) {
      const px = drop.x * TILE;
      const py = drop.y * TILE - camera.y;
      if (py < -TILE || py > VIEW_H + TILE) continue;
      ctx.save();
      ctx.translate(px + TILE / 2, py + TILE / 2);
      ctx.rotate(drop.drift * 0.4);
      ctx.drawImage(this.art.tile(drop.type, drop.x | 0, Math.floor(drop.y)), -TILE / 2, -TILE / 2, TILE, TILE);
      ctx.restore();
    }

    this.drawGemGlows(game);
    game.effects.draw(ctx, camera);
    this.drawPlayer(game);
    this.drawMiningOverlay(game);
    this.drawLight(game);
    ctx.restore();
    this.drawVignette(game);
  }

  // -------------------------------------------------------------- background

  drawBackdrop(game) {
    const ctx = this.ctx;
    const cam = game.camera;
    const row = clamp((cam.y + VIEW_H / 2) / TILE, 0, 170);
    const deep = clamp((row - 8) / 120, 0, 1);
    const skyTop = mixColor([28, 40, 58], [8, 10, 18], deep);
    const skyBottom = mixColor([64, 70, 78], [4, 5, 10], deep);

    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    gradient.addColorStop(0, rgb(skyTop));
    gradient.addColorStop(1, rgb(skyBottom));
    ctx.fillStyle = gradient;
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);

    if (cam.y < 420) this.drawSurfaceSky(cam);

    // Parallax strata behind the tiles, so caves sit in front of something.
    const offset = cam.y * 0.35;
    for (let i = 0; i < 9; i += 1) {
      const bandY = i * 96 - (offset % 96) + 40;
      const alpha = 0.05 + (i % 3) * 0.03;
      ctx.fillStyle = `rgba(150,160,190,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, bandY);
      for (let x = 0; x <= VIEW_W; x += 80) {
        ctx.lineTo(x, bandY + Math.sin(x * 0.008 + i + this.time * 0.05) * 18);
      }
      ctx.lineTo(VIEW_W, bandY + 34);
      ctx.lineTo(0, bandY + 26);
      ctx.closePath();
      ctx.fill();
    }

    // Slow dust motes drifting in the open air.
    for (let i = 0; i < 42; i += 1) {
      const seedX = hash2(i, 1, 101);
      const seedY = hash2(i, 2, 103);
      const px = (seedX * VIEW_W + Math.sin(this.time * 0.4 + i) * 14 + VIEW_W) % VIEW_W;
      const py = ((seedY * VIEW_H + this.time * (6 + (i % 5) * 3) + offset * 0.4) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.globalAlpha = 0.12 + (i % 4) * 0.05;
      ctx.fillStyle = '#cbd6ee';
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawSurfaceSky(cam) {
    const ctx = this.ctx;
    const surfaceY = SURFACE_ROW * TILE - cam.y;
    const visible = clamp(surfaceY, 0, VIEW_H);
    if (visible <= 0) return;

    const sky = ctx.createLinearGradient(0, 0, 0, surfaceY);
    sky.addColorStop(0, '#1a2338');
    sky.addColorStop(0.55, '#3a3f5c');
    sky.addColorStop(1, '#6b5f5a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, visible);

    // Stars, thinning toward the horizon glow.
    for (let i = 0; i < 60; i += 1) {
      const x = hash2(i, 4, 107) * VIEW_W;
      const y = hash2(i, 5, 109) * surfaceY * 0.75;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 1.2 + i));
      ctx.globalAlpha = twinkle * 0.7;
      ctx.fillStyle = i % 7 === 0 ? '#ffd9a0' : '#dbe6ff';
      ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // A low moon over the mine.
    const moonX = 1030;
    const moonY = Math.min(surfaceY - 150, 120);
    if (moonY > 20) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f4e6c4';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,160,130,0.35)';
      ctx.beginPath();
      ctx.arc(moonX - 7, moonY - 5, 6, 0, Math.PI * 2);
      ctx.arc(moonX + 8, moonY + 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Two ridge lines behind the mine mouth.
    const ridgeOffset = cam.y * 0.2;
    drawRidge(ctx, surfaceY + ridgeOffset * 0.3, '#2c3040', 0.0, 70);
    drawRidge(ctx, surfaceY + ridgeOffset * 0.5, '#22252f', 1.7, 46);
  }

  // ------------------------------------------------------------------- tiles

  drawTiles(game) {
    const ctx = this.ctx;
    const cam = game.camera;
    const world = game.world;
    const firstRow = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const lastRow = Math.min(world.h - 1, Math.floor((cam.y + VIEW_H) / TILE) + 1);

    for (let y = firstRow; y <= lastRow; y += 1) {
      for (let x = 0; x < WORLD_W; x += 1) {
        const id = world.get(x, y);
        if (id === B.AIR) continue;
        const px = x * TILE;
        const py = y * TILE - cam.y;
        this.art.drawBlock(ctx, id, px, py, x, y);
        if (id >= B.EMBERGLASS) {
          // Emissive wash so a seam reads at a glance, even in a dark shaft.
          const gem = GEMS.find((entry) => entry.block === id);
          if (gem) {
            ctx.globalAlpha = 0.1;
            ctx.fillStyle = gem.colors[0];
            ctx.fillRect(px, py, TILE, TILE);
            ctx.globalAlpha = 0.12;
            ctx.fillStyle = gem.glow;
            ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
            ctx.globalAlpha = 1;
          }
        }
        if (id === B.LOAM && world.get(x, y - 1) === B.AIR) {
          ctx.fillStyle = '#425c35';
          ctx.fillRect(px, py, TILE, 5);
          ctx.fillStyle = '#557a43';
          for (let i = 0; i < 3; i += 1) {
            const bx = px + 3 + Math.floor(hash2(x, i, 113) * (TILE - 6));
            ctx.fillRect(bx, py - 3, 2, 3);
          }
        }
        if (id === B.VOIDROCK) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.fillRect(px, py + TILE - 3, TILE, 3);
        }
      }
    }
  }

  drawGemGlows(game) {
    const ctx = this.ctx;
    const cam = game.camera;
    const world = game.world;
    const firstRow = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const lastRow = Math.min(world.h - 1, Math.floor((cam.y + VIEW_H) / TILE) + 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let y = firstRow; y <= lastRow; y += 1) {
      for (let x = 0; x < WORLD_W; x += 1) {
        const id = world.get(x, y);
        if (id < B.EMBERGLASS) continue;
        const gem = GEMS.find((entry) => entry.block === id);
        if (!gem) continue;
        const flicker = 0.16 + 0.1 * Math.sin(this.time * 2.2 + x * 1.7 + y);
        const px = x * TILE + TILE / 2;
        const py = y * TILE - cam.y + TILE / 2;
        const radius = gem.block === B.VOIDEMERALD ? 64 : 34;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, radius);
        glow.addColorStop(0, hexToRgba(gem.glow, flicker + 0.12));
        glow.addColorStop(1, hexToRgba(gem.glow, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------ delver

  drawPlayer(game) {
    const ctx = this.ctx;
    const player = game.player;
    if (game.state === 'dead' && game.deathFade > 0.6) return;
    const px = player.x;
    const py = player.y - game.camera.y;
    ctx.save();
    if (player.invuln > 0 && Math.floor(game.time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
    drawDelver(ctx, px, py, player.w, player.h, {
      facing: player.facing,
      walk: player.walk,
      mining: game.mineSwing,
      hurt: player.hurtFlash,
      climbing: player.climbing,
    });
    ctx.restore();
  }

  drawMiningOverlay(game) {
    const ctx = this.ctx;
    const cam = game.camera;
    const target = game.mineTarget;
    if (target && game.state === 'play') {
      const px = target.x * TILE;
      const py = target.y * TILE - cam.y;
      const gem = GEMS.find((entry) => entry.block === game.world.get(target.x, target.y));
      ctx.strokeStyle = 'rgba(255,233,168,0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
      ctx.setLineDash([]);
      const progress = game.mineProgress;
      if (progress > 0.02) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i += 1) {
          const seed = hash2(target.x, target.y, 131 + i);
          ctx.beginPath();
          ctx.moveTo(px + 8 + seed * 8, py + 5);
          ctx.lineTo(px + 4 + seed * 18, py + 14 + seed * 4);
          ctx.lineTo(px + 10 + seed * 10, py + 26);
          ctx.stroke();
        }
        if (gem) {
          ctx.fillStyle = gem.glow;
          ctx.globalAlpha = 0.16 + progress * 0.2;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Cursor pick, so the mouse reads as a tool rather than a pointer.
    if (game.input.mouse.inside && game.state === 'play') {
      const mx = game.input.mouse.x;
      const my = game.input.mouse.y;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.5);
      ctx.strokeStyle = 'rgba(214,180,120,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,210,225,0.95)';
      ctx.beginPath();
      ctx.moveTo(-9, -10);
      ctx.lineTo(9, -10);
      ctx.lineTo(6, -5);
      ctx.lineTo(-6, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawLight(game) {
    const ctx = this.ctx;
    const player = game.player;
    const depth = clamp(depthMeters(player.row) / 300, 0, 1);
    const px = player.centerX;
    const py = player.y + 6 - game.camera.y;

    if (depth > 0.12) {
      ctx.fillStyle = `rgba(4,6,14,${0.04 + depth * 0.26})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const radius = 250 + Math.sin(this.time * 1.7) * 8;
    const glow = ctx.createRadialGradient(px, py, 12, px, py, radius);
    glow.addColorStop(0, `rgba(255,226,150,${0.26 + depth * 0.14})`);
    glow.addColorStop(0.45, 'rgba(255,190,110,0.1)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  drawVignette(game) {
    if (game && game.state === 'title') return;
    const ctx = this.ctx;
    const gradient = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35,
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85,
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawRidge(ctx, baseY, color, skew, height) {
  if (baseY < -height || baseY > VIEW_H + height) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, baseY + 260);
  for (let x = -40; x <= VIEW_W + 40; x += 40) {
    const y = baseY - height * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.006 + skew)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W + 40, baseY + 260);
  ctx.closePath();
  ctx.fill();
}

function mixColor(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgb(triple) {
  return `rgb(${triple[0]},${triple[1]},${triple[2]})`;
}

function hexToRgba(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha.toFixed(3)})`;
}

export function blockColorAt(world, x, y) {
  const id = world.get(x, y);
  const block = BLOCKS[id];
  return block && block.tone ? block.tone[0] : '#000000';
}
