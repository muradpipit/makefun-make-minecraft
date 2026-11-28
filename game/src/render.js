// Painting one frame: the backdrop, the blocks and gems, the delver with a swinging pick, chips and
// sparks, a lamp-lit darkness that deepens with every metre, the aim cell and its mining cracks, and
// then the HUD and its screens (drawn by hud.js over the world).
import { GLOWCAP, LAMP, PLAYER, TILE, VIEW, tierOf } from './config.js';
import { drawBackdrop } from './backdrop.js';
import { createTileArt } from './tile-art.js';
import { MODE_PLAY, MODE_PAUSED, MODE_TITLE, MODE_WON } from './game.js';
import { drawHud, drawTitleScreen, drawPauseCard, drawEndCard, drawCollectionLog } from './hud.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d', { alpha: false });
  // The dark layer is half resolution and stretched: its gradients are soft anyway, and it saves
  // three quarters of the pixels a software rasteriser has to fill each frame.
  const dark = document.createElement('canvas');
  dark.width = VIEW.width / 2;
  dark.height = VIEW.height / 2;
  const dg = dark.getContext('2d');
  const art = createTileArt();

  function visibleRange(camera) {
    return {
      x0: Math.floor(camera.x / TILE) - 1,
      y0: Math.floor(camera.y / TILE) - 1,
      x1: Math.ceil((camera.x + VIEW.width) / TILE) + 1,
      y1: Math.ceil((camera.y + VIEW.height) / TILE) + 1,
    };
  }

  // The world is drawn in 16 by 16 tile chunks, each a canvas the size of its tiles. A chunk is
  // painted once and blitted until a block inside it changes, so a frame costs a handful of
  // drawImage calls instead of one per tile.
  const CHUNK_TILES = 16;
  const CHUNK_PX = CHUNK_TILES * TILE;
  const chunks = new Map();
  const CHUNK_LIMIT = 26;

  function paintChunk(world, cx, cy) {
    const c = document.createElement('canvas');
    c.width = CHUNK_PX;
    c.height = CHUNK_PX;
    const ctx = c.getContext('2d');
    for (let ty = 0; ty < CHUNK_TILES; ty += 1) {
      const y = cy * CHUNK_TILES + ty;
      if (y >= world.height) break;
      for (let tx = 0; tx < CHUNK_TILES; tx += 1) {
        const x = cx * CHUNK_TILES + tx;
        if (x >= world.width) break;
        const id = world.get(x, y);
        if (id === 0) continue;
        ctx.drawImage(art.tile(id, x, y), tx * TILE, ty * TILE);
      }
    }
    return c;
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const cx0 = Math.max(0, Math.floor(camera.x / CHUNK_PX));
    const cy0 = Math.max(0, Math.floor(camera.y / CHUNK_PX));
    const cx1 = Math.min(Math.ceil(world.width / CHUNK_TILES) - 1, Math.floor((camera.x + VIEW.width) / CHUNK_PX));
    const cy1 = Math.min(Math.ceil(world.height / CHUNK_TILES) - 1, Math.floor((camera.y + VIEW.height) / CHUNK_PX));
    for (let cy = cy0; cy <= cy1; cy += 1) {
      for (let cx = cx0; cx <= cx1; cx += 1) {
        const key = `${world.state.generation}:${cx},${cy}`;
        const version = world.chunkVersion(cx, cy);
        let entry = chunks.get(key);
        if (!entry || entry.version !== version) {
          if (!entry && chunks.size >= CHUNK_LIMIT) chunks.delete(chunks.keys().next().value);
          entry = { version, canvas: paintChunk(world, cx, cy) };
          chunks.delete(key);
          chunks.set(key, entry);
        } else {
          chunks.delete(key);
          chunks.set(key, entry);
        }
        g.drawImage(entry.canvas, Math.round(cx * CHUNK_PX - camera.x), Math.round(cy * CHUNK_PX - camera.y));
      }
    }
  }

  function drawDelver(game, time) {
    const b = game.player.body;
    const x = b.x * TILE - game.camera.x;
    const y = b.y * TILE - game.camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const facing = b.facing >= 0 ? 1 : -1;
    const mining = game.run.mining;
    const swing = mining ? Math.sin(time * 14) * 0.9 : Math.sin(b.walk * 2.2) * 0.25;
    if (game.run.invuln > 0 && Math.floor(time * 14) % 2 === 0) g.globalAlpha = 0.45;

    g.save();
    g.translate(x + w / 2, y + h);
    g.scale(facing, 1);
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath();
    g.ellipse(0, 1, w * 0.6, 4, 0, 0, Math.PI * 2);
    g.fill();
    // legs and boots
    const step = Math.sin(b.walk * 2.4) * (b.onGround ? 2.6 : 1.2);
    g.fillStyle = '#26333f';
    g.fillRect(-w * 0.32, -h * 0.34 + step, w * 0.26, h * 0.3);
    g.fillRect(w * 0.06, -h * 0.34 - step, w * 0.26, h * 0.3);
    g.fillStyle = '#d8a64a';
    g.fillRect(-w * 0.36, -h * 0.1 + step, w * 0.34, h * 0.1);
    g.fillRect(w * 0.04, -h * 0.1 - step, w * 0.34, h * 0.1);
    // coat
    g.fillStyle = '#2f7a72';
    g.fillRect(-w * 0.4, -h * 0.72, w * 0.8, h * 0.46);
    g.fillStyle = '#246059';
    g.fillRect(-w * 0.4, -h * 0.42, w * 0.8, h * 0.06);
    g.fillStyle = '#d8a64a';
    g.fillRect(-w * 0.4, -h * 0.71, w * 0.8, h * 0.05);
    // head and helmet
    g.fillStyle = '#e9bd93';
    g.beginPath();
    g.arc(0, -h * 0.85, w * 0.34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#39424f';
    g.beginPath();
    g.arc(0, -h * 0.89, w * 0.35, Math.PI, 0);
    g.fill();
    g.fillRect(-w * 0.35, -h * 0.9, w * 0.7, h * 0.045);
    // lamp on the helmet, the reason anything is visible down here
    g.fillStyle = '#ffe6a3';
    g.beginPath();
    g.arc(w * 0.18, -h * 0.93, w * 0.09, 0, Math.PI * 2);
    g.fill();
    // eye
    g.fillStyle = '#20262e';
    g.fillRect(w * 0.13, -h * 0.86, w * 0.07, h * 0.035);
    // pick
    g.save();
    g.translate(w * 0.3, -h * 0.6);
    g.rotate(-0.75 + swing * 1.1);
    g.strokeStyle = '#9a6b3e';
    g.lineWidth = Math.max(2, w * 0.09);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -h * 0.36);
    g.stroke();
    g.strokeStyle = '#cfd6de';
    g.lineWidth = Math.max(2, w * 0.11);
    g.beginPath();
    g.moveTo(-w * 0.22, -h * 0.36);
    g.quadraticCurveTo(0, -h * 0.48, w * 0.26, -h * 0.34);
    g.stroke();
    g.restore();
    g.restore();
    g.globalAlpha = 1;
  }

  /** Cut a soft hole in the dark layer: one baked halo sprite, scaled, never a new gradient. */
  function punchHole(cx, cy, radius, strength) {
    dg.globalAlpha = Math.min(1, strength);
    dg.drawImage(art.hole(), cx - radius, cy - radius, radius * 2, radius * 2);
    dg.globalAlpha = 1;
  }

  function drawDarkness(game) {
    const { camera, world, player } = game;
    const b = player.body;
    const scale = 0.5;
    const depth = world.depthAt(Math.floor(b.x + PLAYER.width / 2), Math.floor(b.y + PLAYER.height / 2));
    const ambient = Math.min(LAMP.darkest, Math.max(0, 0.03 + depth / 182 * 0.8));
    dg.setTransform(scale, 0, 0, scale, 0, 0);
    dg.globalCompositeOperation = 'source-over';
    dg.clearRect(0, 0, VIEW.width, VIEW.height);
    dg.fillStyle = `rgba(6,8,18,${ambient})`;
    dg.fillRect(0, 0, VIEW.width, VIEW.height);
    dg.globalCompositeOperation = 'destination-out';
    const px = (b.x + PLAYER.width / 2) * TILE - camera.x;
    const py = (b.y + PLAYER.height * 0.55) * TILE - camera.y;
    punchHole(px, py, LAMP.radius * TILE, 0.98);
    const r = visibleRange(camera);
    for (let y = r.y0; y <= r.y1; y += 1) {
      for (let x = r.x0; x <= r.x1; x += 1) {
        const id = world.get(x, y);
        if (id === GLOWCAP) punchHole((x + 0.5) * TILE - camera.x, (y + 0.5) * TILE - camera.y, 5 * TILE, 0.78);
        else if (id === 12) punchHole((x + 0.5) * TILE - camera.x, (y + 0.5) * TILE - camera.y, 3 * TILE, 0.5);
        else {
          const tier = tierOf(id);
          if (tier >= 3) punchHole((x + 0.5) * TILE - camera.x, (y + 0.5) * TILE - camera.y, (1.1 + tier * 0.22) * TILE, tier === 6 ? 0.55 : 0.3);
        }
      }
    }
    dg.setTransform(1, 0, 0, 1, 0, 0);
    dg.globalCompositeOperation = 'source-over';
    g.drawImage(dark, 0, 0, VIEW.width, VIEW.height);
  }

  /** Warm and gem-coloured light, added over the dark: baked halos, one drawImage each. */
  function drawGlow(game) {
    const { camera, world, player } = game;
    const b = player.body;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const px = (b.x + PLAYER.width / 2) * TILE - camera.x;
    const py = (b.y + PLAYER.height * 0.55) * TILE - camera.y;
    const lampRadius = 4.8 * TILE;
    g.globalAlpha = 0.55;
    g.drawImage(art.lamp(), px - lampRadius, py - lampRadius, lampRadius * 2, lampRadius * 2);
    g.globalAlpha = 1;
    const r = visibleRange(camera);
    for (let y = r.y0; y <= r.y1; y += 1) {
      for (let x = r.x0; x <= r.x1; x += 1) {
        const id = world.get(x, y);
        const tier = tierOf(id);
        if (id !== GLOWCAP && tier === 0 && id !== 12) continue;
        const sprite = art.glowOf(id);
        if (!sprite) continue;
        const radius = (id === GLOWCAP ? 3.6 : id === 12 ? 2.4 : 1.4 + tier * 0.24) * TILE;
        const cx = (x + 0.5) * TILE - camera.x;
        const cy = (y + 0.5) * TILE - camera.y;
        g.globalAlpha = tier === 6 ? 0.6 : id === GLOWCAP ? 0.5 : 0.4;
        g.drawImage(sprite, cx - radius, cy - radius, radius * 2, radius * 2);
      }
    }
    g.globalAlpha = 1;
    g.restore();
  }

  function drawParticles(game) {
    const { camera, effects } = game;
    for (const p of effects.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = alpha;
      if (p.glow) {
        g.shadowColor = p.color;
        g.shadowBlur = 8;
      }
      g.fillStyle = p.color;
      g.fillRect(p.x * TILE - camera.x, p.y * TILE - camera.y, p.size, p.size);
      g.shadowBlur = 0;
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    for (const f of effects.floaters) {
      const alpha = Math.max(0, Math.min(1, f.life / f.max));
      g.globalAlpha = alpha;
      g.font = 'bold 19px "Trebuchet MS", system-ui, sans-serif';
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillText(f.label, f.x * TILE - camera.x + 1, f.y * TILE - camera.y + 1);
      g.fillStyle = f.color;
      g.fillText(f.label, f.x * TILE - camera.x, f.y * TILE - camera.y);
    }
    g.globalAlpha = 1;
    g.textAlign = 'left';
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const x = cell.x * TILE - game.camera.x;
    const y = cell.y * TILE - game.camera.y;
    const id = game.world.get(cell.x, cell.y);
    g.strokeStyle = id === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(255,240,200,0.9)';
    g.lineWidth = 2;
    g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    const m = game.run.mining;
    if (m && m.x === cell.x && m.y === cell.y) {
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + TILE * 0.2, y + TILE * 0.3);
      g.lineTo(x + TILE * 0.45, y + TILE * 0.55);
      g.lineTo(x + TILE * 0.3, y + TILE * 0.85);
      g.moveTo(x + TILE * 0.7, y + TILE * 0.2);
      g.lineTo(x + TILE * 0.55, y + TILE * 0.5);
      g.lineTo(x + TILE * 0.78, y + TILE * 0.7);
      g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(x + 2, y - 8, TILE - 4, 5);
      g.fillStyle = '#ffe6a3';
      g.fillRect(x + 2, y - 8, (TILE - 4) * Math.min(1, m.progress / m.total), 5);
    }
  }

  /** Paint a whole frame for `game`, with `mouse` aiming and `best` the best score kept (0 for none). */
  function draw(game, mouse, best) {
    const { run, camera } = game;
    const shake = run.shake ?? 0;
    g.save();
    if (shake > 0.5) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawBackdrop(g, camera);
    drawTiles(game);
    if (run.mode !== MODE_TITLE) drawDelver(game, run.time);
    drawDarkness(game);
    drawGlow(game);
    if (run.mode === MODE_PLAY) drawAim(game, mouse);
    drawParticles(game);
    g.restore();

    if (run.mode === MODE_TITLE) drawTitleScreen(g, game, best);
    else if (run.mode === MODE_PLAY) drawHud(g, game);
    else if (run.mode === MODE_PAUSED) {
      drawHud(g, game);
      drawPauseCard(g, game);
    } else if (run.mode === MODE_WON) {
      drawHud(g, game);
      drawEndCard(g, game, 'won', best);
    } else {
      drawHud(g, game);
      drawEndCard(g, game, 'lost', best);
    }
    if (run.logOpen && run.mode !== MODE_TITLE) drawCollectionLog(g, game);
  }

  return { draw };
}
